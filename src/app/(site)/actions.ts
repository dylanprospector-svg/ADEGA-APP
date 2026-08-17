'use server';

import { revalidatePath } from 'next/cache';
import { digitsOnly } from '@/lib/format';
import { deliveryFeeFor, evaluateCoupon, minimumOrderFor, orderTotals, round2 } from '@/lib/pricing';
import { getSettings } from '@/lib/settings';
import { supabaseAdmin, supabasePublic } from '@/lib/supabase';
import { generateOrderCode } from '@/lib/text';
import type {
  Coupon,
  FulfillmentKind,
  Neighborhood,
  OrderItemOption,
  OrderWithItems,
  PaymentMethod,
  Product,
} from '@/lib/types';
import { buildOrderMessage, whatsappLink } from '@/lib/whatsapp';

/* ------------------------------------------------------------------------- */
/* Cupom                                                                      */
/* ------------------------------------------------------------------------- */

export type CouponResult =
  | { ok: true; code: string; discount: number; description: string }
  | { ok: false; error: string };

/**
 * Valida o cupom no servidor. O cliente nunca vê a tabela de cupons — RLS não
 * dá acesso a ela — então o desconto é sempre calculado aqui.
 */
export async function checkCoupon(rawCode: string, subtotal: number): Promise<CouponResult> {
  const settings = await getSettings();
  if (!settings.coupons_enabled) {
    return { ok: false, error: 'Os cupons estão desativados neste momento.' };
  }

  const code = rawCode.trim().toUpperCase();
  if (!code) return { ok: false, error: 'Informe um código de cupom.' };

  const client = supabaseAdmin();
  if (!client) {
    return { ok: false, error: 'Cupons indisponíveis: banco de dados não configurado.' };
  }

  const { data, error } = await client
    .from('coupons')
    .select('*')
    .eq('code', code)
    .maybeSingle();

  if (error) return { ok: false, error: 'Não foi possível validar o cupom agora.' };

  const result = evaluateCoupon((data as Coupon | null) ?? null, round2(subtotal));
  if (!result.ok) return { ok: false, error: result.reason };

  const description =
    result.coupon.kind === 'percent'
      ? `${result.coupon.value.toString().replace('.', ',')}% de desconto`
      : 'Desconto aplicado';

  return { ok: true, code, discount: result.discount, description };
}

/* ------------------------------------------------------------------------- */
/* Pedido                                                                     */
/* ------------------------------------------------------------------------- */

export type CheckoutItemInput = {
  product_id: string;
  quantity: number;
  options: OrderItemOption[];
  notes: string | null;
};

export type CheckoutInput = {
  items: CheckoutItemInput[];
  customerName: string;
  customerPhone: string;
  fulfillment: FulfillmentKind;
  neighborhoodId: string | null;
  addressStreet: string | null;
  addressNumber: string | null;
  addressComplement: string | null;
  addressReference: string | null;
  paymentMethod: PaymentMethod;
  changeFor: number | null;
  couponCode: string | null;
  notes: string | null;
};

export type CheckoutResult =
  | { ok: true; code: string; whatsappUrl: string; saved: boolean }
  | { ok: false; error: string };

/**
 * Cria o pedido.
 *
 * Tudo que envolve dinheiro é recalculado a partir do banco: preço do produto,
 * promoção vigente, valor dos complementos, taxa do bairro e desconto do
 * cupom. O que vem do navegador é só a intenção (o que, quanto, para onde).
 */
export async function submitOrder(input: CheckoutInput): Promise<CheckoutResult> {
  const settings = await getSettings();

  const name = input.customerName.trim();
  const phone = digitsOnly(input.customerPhone);

  if (name.length < 2) return { ok: false, error: 'Informe o nome de quem vai receber.' };
  if (phone.length < 10) return { ok: false, error: 'Informe um telefone válido com DDD.' };
  if (input.items.length === 0) return { ok: false, error: 'Seu carrinho está vazio.' };

  if (input.fulfillment === 'delivery' && !settings.delivery_enabled) {
    return { ok: false, error: 'A entrega está desativada neste momento.' };
  }
  if (input.fulfillment === 'pickup' && !settings.pickup_enabled) {
    return { ok: false, error: 'A retirada no balcão está desativada neste momento.' };
  }
  if (input.fulfillment === 'delivery' && (!input.addressStreet || !input.addressNumber)) {
    return { ok: false, error: 'Informe rua e número para a entrega.' };
  }

  const client = supabaseAdmin();

  /* --- Sem banco configurado: gera a mensagem, avisa que não foi salvo ----- */
  if (!client) {
    const fallbackItems = input.items.map((item, index) => ({
      id: `local-${index}`,
      order_id: 'local',
      product_id: item.product_id,
      name_snapshot: 'Item do pedido',
      unit_price: 0,
      quantity: item.quantity,
      line_total: 0,
      options: item.options,
      notes: item.notes,
    }));

    const code = generateOrderCode();
    const draft = {
      code,
      customer_name: name,
      customer_phone: phone,
      fulfillment: input.fulfillment,
      neighborhood_name: null,
      address_street: input.addressStreet,
      address_number: input.addressNumber,
      address_complement: input.addressComplement,
      address_reference: input.addressReference,
      payment_method: input.paymentMethod,
      change_for: input.changeFor,
      coupon_code: null,
      subtotal: 0,
      delivery_fee: 0,
      discount: 0,
      total: 0,
      notes: input.notes,
      items: fallbackItems,
    } as unknown as OrderWithItems;

    return {
      ok: true,
      code,
      whatsappUrl: whatsappLink(settings.whatsapp_number, buildOrderMessage(draft, settings)),
      saved: false,
    };
  }

  /* --- Reprecificação a partir do banco ----------------------------------- */
  const productIds = [...new Set(input.items.map((item) => item.product_id))];

  const [productsRes, promotionsRes, optionItemsRes] = await Promise.all([
    client.from('products').select('*').in('id', productIds),
    client.from('promotions').select('*').in('product_id', productIds).eq('is_active', true),
    client.from('product_option_items').select('name, price_delta, option_id'),
  ]);

  if (productsRes.error) {
    return { ok: false, error: 'Não foi possível confirmar os preços. Tente novamente.' };
  }

  const products = new Map(
    ((productsRes.data ?? []) as Product[]).map((product) => [product.id, product]),
  );

  const now = new Date();
  const promoByProduct = new Map<string, number>();
  for (const promo of (promotionsRes.data ?? []) as {
    product_id: string;
    promo_price: number;
    starts_at: string;
    ends_at: string | null;
    is_active: boolean;
  }[]) {
    if (!promo.is_active) continue;
    if (new Date(promo.starts_at) > now) continue;
    if (promo.ends_at && new Date(promo.ends_at) < now) continue;
    const current = promoByProduct.get(promo.product_id);
    const price = Number(promo.promo_price);
    if (current == null || price < current) promoByProduct.set(promo.product_id, price);
  }

  // Preços dos complementos, indexados por nome — o carrinho envia nomes.
  const optionPrices = new Map<string, number>();
  for (const item of (optionItemsRes.data ?? []) as { name: string; price_delta: number }[]) {
    const delta = Number(item.price_delta);
    // Em caso de nomes repetidos entre produtos, vale o menor acréscimo.
    const current = optionPrices.get(item.name);
    if (current == null || delta < current) optionPrices.set(item.name, delta);
  }

  const priced: {
    product_id: string;
    name_snapshot: string;
    unit_price: number;
    quantity: number;
    line_total: number;
    options: OrderItemOption[];
    notes: string | null;
  }[] = [];

  for (const item of input.items) {
    const product = products.get(item.product_id);
    if (!product) {
      return { ok: false, error: 'Um dos itens saiu do catálogo. Revise seu carrinho.' };
    }
    if (!product.is_available) {
      return { ok: false, error: `"${product.name}" não está disponível no momento.` };
    }

    const quantity = Math.max(1, Math.floor(item.quantity));

    if (product.track_stock && Number(product.stock) < quantity) {
      return {
        ok: false,
        error:
          Number(product.stock) <= 0
            ? `"${product.name}" está esgotado.`
            : `Temos apenas ${product.stock} unidade(s) de "${product.name}".`,
      };
    }

    const promoPrice = promoByProduct.get(product.id);
    const base =
      promoPrice != null && promoPrice < Number(product.price)
        ? promoPrice
        : Number(product.price);

    const options = (item.options ?? []).map((option) => ({
      option: option.option,
      item: option.item,
      price_delta: optionPrices.get(option.item) ?? 0,
    }));

    const unitPrice = round2(
      base + options.reduce((sum, option) => sum + option.price_delta, 0),
    );

    priced.push({
      product_id: product.id,
      name_snapshot: product.name,
      unit_price: unitPrice,
      quantity,
      line_total: round2(unitPrice * quantity),
      options,
      notes: item.notes?.trim() || null,
    });
  }

  const subtotal = round2(priced.reduce((sum, item) => sum + item.line_total, 0));

  /* --- Bairro, taxa e pedido mínimo --------------------------------------- */
  let neighborhood: Neighborhood | null = null;
  if (input.fulfillment === 'delivery' && input.neighborhoodId) {
    const { data } = await client
      .from('neighborhoods')
      .select('*')
      .eq('id', input.neighborhoodId)
      .eq('is_active', true)
      .maybeSingle();
    neighborhood = (data as Neighborhood | null) ?? null;
  }

  const deliveryFee = deliveryFeeFor(input.fulfillment, neighborhood, settings);
  const minimum = minimumOrderFor(input.fulfillment, neighborhood, settings);

  if (subtotal < minimum) {
    return {
      ok: false,
      error: `O pedido mínimo para entrega neste bairro é de ${new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
      }).format(minimum)}.`,
    };
  }

  /* --- Cupom -------------------------------------------------------------- */
  let discount = 0;
  let couponCode: string | null = null;
  let couponId: string | null = null;
  let couponUses = 0;

  if (input.couponCode && settings.coupons_enabled) {
    const code = input.couponCode.trim().toUpperCase();
    const { data } = await client.from('coupons').select('*').eq('code', code).maybeSingle();
    const coupon = (data as Coupon | null) ?? null;
    const evaluation = evaluateCoupon(coupon, subtotal);

    if (!evaluation.ok) return { ok: false, error: evaluation.reason };

    discount = evaluation.discount;
    couponCode = code;
    couponId = coupon?.id ?? null;
    couponUses = Number(coupon?.uses ?? 0);
  }

  const totals = orderTotals({ subtotal, deliveryFee, discount });

  /* --- Cliente (histórico usado pelo PDV) --------------------------------- */
  let customerId: string | null = null;
  const { data: existingCustomer } = await client
    .from('customers')
    .select('id, orders_count, total_spent')
    .eq('phone', phone)
    .maybeSingle();

  if (existingCustomer) {
    customerId = (existingCustomer as { id: string }).id;
    await client
      .from('customers')
      .update({
        name,
        orders_count: Number((existingCustomer as { orders_count: number }).orders_count) + 1,
        total_spent: round2(
          Number((existingCustomer as { total_spent: number }).total_spent) + totals.total,
        ),
        last_order_at: new Date().toISOString(),
      })
      .eq('id', customerId);
  } else {
    const { data: created } = await client
      .from('customers')
      .insert({
        name,
        phone,
        orders_count: 1,
        total_spent: totals.total,
        last_order_at: new Date().toISOString(),
      })
      .select('id')
      .maybeSingle();
    customerId = (created as { id: string } | null)?.id ?? null;
  }

  /* --- Grava o pedido ----------------------------------------------------- */
  // Código curto único; em colisão (raríssima) tenta de novo.
  let orderId: string | null = null;
  let orderCode = '';

  for (let attempt = 0; attempt < 5 && !orderId; attempt += 1) {
    orderCode = generateOrderCode();
    const { data, error } = await client
      .from('orders')
      .insert({
        code: orderCode,
        channel: 'web',
        status: 'novo',
        customer_id: customerId,
        customer_name: name,
        customer_phone: phone,
        fulfillment: input.fulfillment,
        neighborhood_id: neighborhood?.id ?? null,
        neighborhood_name: neighborhood?.name ?? null,
        address_street: input.fulfillment === 'delivery' ? input.addressStreet : null,
        address_number: input.fulfillment === 'delivery' ? input.addressNumber : null,
        address_complement: input.fulfillment === 'delivery' ? input.addressComplement : null,
        address_reference: input.fulfillment === 'delivery' ? input.addressReference : null,
        payment_method: input.paymentMethod,
        change_for: input.paymentMethod === 'dinheiro' ? input.changeFor : null,
        coupon_code: couponCode,
        subtotal: totals.subtotal,
        delivery_fee: totals.deliveryFee,
        discount: totals.discount,
        total: totals.total,
        notes: input.notes?.trim() || null,
        status_history: [{ status: 'novo', at: new Date().toISOString(), by: 'cliente' }],
      })
      .select('id')
      .maybeSingle();

    if (data) orderId = (data as { id: string }).id;
    else if (error && !error.message.includes('duplicate')) {
      return { ok: false, error: 'Não foi possível registrar o pedido. Tente novamente.' };
    }
  }

  if (!orderId) {
    return { ok: false, error: 'Não foi possível registrar o pedido. Tente novamente.' };
  }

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
    // Sem itens o pedido não serve para nada — desfaz para não sujar a fila.
    await client.from('orders').delete().eq('id', orderId);
    return { ok: false, error: 'Não foi possível registrar os itens. Tente novamente.' };
  }

  /* --- Baixa de estoque --------------------------------------------------- */
  // Volume de adega não justifica lock: a baixa é sequencial e registrada em
  // stock_movements, e o painel mostra divergência no relatório de estoque.
  for (const item of priced) {
    const product = products.get(item.product_id);
    if (!product?.track_stock) continue;

    const remaining = Math.max(0, Number(product.stock) - item.quantity);
    await client
      .from('products')
      .update({ stock: remaining, is_available: remaining > 0 ? product.is_available : false })
      .eq('id', item.product_id);

    await client.from('stock_movements').insert({
      product_id: item.product_id,
      delta: -item.quantity,
      reason: 'venda',
      note: `Pedido ${orderCode}`,
    });
  }

  if (couponId) {
    await client.from('coupons').update({ uses: couponUses + 1 }).eq('id', couponId);
  }

  /* --- Mensagem do WhatsApp ---------------------------------------------- */
  const order = {
    code: orderCode,
    customer_name: name,
    customer_phone: phone,
    fulfillment: input.fulfillment,
    neighborhood_name: neighborhood?.name ?? null,
    address_street: input.addressStreet,
    address_number: input.addressNumber,
    address_complement: input.addressComplement,
    address_reference: input.addressReference,
    payment_method: input.paymentMethod,
    change_for: input.changeFor,
    coupon_code: couponCode,
    subtotal: totals.subtotal,
    delivery_fee: totals.deliveryFee,
    discount: totals.discount,
    total: totals.total,
    notes: input.notes,
    items: priced.map((item, index) => ({
      id: String(index),
      order_id: orderId,
      ...item,
    })),
  } as unknown as OrderWithItems;

  revalidatePath('/cardapio');

  return {
    ok: true,
    code: orderCode,
    whatsappUrl: whatsappLink(settings.whatsapp_number, buildOrderMessage(order, settings)),
    saved: true,
  };
}

/* ------------------------------------------------------------------------- */
/* Avaliação                                                                  */
/* ------------------------------------------------------------------------- */

export type SimpleResult = { ok: true; message: string } | { ok: false; error: string };

export async function submitReview(formData: FormData): Promise<SimpleResult> {
  const settings = await getSettings();
  if (!settings.reviews_enabled) {
    return { ok: false, error: 'As avaliações estão desativadas neste momento.' };
  }

  const name = String(formData.get('customer_name') ?? '').trim();
  const rating = Number(formData.get('rating') ?? 0);
  const comment = String(formData.get('comment') ?? '').trim();

  if (name.length < 2) return { ok: false, error: 'Informe seu nome.' };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: 'Escolha uma nota de 1 a 5.' };
  }
  if (comment.length > 600) {
    return { ok: false, error: 'O comentário deve ter no máximo 600 caracteres.' };
  }

  // Avaliação entra pela chave anon: a RLS obriga is_approved = false.
  const client = supabaseAdmin() ?? supabasePublic();
  if (!client) return { ok: false, error: 'Avaliações indisponíveis no momento.' };

  const { error } = await client.from('reviews').insert({
    customer_name: name.slice(0, 80),
    rating,
    comment: comment || null,
    is_approved: false,
  });

  if (error) return { ok: false, error: 'Não foi possível enviar sua avaliação.' };

  revalidatePath('/');
  return {
    ok: true,
    message: 'Avaliação enviada. Ela aparecerá no site após a conferência da equipe.',
  };
}

/* ------------------------------------------------------------------------- */
/* Encomenda especial                                                         */
/* ------------------------------------------------------------------------- */

export async function submitSpecialOrder(formData: FormData): Promise<SimpleResult> {
  const settings = await getSettings();
  if (!settings.special_orders_enabled) {
    return { ok: false, error: 'As encomendas especiais estão desativadas neste momento.' };
  }

  const name = String(formData.get('name') ?? '').trim();
  const phone = digitsOnly(String(formData.get('phone') ?? ''));
  const email = String(formData.get('email') ?? '').trim();
  const kind = String(formData.get('kind') ?? 'evento');
  const quantityRaw = String(formData.get('quantity') ?? '').trim();
  const desiredDate = String(formData.get('desired_date') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();

  if (name.length < 2) return { ok: false, error: 'Informe seu nome ou o nome da empresa.' };
  if (phone.length < 10) return { ok: false, error: 'Informe um telefone válido com DDD.' };
  if (!['evento', 'atacado', 'presente'].includes(kind)) {
    return { ok: false, error: 'Selecione o tipo de encomenda.' };
  }
  if (description.length < 10) {
    return { ok: false, error: 'Descreva o que você precisa em pelo menos 10 caracteres.' };
  }

  const quantity = quantityRaw ? Number.parseInt(quantityRaw, 10) : null;

  // A faixa de orçamento é opcional; guardamos o piso da faixa em `budget`
  // para o painel poder ordenar as solicitações por porte.
  const BUDGET_FLOOR: Record<string, number> = {
    'ate-1000': 0,
    '1000-3000': 1000,
    '3000-8000': 3000,
    'acima-8000': 8000,
  };
  const budgetRange = String(formData.get('budget_range') ?? '');
  const budget = budgetRange in BUDGET_FLOOR ? BUDGET_FLOOR[budgetRange] : null;

  const client = supabaseAdmin() ?? supabasePublic();
  if (!client) return { ok: false, error: 'Encomendas indisponíveis no momento.' };

  const { error } = await client.from('special_orders').insert({
    name: name.slice(0, 120),
    phone,
    email: email || null,
    kind,
    quantity: quantity && Number.isFinite(quantity) ? quantity : null,
    desired_date: desiredDate || null,
    budget,
    description: description.slice(0, 2000),
    status: 'novo',
  });

  if (error) return { ok: false, error: 'Não foi possível registrar sua encomenda.' };

  return {
    ok: true,
    message:
      'Encomenda registrada. Nossa equipe entra em contato pelo telefone informado para confirmar itens, prazo e valores.',
  };
}
