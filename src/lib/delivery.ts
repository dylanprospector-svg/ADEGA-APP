import 'server-only';
import { supabaseAdmin, supabasePublic } from './supabase';
import type { Neighborhood } from './types';

/** Bairros atendidos, com taxa e pedido mínimo próprios. */
export async function getActiveNeighborhoods(): Promise<Neighborhood[]> {
  const client = supabaseAdmin() ?? supabasePublic();
  if (!client) return [];

  const { data, error } = await client
    .from('neighborhoods')
    .select('*')
    .eq('is_active', true)
    .order('sort_order')
    .order('name');

  if (error || !data) return [];

  return (data as Neighborhood[]).map((neighborhood) => ({
    ...neighborhood,
    delivery_fee: Number(neighborhood.delivery_fee),
    min_order: Number(neighborhood.min_order),
  }));
}
