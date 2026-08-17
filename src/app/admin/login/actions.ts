'use server';

import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { landingPathForRole } from '@/lib/auth';
import { endSession, startSession } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabase';
import type { StaffRole, StaffStatus } from '@/lib/types';

export type AuthState = { error: string | null };

/** Caminho seguro para redirecionar depois do login. */
function safeNext(raw: FormDataEntryValue | null, role: StaffRole): string {
  const next = typeof raw === 'string' ? raw : '';
  // Só aceita caminhos internos do painel — nunca URL absoluta.
  if (next.startsWith('/admin') && !next.startsWith('//')) return next;
  return landingPathForRole(role);
}

/* ------------------------------------------------------------------------- */
/* Login do dono — senha mestre                                               */
/* ------------------------------------------------------------------------- */

export async function loginOwner(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const master = process.env.OWNER_MASTER_PASSWORD;
  if (!master) {
    return {
      error:
        'Senha mestre não configurada. Defina OWNER_MASTER_PASSWORD em .env.local e reinicie o servidor.',
    };
  }

  const password = String(formData.get('password') ?? '');
  if (!password) return { error: 'Informe a senha mestre.' };

  // Comparação de tempo constante evita vazar o tamanho da senha correta.
  const provided = new TextEncoder().encode(password);
  const expected = new TextEncoder().encode(master);
  let mismatch = provided.length === expected.length ? 0 : 1;
  for (let i = 0; i < Math.max(provided.length, expected.length); i += 1) {
    mismatch |= (provided[i] ?? 0) ^ (expected[i] ?? 0);
  }
  if (mismatch !== 0) return { error: 'Senha mestre incorreta.' };

  await startSession({ sub: 'owner', name: 'Dono', username: 'dono', role: 'owner' });
  redirect(safeNext(formData.get('proximo'), 'owner'));
}

/* ------------------------------------------------------------------------- */
/* Login de funcionário — usuário e senha próprios                            */
/* ------------------------------------------------------------------------- */

export async function loginStaff(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const username = String(formData.get('username') ?? '')
    .trim()
    .toLowerCase();
  const password = String(formData.get('password') ?? '');

  if (!username || !password) return { error: 'Informe usuário e senha.' };

  const client = supabaseAdmin();
  if (!client) {
    return {
      error:
        'Banco de dados não configurado. O acesso de funcionários exige Supabase; use a senha mestre do dono.',
    };
  }

  const { data } = await client
    .from('staff')
    .select('id, username, name, password_hash, role, status')
    .eq('username', username)
    .maybeSingle();

  const staff = data as {
    id: string;
    username: string;
    name: string;
    password_hash: string;
    role: StaffRole;
    status: StaffStatus;
  } | null;

  // Mensagem genérica: não revela se o usuário existe.
  const invalid = { error: 'Usuário ou senha incorretos.' };
  if (!staff) {
    // Gasta o mesmo tempo de um bcrypt real para não dar pista por latência.
    await bcrypt.compare(password, '$2b$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidin');
    return invalid;
  }

  const matches = await bcrypt.compare(password, staff.password_hash);
  if (!matches) return invalid;

  if (staff.status === 'pending') {
    return { error: 'Sua conta ainda não foi aprovada pelo dono da loja.' };
  }
  if (staff.status === 'disabled') {
    return { error: 'Esta conta está desativada. Fale com o dono da loja.' };
  }

  await client
    .from('staff')
    .update({ last_login_at: new Date().toISOString() })
    .eq('id', staff.id);

  await startSession({
    sub: staff.id,
    name: staff.name,
    username: staff.username,
    role: staff.role,
  });

  redirect(safeNext(formData.get('proximo'), staff.role));
}

/* ------------------------------------------------------------------------- */
/* Solicitação de conta — precisa de aprovação do dono                        */
/* ------------------------------------------------------------------------- */

export type SignupState = { error: string | null; success: string | null };

export async function requestStaffAccount(
  _prev: SignupState,
  formData: FormData,
): Promise<SignupState> {
  const name = String(formData.get('name') ?? '').trim();
  const username = String(formData.get('username') ?? '')
    .trim()
    .toLowerCase();
  const password = String(formData.get('password') ?? '');
  const confirm = String(formData.get('password_confirm') ?? '');

  if (name.length < 2) return { error: 'Informe seu nome completo.', success: null };
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
    return {
      error: 'Usuário deve ter de 3 a 32 caracteres: letras minúsculas, números, ponto, hífen ou sublinhado.',
      success: null,
    };
  }
  if (password.length < 8) {
    return { error: 'A senha deve ter pelo menos 8 caracteres.', success: null };
  }
  if (password !== confirm) return { error: 'As senhas não coincidem.', success: null };

  const client = supabaseAdmin();
  if (!client) {
    return { error: 'Banco de dados não configurado. Fale com o dono da loja.', success: null };
  }

  const { data: existing } = await client
    .from('staff')
    .select('id')
    .eq('username', username)
    .maybeSingle();

  if (existing) return { error: 'Este usuário já está em uso.', success: null };

  const passwordHash = await bcrypt.hash(password, 12);

  // Toda conta nova entra pendente, sempre no nível mais restrito.
  // O dono define o nível de acesso ao aprovar, em /admin/equipe.
  const { error } = await client.from('staff').insert({
    name: name.slice(0, 90),
    username,
    password_hash: passwordHash,
    role: 'stock',
    status: 'pending',
  });

  if (error) {
    return { error: 'Não foi possível criar a solicitação. Tente novamente.', success: null };
  }

  return {
    error: null,
    success:
      'Solicitação enviada. O dono da loja precisa aprovar sua conta e definir seu nível de acesso antes do primeiro login.',
  };
}

/* ------------------------------------------------------------------------- */
/* Sair                                                                      */
/* ------------------------------------------------------------------------- */

export async function logout(): Promise<void> {
  await endSession();
  redirect('/admin/login');
}
