import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/**
 * O sistema roda antes do Supabase estar configurado: nesse caso o site
 * público cai em dados de demonstração e o painel avisa o que falta, em vez
 * de estourar erro. Isso mantém o projeto navegável no primeiro `npm run dev`.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(url && anonKey);
}

export function hasServiceRole(): boolean {
  return Boolean(url && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/**
 * O Next mantém um cache de dados persistente para chamadas `fetch`, e a
 * supabase-js usa fetch por baixo. Sem isto, preço, estoque e até as cores da
 * loja podem sair de uma resposta guardada em build anterior — o painel salva,
 * o site continua mostrando o valor velho.
 */
const uncachedFetch: typeof fetch = (input, init) =>
  fetch(input, { ...init, cache: 'no-store' });

let publicClient: SupabaseClient | null = null;

/** Cliente com a chave anon: sujeito a RLS, só lê a vitrine. */
export function supabasePublic(): SupabaseClient | null {
  if (!url || !anonKey) return null;
  publicClient ??= createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: uncachedFetch },
  });
  return publicClient;
}

let adminClient: SupabaseClient | null = null;

/**
 * Cliente privilegiado (service role) — ignora RLS.
 * SOMENTE no servidor, sempre atrás do login do painel.
 */
export function supabaseAdmin(): SupabaseClient | null {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  adminClient ??= createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: uncachedFetch },
  });
  return adminClient;
}

/** Igual a supabaseAdmin(), mas lança quando não configurado. */
export function requireAdminClient(): SupabaseClient {
  const client = supabaseAdmin();
  if (!client) {
    throw new Error(
      'Supabase não configurado. Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em .env.local.',
    );
  }
  return client;
}
