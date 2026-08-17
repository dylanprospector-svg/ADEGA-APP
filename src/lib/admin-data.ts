import 'server-only';
import { requireAdminClient, supabaseAdmin } from './supabase';
import type {
  Category,
  Coupon,
  Courier,
  Customer,
  Neighborhood,
  Order,
  Product,
  Promotion,
  Review,
  SpecialOrder,
  Staff,
  StockMovement,
} from './types';

/** true quando o painel tem acesso privilegiado ao banco. */
export function isPanelReady(): boolean {
  return supabaseAdmin() !== null;
}

function num<T extends Record<string, unknown>>(row: T, keys: (keyof T)[]): T {
  const copy = { ...row };
  for (const key of keys) {
    if (copy[key] != null) copy[key] = Number(copy[key]) as T[keyof T];
  }
  return copy;
}

/* ------------------------------------------------------------------------- */
/* Catálogo                                                                   */
/* ------------------------------------------------------------------------- */

export async function listCategories(): Promise<Category[]> {
  const client = supabaseAdmin();
  if (!client) return [];
  const { data } = await client.from('categories').select('*').order('sort_order').order('name');
  return (data ?? []) as Category[];
}

export async function listProducts(): Promise<Product[]> {
  const client = supabaseAdmin();
  if (!client) return [];
  const { data } = await client
    .from('products')
    .select('*')
    .order('sort_order')
    .order('name');
  return ((data ?? []) as Product[]).map((product) =>
    num(product, ['price', 'compare_at_price', 'cost', 'stock', 'min_stock', 'abv']),
  );
}

export async function getProduct(id: string): Promise<Product | null> {
  const client = supabaseAdmin();
  if (!client) return null;
  const { data } = await client.from('products').select('*').eq('id', id).maybeSingle();
  if (!data) return null;
  return num(data as Product, ['price', 'compare_at_price', 'cost', 'stock', 'min_stock', 'abv']);
}

export async function listPromotions(): Promise<Promotion[]> {
  const client = supabaseAdmin();
  if (!client) return [];
  const { data } = await client
    .from('promotions')
    .select('*')
    .order('created_at', { ascending: false });
  return ((data ?? []) as Promotion[]).map((promo) => num(promo, ['promo_price']));
}

export async function listCoupons(): Promise<Coupon[]> {
  const client = supabaseAdmin();
  if (!client) return [];
  const { data } = await client
    .from('coupons')
    .select('*')
    .order('created_at', { ascending: false });
  return ((data ?? []) as Coupon[]).map((coupon) => num(coupon, ['value', 'min_order', 'uses']));
}

/* ------------------------------------------------------------------------- */
/* Entrega                                                                    */
/* ------------------------------------------------------------------------- */

export async function listNeighborhoods(): Promise<Neighborhood[]> {
  const client = supabaseAdmin();
  if (!client) return [];
  const { data } = await client
    .from('neighborhoods')
    .select('*')
    .order('sort_order')
    .order('name');
  return ((data ?? []) as Neighborhood[]).map((n) =>
    num(n, ['delivery_fee', 'min_order', 'eta_minutes']),
  );
}

export async function listCouriers(): Promise<Courier[]> {
  const client = supabaseAdmin();
  if (!client) return [];
  const { data } = await client.from('couriers').select('*').order('name');
  return (data ?? []) as Courier[];
}

/* ------------------------------------------------------------------------- */
/* Estoque                                                                    */
/* ------------------------------------------------------------------------- */

export async function listStockMovements(limit = 40): Promise<StockMovement[]> {
  const client = supabaseAdmin();
  if (!client) return [];
  const { data } = await client
    .from('stock_movements')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  return (data ?? []) as StockMovement[];
}

/* ------------------------------------------------------------------------- */
/* Avaliações, encomendas, equipe                                             */
/* ------------------------------------------------------------------------- */

export async function listAllReviews(): Promise<Review[]> {
  const client = supabaseAdmin();
  if (!client) return [];
  const { data } = await client
    .from('reviews')
    .select('*')
    .order('created_at', { ascending: false });
  return (data ?? []) as Review[];
}

export async function listSpecialOrders(): Promise<SpecialOrder[]> {
  const client = supabaseAdmin();
  if (!client) return [];
  const { data } = await client
    .from('special_orders')
    .select('*')
    .order('created_at', { ascending: false });
  return ((data ?? []) as SpecialOrder[]).map((order) => num(order, ['budget', 'quantity']));
}

export async function listStaff(): Promise<Staff[]> {
  const client = supabaseAdmin();
  if (!client) return [];
  const { data } = await client
    .from('staff')
    .select('id, username, name, role, status, created_at, approved_at, last_login_at')
    .order('created_at', { ascending: false });
  return (data ?? []) as Staff[];
}

/* ------------------------------------------------------------------------- */
/* Clientes (usado na busca do PDV)                                           */
/* ------------------------------------------------------------------------- */

export async function searchCustomers(term: string, limit = 8): Promise<Customer[]> {
  const client = supabaseAdmin();
  if (!client || term.trim().length < 3) return [];

  const query = term.trim();
  const digits = query.replace(/\D/g, '');
  // Busca por nome ou por telefone, conforme o que a pessoa digitou.
  const filter = digits.length >= 3 ? `phone.ilike.%${digits}%` : `name.ilike.%${query}%`;

  const { data } = await client
    .from('customers')
    .select('*')
    .or(filter)
    .order('last_order_at', { ascending: false, nullsFirst: false })
    .limit(limit);

  return ((data ?? []) as Customer[]).map((customer) => num(customer, ['total_spent', 'orders_count']));
}

/* ------------------------------------------------------------------------- */
/* Painel — números do resumo                                                 */
/* ------------------------------------------------------------------------- */

export type DashboardSummary = {
  todayRevenue: number;
  todayOrders: number;
  weekRevenue: number;
  weekOrders: number;
  averageTicket: number;
  pendingOrders: number;
  lowStock: { id: string; name: string; stock: number; min_stock: number }[];
  pendingReviews: number;
  newSpecialOrders: number;
  /** Faturamento por dia nos últimos 7 dias, do mais antigo ao mais recente. */
  dailyRevenue: { date: string; total: number; orders: number }[];
};

/** Pedidos que ainda não foram concluídos nem cancelados. */
export async function countPendingOrders(): Promise<number> {
  const client = supabaseAdmin();
  if (!client) return 0;
  const { count } = await client
    .from('orders')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'novo');
  return count ?? 0;
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const empty: DashboardSummary = {
    todayRevenue: 0,
    todayOrders: 0,
    weekRevenue: 0,
    weekOrders: 0,
    averageTicket: 0,
    pendingOrders: 0,
    lowStock: [],
    pendingReviews: 0,
    newSpecialOrders: 0,
    dailyRevenue: [],
  };

  const client = supabaseAdmin();
  if (!client) return empty;

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // Sete dias incluindo hoje.
  const weekStart = new Date(startOfToday);
  weekStart.setDate(weekStart.getDate() - 6);

  const [ordersRes, productsRes, reviewsRes, specialRes, pendingCount] = await Promise.all([
    client
      .from('orders')
      .select('total, status, created_at')
      .gte('created_at', weekStart.toISOString()),
    client
      .from('products')
      .select('id, name, stock, min_stock, track_stock')
      .eq('track_stock', true),
    client.from('reviews').select('id', { count: 'exact', head: true }).eq('is_approved', false),
    client.from('special_orders').select('id', { count: 'exact', head: true }).eq('status', 'novo'),
    countPendingOrders(),
  ]);

  const orders = ((ordersRes.data ?? []) as { total: number; status: string; created_at: string }[])
    // Pedido cancelado não conta como venda.
    .filter((order) => order.status !== 'cancelado');

  const dayKey = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

  const buckets = new Map<string, { total: number; orders: number }>();
  for (let index = 0; index < 7; index += 1) {
    const day = new Date(weekStart);
    day.setDate(day.getDate() + index);
    buckets.set(dayKey(day), { total: 0, orders: 0 });
  }

  let todayRevenue = 0;
  let todayOrders = 0;
  let weekRevenue = 0;

  for (const order of orders) {
    const total = Number(order.total);
    const created = new Date(order.created_at);
    weekRevenue += total;

    const bucket = buckets.get(dayKey(created));
    if (bucket) {
      bucket.total += total;
      bucket.orders += 1;
    }

    if (created >= startOfToday) {
      todayRevenue += total;
      todayOrders += 1;
    }
  }

  const lowStock = ((productsRes.data ?? []) as {
    id: string;
    name: string;
    stock: number;
    min_stock: number;
  }[])
    .map((product) => ({
      ...product,
      stock: Number(product.stock),
      min_stock: Number(product.min_stock),
    }))
    .filter((product) => product.stock <= product.min_stock)
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 8);

  return {
    todayRevenue: Math.round(todayRevenue * 100) / 100,
    todayOrders,
    weekRevenue: Math.round(weekRevenue * 100) / 100,
    weekOrders: orders.length,
    averageTicket:
      orders.length === 0 ? 0 : Math.round((weekRevenue / orders.length) * 100) / 100,
    pendingOrders: pendingCount,
    lowStock,
    pendingReviews: reviewsRes.count ?? 0,
    newSpecialOrders: specialRes.count ?? 0,
    dailyRevenue: [...buckets.entries()].map(([date, value]) => ({ date, ...value })),
  };
}

/** Pedidos recentes para o resumo. */
export async function recentOrders(limit = 8): Promise<Order[]> {
  const client = supabaseAdmin();
  if (!client) return [];
  const { data } = await client
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  return ((data ?? []) as Order[]).map((order) =>
    num(order, ['subtotal', 'delivery_fee', 'discount', 'total']),
  );
}

export { requireAdminClient };
