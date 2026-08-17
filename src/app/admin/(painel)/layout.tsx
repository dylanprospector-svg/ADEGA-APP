import type { Metadata } from 'next';
import { AdminShell } from '@/components/admin/AdminShell';
import { Notice } from '@/components/ui';
import { AlertTriangle } from 'lucide-react';
import { countPendingOrders, isPanelReady } from '@/lib/admin-data';
import { hasFullAccess } from '@/lib/auth';
import { requireSession } from '@/lib/session';
import { getSettings } from '@/lib/settings';

export const metadata: Metadata = {
  title: 'Painel',
  robots: { index: false, follow: false },
};

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  const [settings, pendingOrders] = await Promise.all([
    getSettings(),
    hasFullAccess(session.role) ? countPendingOrders() : Promise.resolve(0),
  ]);

  return (
    <AdminShell
      storeName={settings.store_name}
      tagline={settings.store_tagline}
      logoUrl={settings.logo_url}
      userName={session.name}
      role={session.role}
      pendingOrders={pendingOrders}
    >
      {!isPanelReady() ? (
        <Notice
          tone="warning"
          icon={<AlertTriangle size={17} strokeWidth={1.5} />}
          className="mb-6"
        >
          <strong className="font-medium">Banco de dados não configurado.</strong> Defina
          NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em <code>.env.local</code> e rode{' '}
          <code>supabase/schema.sql</code> no SQL Editor do Supabase. Até então o painel abre, mas
          não há dados para ler nem gravar.
        </Notice>
      ) : null}

      {children}
    </AdminShell>
  );
}
