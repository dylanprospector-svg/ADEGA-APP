import { SignJWT, jwtVerify } from 'jose';
import type { StaffRole } from './types';

export const SESSION_COOKIE = 'adega_session';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 horas

export type Session = {
  /** id do funcionário, ou 'owner' para o login por senha mestre. */
  sub: string;
  name: string;
  role: StaffRole;
  username: string;
};

function secretKey(): Uint8Array {
  const secret = process.env.AUTH_SESSION_SECRET;
  if (!secret || secret.length < 24) {
    throw new Error(
      'AUTH_SESSION_SECRET ausente ou muito curto. Gere um valor longo e aleatório em .env.local.',
    );
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(session: Session): Promise<string> {
  return new SignJWT({ ...session })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(secretKey());
}

/** Verifica o token. Funciona tanto no Node quanto no runtime do middleware. */
export async function verifySessionToken(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    const role = payload.role;
    if (role !== 'owner' && role !== 'manager' && role !== 'stock') return null;
    return {
      sub: String(payload.sub ?? ''),
      name: String(payload.name ?? ''),
      username: String(payload.username ?? ''),
      role,
    };
  } catch {
    return null;
  }
}

export const SESSION_MAX_AGE = SESSION_TTL_SECONDS;

/** Acesso completo ao painel (pedidos, produtos, cupons, configurações). */
export function hasFullAccess(role: StaffRole): boolean {
  return role === 'owner' || role === 'manager';
}

/** Somente o dono gerencia contas da equipe. */
export function canManageStaff(role: StaffRole): boolean {
  return role === 'owner';
}

/**
 * Rotas do painel liberadas para o nível restrito (repositor).
 * Qualquer outra rota de /admin exige acesso completo.
 */
export const STOCK_ROLE_ALLOWED_PATHS = ['/admin/estoque'] as const;

export function isPathAllowedForRole(pathname: string, role: StaffRole): boolean {
  if (hasFullAccess(role)) return true;
  return STOCK_ROLE_ALLOWED_PATHS.some(
    (allowed) => pathname === allowed || pathname.startsWith(`${allowed}/`),
  );
}

/** Página inicial do painel conforme o nível de acesso. */
export function landingPathForRole(role: StaffRole): string {
  return hasFullAccess(role) ? '/admin' : '/admin/estoque';
}
