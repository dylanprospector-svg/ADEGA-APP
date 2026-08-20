import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Logo } from '@/components/Logo';
import { Card } from '@/components/ui';
import { landingPathForRole } from '@/lib/auth';
import { getSession } from '@/lib/session';
import { getSettings } from '@/lib/settings';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = {
  title: 'Acesso da equipe',
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ proximo?: string }>;
}) {
  const [session, settings, params] = await Promise.all([
    getSession(),
    getSettings(),
    searchParams,
  ]);

  // Já autenticado: vai direto para a área correspondente ao nível de acesso.
  if (session) redirect(landingPathForRole(session.role));

  return (
    <div className="relative flex min-h-dvh items-center justify-center px-4 py-12">
      <div
        aria-hidden="true"
        className="animate-blob pointer-events-none absolute top-1/3 left-1/2 size-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/8 blur-[120px]"
      />

      <div className="relative w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Logo
            storeName={settings.store_name}
            tagline={settings.store_tagline}
            logoUrl={settings.logo_url}
            size="lg"
          />
        </div>

        <Card className="border-accent/22 p-7 sm:p-8">
          <h1 className="font-display text-2xl leading-tight">Painel administrativo</h1>
          <p className="mt-1.5 text-sm text-muted">
            Acesso restrito à equipe da loja.
          </p>
          <div className="rule-accent mt-5 mb-6" />

          <LoginForm next={params.proximo ?? null} />
        </Card>

        <Link
          href="/"
          className="mt-6 block text-center text-xs tracking-wide text-muted transition-colors hover:text-accent"
        >
          Voltar ao site
        </Link>
      </div>
    </div>
  );
}
