import { NextResponse } from 'next/server';
import { hasFullAccess } from '@/lib/auth';
import { getSession } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabase';

/**
 * Contagem de pedidos novos, consultada pelo painel para tocar o alerta sonoro.
 * Resposta mínima de propósito: só o número e o código do mais recente.
 */
export async function GET() {
  const session = await getSession();
  if (!session || !hasFullAccess(session.role)) {
    return NextResponse.json({ error: 'não autorizado' }, { status: 401 });
  }

  const client = supabaseAdmin();
  if (!client) return NextResponse.json({ count: 0, latest: null });

  const { count } = await client
    .from('orders')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'novo');

  const { data } = await client
    .from('orders')
    .select('code, customer_name, total, created_at')
    .eq('status', 'novo')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  return NextResponse.json(
    {
      count: count ?? 0,
      latest: data
        ? {
            code: (data as { code: string }).code,
            customer_name: (data as { customer_name: string }).customer_name,
            total: Number((data as { total: number }).total),
          }
        : null,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
