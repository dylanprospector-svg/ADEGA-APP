import { NextResponse, type NextRequest } from 'next/server';
import {
  SESSION_COOKIE,
  isPathAllowedForRole,
  landingPathForRole,
  verifySessionToken,
} from '@/lib/auth';

/**
 * Portaria do painel (convenção `proxy` do Next 16, antes chamada middleware).
 *
 * Bloqueia /admin sem sessão válida e devolve o funcionário de estoque para a
 * única área dele. As páginas repetem a checagem no servidor (requireSession /
 * requireFullAccess) — isto evita a viagem desnecessária, mas não é a única
 * barreira.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === '/admin/login') {
    return NextResponse.next();
  }

  const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);

  if (!session) {
    const loginUrl = new URL('/admin/login', request.url);
    // Depois de entrar, volta para onde a pessoa queria ir.
    if (pathname !== '/admin') loginUrl.searchParams.set('proximo', `${pathname}${search}`);
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete(SESSION_COOKIE);
    return response;
  }

  if (!isPathAllowedForRole(pathname, session.role)) {
    return NextResponse.redirect(new URL(landingPathForRole(session.role), request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin', '/admin/((?!login$).*)'],
};
