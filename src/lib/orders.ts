import 'server-only';
import { supabaseAdmin } from './supabase';
import type { Order, OrderItem, OrderWithItems } from './types';

function normalizeOrder(order: Order): Order {
  return {
    ...order,
    subtotal: Number(order.subtotal),
    delivery_fee: Number(order.delivery_fee),
    discount: Number(order.discount),
    total: Number(order.total),
    change_for: order.change_for == null ? null : Number(order.change_for),
    status_history: Array.isArray(order.status_history) ? order.status_history : [],
  };
}

function normalizeItem(item: OrderItem): OrderItem {
  return {
    ...item,
    unit_price: Number(item.unit_price),
    line_total: Number(item.line_total),
    options: Array.isArray(item.options) ? item.options : [],
  };
}

/**
 * Pedido pelo código de acompanhamento.
 *
 * A leitura passa pela service role porque a tabela `orders` não é exposta ao
 * público: o código curto é a credencial, e a página que consome isto mascara
 * o telefone do cliente.
 */
export async function getOrderByCode(code: string): Promise<OrderWithItems | null> {
  const client = supabaseAdmin();
  if (!client) return null;

  const normalized = code.trim().toUpperCase();
  if (!/^[A-Z0-9]{4,10}$/.test(normalized)) return null;

  const { data, error } = await client
    .from('orders')
    .select('*')
    .eq('code', normalized)
    .maybeSingle();

  if (error || !data) return null;

  const order = normalizeOrder(data as Order);

  const { data: itemRows } = await client
    .from('order_items')
    .select('*')
    .eq('order_id', order.id);

  return {
    ...order,
    items: ((itemRows ?? []) as OrderItem[]).map(normalizeItem),
  };
}

/** Pedido por id, para o painel. */
export async function getOrderById(id: string): Promise<OrderWithItems | null> {
  const client = supabaseAdmin();
  if (!client) return null;

  const { data, error } = await client.from('orders').select('*').eq('id', id).maybeSingle();
  if (error || !data) return null;

  const order = normalizeOrder(data as Order);

  const { data: itemRows } = await client
    .from('order_items')
    .select('*')
    .eq('order_id', order.id);

  return {
    ...order,
    items: ((itemRows ?? []) as OrderItem[]).map(normalizeItem),
  };
}

/** Fila de pedidos do painel. */
export async function listOrders(options?: {
  status?: string;
  limit?: number;
}): Promise<Order[]> {
  const client = supabaseAdmin();
  if (!client) return [];

  let query = client
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(options?.limit ?? 60);

  if (options?.status && options.status !== 'todos') {
    query = query.eq('status', options.status);
  }

  const { data, error } = await query;
  if (error || !data) return [];
  return (data as Order[]).map(normalizeOrder);
}

/** Esconde o miolo do telefone na página pública de acompanhamento. */
export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 6) return '•••';
  return `(${digits.slice(0, 2)}) ••••-${digits.slice(-4)}`;
}
