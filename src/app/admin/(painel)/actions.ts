'use server';

import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { searchCustomers } from '@/lib/admin-data';
import { digitsOnly, parseInteger, parseMoney } from '@/lib/format';
import { deliveryFeeFor, evaluateCoupon, orderTotals, round2 } from '@/lib/pricing';
import { requireFullAccess, requireOwner, requireSession } from '@/lib/session';
import { getSettings } from '@/lib/settings';
import { supabaseAdmin } from '@/lib/supabase';
import { generateOrderCode, slugify } from '@/lib/text';
import type {
  Coupon,
  FulfillmentKind,
  Neighborhood,
  OpeningHour,
  OrderItemOption,
  OrderStatus,
  PaymentMethod,
  Product,
  StaffRole,
} from '@/lib/types';

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

const NOT_CONFIGURED_MESSAGE =
  'Banco de dados não configurado. Preencha as variáveis do Supabase em .env.local.';

const NOT_CONFIGURED: ActionResult = { ok: false, error: NOT_CONFIGURED_MESSAGE };

/** Revalida as telas afetadas por uma mudança de catálogo. */
function revalidateCatalog(): void {
  revalidatePath('/');
  revalidatePath('/cardapio');
  revalidatePath('/admin/produtos');
  revalidatePath('/admin/estoque');
}

function boolField(formData: FormData, name: string): boolean {
  return formData.get(name) === 'on' || formData.get(name) === 'true';
}

function textField(formData: FormData, name: string, max = 500): string | null {
  const value = String(formData.get(name) ?? '').trim();
  return value ? value.slice(0, max) : null;
}

/* ========================================================================= */
/* PEDIDOS                                                                    */
/* ========================================================================= */

const VALID_STATUS: OrderStatus[] = [
  'novo',
  'aceito',
  'preparando',
  'pronto',
  'em_rota',
  'entregue',
  'cancelado',
];

/**
 * Move o pedido no fluxo. O histórico é acumulado em status_history, para o
 * cliente ver o horário de cada etapa na página de acompanhamento.
 */
export async function setOrderStatus(orderId: string, status: string): Promise<ActionResult> {
  const session = await requireFullAccess();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  if (!VALID_STATUS.includes(status as OrderStatus)) {
    return { ok: false, error: 'Status inválido.' };
  }

  const { data: current } = await client
    .from('orders')
    .select('status_history, status')
    .eq('id', orderId)
    .maybeSingle();

  if (!current) return { ok: false, error: 'Pedido não encontrado.' };

  const history = Array.isArray((current as { status_history: unknown }).status_history)
    ? ((current as { status_history: unknown[] }).status_history as unknown[])
    : [];

  const { error } = await client
    .from('orders')
    .update({
      status,
      status_history: [
        ...history,
        { status, at: new Date().toISOString(), by: session.name },
      ],
    })
    .eq('id', orderId);

  if (error) return { ok: false, error: 'Não foi possível atualizar o pedido.' };

  revalidatePath('/admin');
  revalidatePath('/admin/pedidos');
  revalidatePath(`/admin/pedidos/${orderId}`);
  return { ok: true };
}

export async function assignCourier(orderId: string, courierId: string): Promise<ActionResult> {
  await requireFullAccess();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  const { error } = await client
    .from('orders')
    .update({ courier_id: courierId || null })
    .eq('id', orderId);

  if (error) return { ok: false, error: 'Não foi possível definir o entregador.' };

  revalidatePath('/admin/pedidos');
  revalidatePath(`/admin/pedidos/${orderId}`);
  return { ok: true };
}

/* ========================================================================= */
/* PRODUTOS                                                                   */
/* ========================================================================= */

export async function saveProduct(formData: FormData): Promise<ActionResult> {
  await requireFullAccess();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  const id = textField(formData, 'id', 60);
  const name = String(formData.get('name') ?? '').trim();
  if (name.length < 2) return { ok: false, error: 'Informe o nome do produto.' };

  const price = parseMoney(formData.get('price'));
  if (price <= 0) return { ok: false, error: 'Informe um preço de venda maior que zero.' };

  const compareAt = parseMoney(formData.get('compare_at_price'));
  if (compareAt > 0 && compareAt <= price) {
    return {
      ok: false,
      error: 'O preço "de" precisa ser maior que o preço de venda para aparecer como oferta.',
    };
  }

  const abvRaw = String(formData.get('abv') ?? '').trim();
  const abv = abvRaw ? parseMoney(abvRaw) : null;

  const payload = {
    name: name.slice(0, 140),
    slug: (textField(formData, 'slug', 72) ?? slugify(name)) || slugify(name),
    category_id: textField(formData, 'category_id', 60),
    description: textField(formData, 'description', 1200),
    origin: textField(formData, 'origin', 120),
    grape: textField(formData, 'grape', 120),
    pairing: textField(formData, 'pairing', 400),
    abv,
    volume_ml: parseInteger(formData.get('volume_ml'), 0) || null,
    price,
    compare_at_price: compareAt > 0 ? compareAt : null,
    cost: parseMoney(formData.get('cost')) || null,
    image_url: textField(formData, 'image_url', 600),
    is_available: boolField(formData, 'is_available'),
    track_stock: boolField(formData, 'track_stock'),
    stock: Math.max(0, parseInteger(formData.get('stock'), 0)),
    min_stock: Math.max(0, parseInteger(formData.get('min_stock'), 0)),
    is_featured: boolField(formData, 'is_featured'),
    sort_order: parseInteger(formData.get('sort_order'), 0),
  };

  if (id) {
    // Ao editar, o estoque é atualizado só pela tela de estoque, que registra
    // o movimento. Aqui ele é preservado de propósito.
    const { stock, ...editable } = payload;
    void stock;
    const { error } = await client.from('products').update(editable).eq('id', id);
    if (error) {
      return {
        ok: false,
        error: error.message.includes('duplicate')
          ? 'Já existe um produto com este identificador (slug).'
          : 'Não foi possível salvar o produto.',
      };
    }
  } else {
    const { data: created, error } = await client
      .from('products')
      .insert(payload)
      .select('id')
      .maybeSingle();

    if (error) {
      return {
        ok: false,
        error: error.message.includes('duplicate')
          ? 'Já existe um produto com este identificador (slug).'
          : 'Não foi possível criar o produto.',
      };
    }

    // Estoque inicial entra como movimento, para o histórico começar completo.
    if (created && payload.track_stock && payload.stock > 0) {
      await client.from('stock_movements').insert({
        product_id: (created as { id: string }).id,
        delta: payload.stock,
        reason: 'reposicao',
        note: 'Estoque inicial no cadastro',
      });
    }
  }

  revalidateCatalog();
  return { ok: true, message: id ? 'Produto atualizado.' : 'Produto cadastrado.' };
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  await requireFullAccess();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  const { error } = await client.from('products').delete().eq('id', id);
  if (error) {
    return {
      ok: false,
      error:
        'Não foi possível excluir. Produtos com histórico de vendas devem ser marcados como indisponíveis em vez de excluídos.',
    };
  }

  revalidateCatalog();
  return { ok: true, message: 'Produto excluído.' };
}

/** Liga/desliga a venda de um produto. Liberado também para o nível estoque. */
export async function setProductAvailability(
  id: string,
  available: boolean,
): Promise<ActionResult> {
  await requireSession();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  const { error } = await client.from('products').update({ is_available: available }).eq('id', id);
  if (error) return { ok: false, error: 'Não foi possível alterar a disponibilidade.' };

  revalidateCatalog();
  return { ok: true };
}

/* ========================================================================= */
/* ESTOQUE                                                                    */
/* ========================================================================= */

/**
 * Ajuste de estoque com histórico.
 * Disponível para todos os níveis — é a única área do repositor.
 */
export async function adjustStock(formData: FormData): Promise<ActionResult> {
  const session = await requireSession();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  const productId = String(formData.get('product_id') ?? '');
  const mode = String(formData.get('mode') ?? 'delta');
  const amount = parseInteger(formData.get('amount'), 0);
  const reason = String(formData.get('reason') ?? 'ajuste');
  const note = textField(formData, 'note', 240);

  if (!productId) return { ok: false, error: 'Produto não informado.' };
  if (!['reposicao', 'perda', 'ajuste'].includes(reason)) {
    return { ok: false, error: 'Motivo inválido.' };
  }

  const { data } = await client
    .from('products')
    .select('id, name, stock, track_stock')
    .eq('id', productId)
    .maybeSingle();

  const product = data as { id: string; name: string; stock: number; track_stock: boolean } | null;
  if (!product) return { ok: false, error: 'Produto não encontrado.' };

  const currentStock = Number(product.stock);

  // 'delta' soma ou subtrai; 'set' define o valor contado na prateleira.
  const nextStock = mode === 'set' ? amount : currentStock + amount;
  if (nextStock < 0) {
    return { ok: false, error: 'O estoque não pode ficar negativo.' };
  }

  const delta = nextStock - currentStock;
  if (delta === 0) return { ok: false, error: 'Nenhuma alteração a registrar.' };

  const { error } = await client
    .from('products')
    .update({
      stock: nextStock,
      // Repor estoque de item esgotado devolve ele à vitrine.
      ...(currentStock <= 0 && nextStock > 0 ? { is_available: true } : {}),
    })
    .eq('id', productId);

  if (error) return { ok: false, error: 'Não foi possível atualizar o estoque.' };

  await client.from('stock_movements').insert({
    product_id: productId,
    delta,
    reason,
    note,
    staff_name: session.name,
  });

  revalidateCatalog();
  return {
    ok: true,
    message: `${product.name}: estoque de ${currentStock} para ${nextStock}.`,
  };
}

/* ========================================================================= */
/* CATEGORIAS                                                                 */
/* ========================================================================= */

export async function saveCategory(formData: FormData): Promise<ActionResult> {
  await requireFullAccess();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  const id = textField(formData, 'id', 60);
  const name = String(formData.get('name') ?? '').trim();
  if (name.length < 2) return { ok: false, error: 'Informe o nome da categoria.' };

  const payload = {
    name: name.slice(0, 90),
    slug: (textField(formData, 'slug', 72) ?? slugify(name)) || slugify(name),
    description: textField(formData, 'description', 400),
    icon: textField(formData, 'icon', 40),
    sort_order: parseInteger(formData.get('sort_order'), 0),
    is_active: boolField(formData, 'is_active'),
  };

  const { error } = id
    ? await client.from('categories').update(payload).eq('id', id)
    : await client.from('categories').insert(payload);

  if (error) {
    return {
      ok: false,
      error: error.message.includes('duplicate')
        ? 'Já existe uma categoria com este identificador (slug).'
        : 'Não foi possível salvar a categoria.',
    };
  }

  revalidateCatalog();
  revalidatePath('/admin/categorias');
  return { ok: true, message: id ? 'Categoria atualizada.' : 'Categoria criada.' };
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  await requireFullAccess();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  const { error } = await client.from('categories').delete().eq('id', id);
  if (error) return { ok: false, error: 'Não foi possível excluir a categoria.' };

  revalidateCatalog();
  revalidatePath('/admin/categorias');
  return { ok: true, message: 'Categoria excluída. Os produtos ficaram sem categoria.' };
}

/* ========================================================================= */
/* PROMOÇÕES                                                                  */
/* ========================================================================= */

export async function savePromotion(formData: FormData): Promise<ActionResult> {
  await requireFullAccess();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  const id = textField(formData, 'id', 60);
  const productId = String(formData.get('product_id') ?? '');
  if (!productId) return { ok: false, error: 'Selecione o produto em promoção.' };

  const promoPrice = parseMoney(formData.get('promo_price'));
  if (promoPrice <= 0) return { ok: false, error: 'Informe o preço promocional.' };

  const { data } = await client.from('products').select('price, name').eq('id', productId).maybeSingle();
  const product = data as { price: number; name: string } | null;
  if (!product) return { ok: false, error: 'Produto não encontrado.' };

  if (promoPrice >= Number(product.price)) {
    return {
      ok: false,
      error: `O preço promocional deve ser menor que o preço atual de ${product.name}.`,
    };
  }

  const startsAt = textField(formData, 'starts_at', 40);
  const endsAt = textField(formData, 'ends_at', 40);

  if (startsAt && endsAt && new Date(endsAt) <= new Date(startsAt)) {
    return { ok: false, error: 'A data final deve ser depois da data inicial.' };
  }

  const payload = {
    product_id: productId,
    label: textField(formData, 'label', 60),
    promo_price: promoPrice,
    starts_at: startsAt ? new Date(startsAt).toISOString() : new Date().toISOString(),
    ends_at: endsAt ? new Date(endsAt).toISOString() : null,
    is_active: boolField(formData, 'is_active'),
  };

  const { error } = id
    ? await client.from('promotions').update(payload).eq('id', id)
    : await client.from('promotions').insert(payload);

  if (error) return { ok: false, error: 'Não foi possível salvar a promoção.' };

  revalidateCatalog();
  revalidatePath('/admin/promocoes');
  return { ok: true, message: id ? 'Promoção atualizada.' : 'Promoção criada.' };
}

export async function deletePromotion(id: string): Promise<ActionResult> {
  await requireFullAccess();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  const { error } = await client.from('promotions').delete().eq('id', id);
  if (error) return { ok: false, error: 'Não foi possível excluir a promoção.' };

  revalidateCatalog();
  revalidatePath('/admin/promocoes');
  return { ok: true, message: 'Promoção excluída.' };
}

/* ========================================================================= */
/* CUPONS                                                                     */
/* ========================================================================= */

export async function saveCoupon(formData: FormData): Promise<ActionResult> {
  await requireFullAccess();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  const id = textField(formData, 'id', 60);
  const code = String(formData.get('code') ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');

  if (!/^[A-Z0-9-]{3,24}$/.test(code)) {
    return { ok: false, error: 'O código deve ter de 3 a 24 caracteres: letras, números ou hífen.' };
  }

  const kind = String(formData.get('kind') ?? 'percent');
  if (kind !== 'percent' && kind !== 'fixed') {
    return { ok: false, error: 'Tipo de desconto inválido.' };
  }

  const value = parseMoney(formData.get('value'));
  if (value <= 0) return { ok: false, error: 'Informe o valor do desconto.' };
  if (kind === 'percent' && value > 100) {
    return { ok: false, error: 'Um desconto percentual não pode passar de 100%.' };
  }

  const expiresAt = textField(formData, 'expires_at', 40);
  const maxUses = parseInteger(formData.get('max_uses'), 0);

  const payload = {
    code,
    kind,
    value,
    min_order: parseMoney(formData.get('min_order')),
    max_uses: maxUses > 0 ? maxUses : null,
    expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
    is_active: boolField(formData, 'is_active'),
  };

  const { error } = id
    ? await client.from('coupons').update(payload).eq('id', id)
    : await client.from('coupons').insert(payload);

  if (error) {
    return {
      ok: false,
      error: error.message.includes('duplicate')
        ? 'Já existe um cupom com este código.'
        : 'Não foi possível salvar o cupom.',
    };
  }

  revalidatePath('/admin/cupons');
  return { ok: true, message: id ? 'Cupom atualizado.' : 'Cupom criado.' };
}

export async function deleteCoupon(id: string): Promise<ActionResult> {
  await requireFullAccess();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  const { error } = await client.from('coupons').delete().eq('id', id);
  if (error) return { ok: false, error: 'Não foi possível excluir o cupom.' };

  revalidatePath('/admin/cupons');
  return { ok: true, message: 'Cupom excluído.' };
}

/* ========================================================================= */
/* BAIRROS                                                                    */
/* ========================================================================= */

export async function saveNeighborhood(formData: FormData): Promise<ActionResult> {
  await requireFullAccess();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  const id = textField(formData, 'id', 60);
  const name = String(formData.get('name') ?? '').trim();
  if (name.length < 2) return { ok: false, error: 'Informe o nome do bairro.' };

  const payload = {
    name: name.slice(0, 90),
    delivery_fee: parseMoney(formData.get('delivery_fee')),
    min_order: parseMoney(formData.get('min_order')),
    eta_minutes: Math.max(1, parseInteger(formData.get('eta_minutes'), 45)),
    is_active: boolField(formData, 'is_active'),
    sort_order: parseInteger(formData.get('sort_order'), 0),
  };

  const { error } = id
    ? await client.from('neighborhoods').update(payload).eq('id', id)
    : await client.from('neighborhoods').insert(payload);

  if (error) {
    return {
      ok: false,
      error: error.message.includes('duplicate')
        ? 'Este bairro já está cadastrado.'
        : 'Não foi possível salvar o bairro.',
    };
  }

  revalidatePath('/admin/bairros');
  revalidatePath('/checkout');
  return { ok: true, message: id ? 'Bairro atualizado.' : 'Bairro cadastrado.' };
}

export async function deleteNeighborhood(id: string): Promise<ActionResult> {
  await requireFullAccess();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  const { error } = await client.from('neighborhoods').delete().eq('id', id);
  if (error) return { ok: false, error: 'Não foi possível excluir o bairro.' };

  revalidatePath('/admin/bairros');
  revalidatePath('/checkout');
  return { ok: true, message: 'Bairro excluído.' };
}

/* ========================================================================= */
/* ENTREGADORES                                                               */
/* ========================================================================= */

export async function saveCourier(formData: FormData): Promise<ActionResult> {
  await requireFullAccess();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  const id = textField(formData, 'id', 60);
  const name = String(formData.get('name') ?? '').trim();
  if (name.length < 2) return { ok: false, error: 'Informe o nome do entregador.' };

  const payload = {
    name: name.slice(0, 90),
    phone: digitsOnly(String(formData.get('phone') ?? '')) || null,
    vehicle: textField(formData, 'vehicle', 60),
    is_active: boolField(formData, 'is_active'),
  };

  const { error } = id
    ? await client.from('couriers').update(payload).eq('id', id)
    : await client.from('couriers').insert(payload);

  if (error) return { ok: false, error: 'Não foi possível salvar o entregador.' };

  revalidatePath('/admin/entregadores');
  return { ok: true, message: id ? 'Entregador atualizado.' : 'Entregador cadastrado.' };
}

export async function deleteCourier(id: string): Promise<ActionResult> {
  await requireFullAccess();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  const { error } = await client.from('couriers').delete().eq('id', id);
  if (error) return { ok: false, error: 'Não foi possível excluir o entregador.' };

  revalidatePath('/admin/entregadores');
  return { ok: true, message: 'Entregador excluído.' };
}

/* ========================================================================= */
/* AVALIAÇÕES                                                                 */
/* ========================================================================= */

export async function setReviewApproval(id: string, approved: boolean): Promise<ActionResult> {
  await requireFullAccess();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  const { error } = await client.from('reviews').update({ is_approved: approved }).eq('id', id);
  if (error) return { ok: false, error: 'Não foi possível atualizar a avaliação.' };

  revalidatePath('/');
  revalidatePath('/admin/avaliacoes');
  return { ok: true, message: approved ? 'Avaliação publicada.' : 'Avaliação removida do site.' };
}

export async function deleteReview(id: string): Promise<ActionResult> {
  await requireFullAccess();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  const { error } = await client.from('reviews').delete().eq('id', id);
  if (error) return { ok: false, error: 'Não foi possível excluir a avaliação.' };

  revalidatePath('/');
  revalidatePath('/admin/avaliacoes');
  return { ok: true, message: 'Avaliação excluída.' };
}

/* ========================================================================= */
/* ENCOMENDAS ESPECIAIS                                                       */
/* ========================================================================= */

export async function updateSpecialOrder(formData: FormData): Promise<ActionResult> {
  await requireFullAccess();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  const id = String(formData.get('id') ?? '');
  const status = String(formData.get('status') ?? '');

  if (!['novo', 'em_contato', 'orcado', 'fechado', 'perdido'].includes(status)) {
    return { ok: false, error: 'Situação inválida.' };
  }

  const { error } = await client
    .from('special_orders')
    .update({ status, internal_notes: textField(formData, 'internal_notes', 1200) })
    .eq('id', id);

  if (error) return { ok: false, error: 'Não foi possível atualizar a encomenda.' };

  revalidatePath('/admin/encomendas');
  return { ok: true, message: 'Encomenda atualizada.' };
}

/* ========================================================================= */
/* EQUIPE — somente o dono                                                    */
/* ========================================================================= */

const VALID_ROLES: StaffRole[] = ['owner', 'manager', 'stock'];

export async function approveStaff(id: string, role: string): Promise<ActionResult> {
  await requireOwner();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  if (!VALID_ROLES.includes(role as StaffRole)) {
    return { ok: false, error: 'Nível de acesso inválido.' };
  }

  const { error } = await client
    .from('staff')
    .update({ status: 'active', role, approved_at: new Date().toISOString() })
    .eq('id', id);

  if (error) return { ok: false, error: 'Não foi possível aprovar a conta.' };

  revalidatePath('/admin/equipe');
  return { ok: true, message: 'Conta aprovada.' };
}

export async function setStaffRole(id: string, role: string): Promise<ActionResult> {
  await requireOwner();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  if (!VALID_ROLES.includes(role as StaffRole)) {
    return { ok: false, error: 'Nível de acesso inválido.' };
  }

  const { error } = await client.from('staff').update({ role }).eq('id', id);
  if (error) return { ok: false, error: 'Não foi possível alterar o nível de acesso.' };

  revalidatePath('/admin/equipe');
  return { ok: true, message: 'Nível de acesso atualizado.' };
}

export async function setStaffStatus(id: string, status: string): Promise<ActionResult> {
  await requireOwner();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  if (!['active', 'disabled', 'pending'].includes(status)) {
    return { ok: false, error: 'Situação inválida.' };
  }

  const { error } = await client.from('staff').update({ status }).eq('id', id);
  if (error) return { ok: false, error: 'Não foi possível alterar a situação da conta.' };

  revalidatePath('/admin/equipe');
  return {
    ok: true,
    message: status === 'disabled' ? 'Conta desativada.' : 'Conta ativada.',
  };
}

export async function deleteStaff(id: string): Promise<ActionResult> {
  await requireOwner();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  const { error } = await client.from('staff').delete().eq('id', id);
  if (error) return { ok: false, error: 'Não foi possível excluir a conta.' };

  revalidatePath('/admin/equipe');
  return { ok: true, message: 'Conta excluída.' };
}

export async function resetStaffPassword(formData: FormData): Promise<ActionResult> {
  await requireOwner();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  const id = String(formData.get('id') ?? '');
  const password = String(formData.get('password') ?? '');

  if (password.length < 8) {
    return { ok: false, error: 'A nova senha deve ter pelo menos 8 caracteres.' };
  }

  const hash = await bcrypt.hash(password, 12);
  const { error } = await client.from('staff').update({ password_hash: hash }).eq('id', id);
  if (error) return { ok: false, error: 'Não foi possível redefinir a senha.' };

  revalidatePath('/admin/equipe');
  return { ok: true, message: 'Senha redefinida. Informe a nova senha ao funcionário.' };
}

/* ========================================================================= */
/* CONFIGURAÇÕES                                                              */
/* ========================================================================= */

/**
 * Salva a linha única de settings — nome da loja, logo, cores, contatos,
 * horários e liga/desliga de recursos. É o "único lugar" para trocar a marca.
 */
export async function saveSettings(formData: FormData): Promise<ActionResult> {
  await requireFullAccess();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  const storeName = String(formData.get('store_name') ?? '').trim();
  if (storeName.length < 2) return { ok: false, error: 'Informe o nome da loja.' };

  const whatsapp = digitsOnly(String(formData.get('whatsapp_number') ?? ''));
  if (whatsapp.length < 10) {
    return {
      ok: false,
      error: 'Informe o WhatsApp com código do país e DDD (ex.: 5511999998888).',
    };
  }

  const hex = /^#[0-9a-fA-F]{6}$/;
  const colors = {
    color_base: String(formData.get('color_base') ?? ''),
    color_surface: String(formData.get('color_surface') ?? ''),
    color_accent: String(formData.get('color_accent') ?? ''),
    color_wine: String(formData.get('color_wine') ?? ''),
    color_text: String(formData.get('color_text') ?? ''),
  };

  for (const [key, value] of Object.entries(colors)) {
    if (!hex.test(value)) {
      return { ok: false, error: `Cor inválida em ${key}. Use o formato #RRGGBB.` };
    }
  }

  // Horários: sete linhas, uma por dia da semana.
  const openingHours: OpeningHour[] = [];
  for (let weekday = 0; weekday < 7; weekday += 1) {
    const open = String(formData.get(`hours_${weekday}_open`) ?? '18:00');
    const close = String(formData.get(`hours_${weekday}_close`) ?? '23:00');
    openingHours.push({
      weekday,
      open: /^\d{2}:\d{2}$/.test(open) ? open : '18:00',
      close: /^\d{2}:\d{2}$/.test(close) ? close : '23:00',
      closed: boolField(formData, `hours_${weekday}_closed`),
    });
  }

  const hoursMode = String(formData.get('hours_mode') ?? 'auto');

  const payload = {
    store_name: storeName.slice(0, 90),
    store_tagline: textField(formData, 'store_tagline', 120) ?? 'Adega',
    logo_url: textField(formData, 'logo_url', 600),
    hero_media_url: textField(formData, 'hero_media_url', 600),
    ...colors,
    whatsapp_number: whatsapp,
    instagram_handle: textField(formData, 'instagram_handle', 60),
    pix_key: textField(formData, 'pix_key', 200),
    pix_holder: textField(formData, 'pix_holder', 120),
    address_line: textField(formData, 'address_line', 240),
    default_delivery_fee: parseMoney(formData.get('default_delivery_fee')),
    min_order_value: parseMoney(formData.get('min_order_value')),
    pickup_enabled: boolField(formData, 'pickup_enabled'),
    delivery_enabled: boolField(formData, 'delivery_enabled'),
    hours_mode: hoursMode === 'manual' ? 'manual' : 'auto',
    is_open_manual: boolField(formData, 'is_open_manual'),
    opening_hours: openingHours,
    closed_message:
      textField(formData, 'closed_message', 300) ?? 'Estamos fechados neste momento.',
    coupons_enabled: boolField(formData, 'coupons_enabled'),
    reviews_enabled: boolField(formData, 'reviews_enabled'),
    special_orders_enabled: boolField(formData, 'special_orders_enabled'),
    age_gate_enabled: boolField(formData, 'age_gate_enabled'),
    banner_enabled: boolField(formData, 'banner_enabled'),
    banner_text: textField(formData, 'banner_text', 200),
    banner_coupon: (textField(formData, 'banner_coupon', 24) ?? '').toUpperCase() || null,
    responsible_notice:
      textField(formData, 'responsible_notice', 300) ??
      'Venda proibida para menores de 18 anos. Aprecie com moderação.',
  };

  if (!payload.delivery_enabled && !payload.pickup_enabled) {
    return {
      ok: false,
      error: 'Mantenha ao menos entrega ou retirada ativa, senão ninguém consegue fechar pedido.',
    };
  }

  const { error } = await client.from('settings').update(payload).eq('id', 1);
  if (error) return { ok: false, error: 'Não foi possível salvar as configurações.' };

  // A marca aparece em todo o site: revalida tudo.
  revalidatePath('/', 'layout');
  return { ok: true, message: 'Configurações salvas.' };
}

/** Atalho do painel para abrir/fechar a loja sem entrar nas configurações. */
export async function toggleStoreOpen(open: boolean): Promise<ActionResult> {
  await requireFullAccess();
  const client = supabaseAdmin();
  if (!client) return NOT_CONFIGURED;

  const { error } = await client
    .from('settings')
    .update({ hours_mode: 'manual', is_open_manual: open })
    .eq('id', 1);

  if (error) return { ok: false, error: 'Não foi possível alterar o estado da loja.' };

  revalidatePath('/', 'layout');
  return {
    ok: true,
    message: open
      ? 'Loja aberta manualmente.'
      : 'Loja fechada manualmente. Volte para o modo automático nas configurações quando quiser.',
  };
}

/* ========================================================================= */
/* PDV — pedido manual de balcão ou telefone                                   */
/* ========================================================================= */

/** Busca de cliente por nome ou telefone, para o PDV reaproveitar o histórico. */
export async function lookupCustomers(term: string): Promise<
  { id: string; name: string; phone: string; orders_count: number; total_spent: number }[]
> {
  await requireFullAccess();
  const results = await searchCustomers(term, 6);
  return results.map((customer) => ({
    id: customer.id,
    name: customer.name,
    phone: customer.phone,
    orders_count: customer.orders_count,
    total_spent: customer.total_spent,
  }));
}

export type PdvItemInput = {
  product_id: string;
  quantity: number;
  options: OrderItemOption[];
  notes: string | null;
};

export type PdvInput = {
  items: PdvItemInput[];
  customerName: string;
  customerPhone: string;
  fulfillment: FulfillmentKind;
  neighborhoodId: string | null;
  addressStreet: string | null;
  addressNumber: string | null;
  addressComplement: string | null;
  paymentMethod: PaymentMethod;
  changeFor: number | null;
  couponCode: string | null;
  notes: string | null;
  /** Venda de balcão já entregue: entra concluída. */
  markAsDelivered: boolean;
};

export type PdvResult = { ok: true; code: string; orderId: string } | { ok: false; error: string };

/**
 * Lança um pedido manual. Reprecifica pelo banco, igual ao checkout do site —
 * o PDV não é um caminho paralelo para valores diferentes.
 */
export async function createManualOrder(input: PdvInput): Promise<PdvResult> {
  const session = await requireFullAccess();
  const client = supabaseAdmin();
  if (!client) return { ok: false, error: NOT_CONFIGURED_MESSAGE };

  const settings = await getSettings();

  const name = input.customerName.trim() || 'Venda de balcão';
  const phone = digitsOnly(input.customerPhone);

  if (input.items.length === 0) return { ok: false, error: 'Adicione itens ao pedido.' };
  if (input.fulfillment === 'delivery' && (!input.addressStreet || !input.addressNumber)) {
    return { ok: false, error: 'Informe rua e número para entrega.' };
  }

  const productIds = [...new Set(input.items.map((item) => item.product_id))];
  const { data: productRows, error: productsError } = await client
    .from('products')
    .select('*')
    .in('id', productIds);

  if (productsError) return { ok: false, error: 'Não foi possível confirmar os preços.' };

  const products = new Map(((productRows ?? []) as Product[]).map((p) => [p.id, p]));

  const priced = [];
  for (const item of input.items) {
    const product = products.get(item.product_id);
    if (!product) return { ok: false, error: 'Um dos itens não existe mais.' };

    const quantity = Math.max(1, Math.floor(item.quantity));
    const unitPrice = round2(
      Number(product.price) +
        (item.options ?? []).reduce((sum, option) => sum + Number(option.price_delta ?? 0), 0),
    );

    priced.push({
      product_id: product.id,
      name_snapshot: product.name,
      unit_price: unitPrice,
      quantity,
      line_total: round2(unitPrice * quantity),
      options: item.options ?? [],
      notes: item.notes?.trim() || null,
      track_stock: product.track_stock,
      stock: Number(product.stock),
      is_available: product.is_available,
    });
  }

  const subtotal = round2(priced.reduce((sum, item) => sum + item.line_total, 0));

  let neighborhood: Neighborhood | null = null;
  if (input.fulfillment === 'delivery' && input.neighborhoodId) {
    const { data } = await client
      .from('neighborhoods')
      .select('*')
      .eq('id', input.neighborhoodId)
      .maybeSingle();
    neighborhood = (data as Neighborhood | null) ?? null;
  }

  const deliveryFee = deliveryFeeFor(input.fulfillment, neighborhood, settings);

  let discount = 0;
  let couponCode: string | null = null;
  if (input.couponCode) {
    const code = input.couponCode.trim().toUpperCase();
    const { data } = await client.from('coupons').select('*').eq('code', code).maybeSingle();
    const evaluation = evaluateCoupon((data as Coupon | null) ?? null, subtotal);
    if (!evaluation.ok) return { ok: false, error: evaluation.reason };
    discount = evaluation.discount;
    couponCode = code;
    await client
      .from('coupons')
      .update({ uses: Number((data as Coupon).uses) + 1 })
      .eq('id', (data as Coupon).id);
  }

  const totals = orderTotals({ subtotal, deliveryFee, discount });
  const status: OrderStatus = input.markAsDelivered ? 'entregue' : 'aceito';
  const nowIso = new Date().toISOString();

  // Cliente só é registrado quando há telefone — venda anônima de balcão não
  // deve criar cadastro vazio.
  let customerId: string | null = null;
  if (phone.length >= 10) {
    const { data: existing } = await client
      .from('customers')
      .select('id, orders_count, total_spent')
      .eq('phone', phone)
      .maybeSingle();

    if (existing) {
      const row = existing as { id: string; orders_count: number; total_spent: number };
      customerId = row.id;
      await client
        .from('customers')
        .update({
          name,
          orders_count: Number(row.orders_count) + 1,
          total_spent: round2(Number(row.total_spent) + totals.total),
          last_order_at: nowIso,
        })
        .eq('id', row.id);
    } else {
      const { data: created } = await client
        .from('customers')
        .insert({
          name,
          phone,
          orders_count: 1,
          total_spent: totals.total,
          last_order_at: nowIso,
        })
        .select('id')
        .maybeSingle();
      customerId = (created as { id: string } | null)?.id ?? null;
    }
  }

  let orderId: string | null = null;
  let orderCode = '';

  for (let attempt = 0; attempt < 5 && !orderId; attempt += 1) {
    orderCode = generateOrderCode();
    const { data, error } = await client
      .from('orders')
      .insert({
        code: orderCode,
        channel: 'pdv',
        status,
        customer_id: customerId,
        customer_name: name.slice(0, 90),
        customer_phone: phone || '0000000000',
        fulfillment: input.fulfillment,
        neighborhood_id: neighborhood?.id ?? null,
        neighborhood_name: neighborhood?.name ?? null,
        address_street: input.addressStreet,
        address_number: input.addressNumber,
        address_complement: input.addressComplement,
        payment_method: input.paymentMethod,
        change_for: input.paymentMethod === 'dinheiro' ? input.changeFor : null,
        coupon_code: couponCode,
        subtotal: totals.subtotal,
        delivery_fee: totals.deliveryFee,
        discount: totals.discount,
        total: totals.total,
        notes: input.notes?.trim() || null,
        status_history: [{ status, at: nowIso, by: session.name }],
      })
      .select('id')
      .maybeSingle();

    if (data) orderId = (data as { id: string }).id;
    else if (error && !error.message.includes('duplicate')) {
      return { ok: false, error: 'Não foi possível registrar o pedido.' };
    }
  }

  if (!orderId) return { ok: false, error: 'Não foi possível registrar o pedido.' };

  const { error: itemsError } = await client.from('order_items').insert(
    priced.map((item) => ({
      order_id: orderId,
      product_id: item.product_id,
      name_snapshot: item.name_snapshot,
      unit_price: item.unit_price,
      quantity: item.quantity,
      line_total: item.line_total,
      options: item.options,
      notes: item.notes,
    })),
  );

  if (itemsError) {
    await client.from('orders').delete().eq('id', orderId);
    return { ok: false, error: 'Não foi possível registrar os itens.' };
  }

  for (const item of priced) {
    if (!item.track_stock) continue;
    const remaining = Math.max(0, item.stock - item.quantity);
    await client
      .from('products')
      .update({ stock: remaining, is_available: remaining > 0 ? item.is_available : false })
      .eq('id', item.product_id);
    await client.from('stock_movements').insert({
      product_id: item.product_id,
      delta: -item.quantity,
      reason: 'venda',
      note: `PDV ${orderCode}`,
      staff_name: session.name,
    });
  }

  revalidateCatalog();
  revalidatePath('/admin');
  revalidatePath('/admin/pedidos');

  return { ok: true, code: orderCode, orderId };
}

/* ========================================================================= */
/* UPLOAD DE IMAGENS                                                          */
/* ========================================================================= */

export type UploadResult = { ok: true; url: string } | { ok: false; error: string };

const MAX_UPLOAD_BYTES = 6 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];
const EXTENSION: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
};

/**
 * Envia uma imagem do computador para o Storage do Supabase e devolve a URL
 * pública. O bucket `produtos` é público para leitura, e a escrita só acontece
 * aqui — atrás do login do painel, com a service role.
 *
 * O nome do arquivo é sorteado: dois envios com o mesmo nome de origem não se
 * sobrescrevem, e o nome original não vira URL pública.
 */
export async function uploadImage(formData: FormData): Promise<UploadResult> {
  await requireSession();

  const client = supabaseAdmin();
  if (!client) return { ok: false, error: NOT_CONFIGURED_MESSAGE };

  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: 'Nenhuma imagem selecionada.' };
  }

  if (!ALLOWED_TYPES.includes(file.type)) {
    return { ok: false, error: 'Formato não aceito. Use JPG, PNG, WEBP, AVIF ou GIF.' };
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    const mb = (file.size / 1024 / 1024).toFixed(1).replace('.', ',');
    return { ok: false, error: `Imagem de ${mb} MB. O limite é 6 MB — reduza antes de enviar.` };
  }

  // Pastas separadas para a vitrine e para a marca, facilitando a limpeza.
  const rawFolder = String(formData.get('folder') ?? 'produtos');
  const folder = ['produtos', 'marca'].includes(rawFolder) ? rawFolder : 'produtos';
  const path = `${folder}/${crypto.randomUUID()}.${EXTENSION[file.type] ?? 'jpg'}`;

  const { error } = await client.storage
    .from('produtos')
    .upload(path, file, { contentType: file.type, cacheControl: '31536000', upsert: false });

  if (error) {
    return {
      ok: false,
      error: error.message.includes('Bucket not found')
        ? 'O bucket "produtos" não existe. Rode supabase/schema.sql novamente no Supabase.'
        : 'Não foi possível enviar a imagem. Tente novamente.',
    };
  }

  const { data } = client.storage.from('produtos').getPublicUrl(path);
  return { ok: true, url: data.publicUrl };
}
