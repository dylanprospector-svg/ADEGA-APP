import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  hasFullAccess,
  landingPathForRole,
  signSession,
  verifySessionToken,
  type Session,
} from './auth';

/** Sessão do painel, ou null. Nunca lança. */
export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

/** Exige qualquer sessão válida; redireciona para o login se não houver. */
export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect('/admin/login');
  return session;
}

/**
 * Exige acesso completo (dono ou gerente). O repositor é devolvido para a
 * única área que ele pode ver.
 */
export async function requireFullAccess(): Promise<Session> {
  const session = await requireSession();
  if (!hasFullAccess(session.role)) redirect(landingPathForRole(session.role));
  return session;
}

/** Exige o dono — usado na gestão de contas da equipe. */
export async function requireOwner(): Promise<Session> {
  const session = await requireSession();
  if (session.role !== 'owner') redirect(landingPathForRole(session.role));
  return session;
}

export async function startSession(session: Session): Promise<void> {
  const token = await signSession(session);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE,
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
