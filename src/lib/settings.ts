import 'server-only';
import { cache } from 'react';
import { DEFAULT_SETTINGS } from './brand';
import { supabaseAdmin, supabasePublic } from './supabase';
import type { OpeningHour, Settings } from './types';

function normalize(row: Record<string, unknown>): Settings {
  const hours = Array.isArray(row.opening_hours)
    ? (row.opening_hours as OpeningHour[])
    : DEFAULT_SETTINGS.opening_hours;

  return {
    ...DEFAULT_SETTINGS,
    ...(row as Partial<Settings>),
    opening_hours: hours,
    default_delivery_fee: Number(row.default_delivery_fee ?? DEFAULT_SETTINGS.default_delivery_fee),
    min_order_value: Number(row.min_order_value ?? DEFAULT_SETTINGS.min_order_value),
  } as Settings;
}

/**
 * Configurações da loja — nome, cores, contatos, horários e liga/desliga.
 * Cacheado por requisição. Se o Supabase não estiver configurado, devolve os
 * padrões, para o site continuar navegável.
 */
export const getSettings = cache(async (): Promise<Settings> => {
  const client = supabaseAdmin() ?? supabasePublic();
  if (!client) return DEFAULT_SETTINGS;

  const { data, error } = await client.from('settings').select('*').eq('id', 1).maybeSingle();
  if (error || !data) return DEFAULT_SETTINGS;
  return normalize(data as Record<string, unknown>);
});
