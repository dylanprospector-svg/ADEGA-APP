import { ClipboardList } from 'lucide-react';
import { EmptyState, Notice, PageHeading } from '@/components/ui';
import { listSpecialOrders } from '@/lib/admin-data';
import { requireFullAccess } from '@/lib/session';
import { getSettings } from '@/lib/settings';
import { SpecialOrderCard } from './SpecialOrderCard';

export const dynamic = 'force-dynamic';

export default async function AdminSpecialOrdersPage() {
  await requireFullAccess();

  const [orders, settings] = await Promise.all([listSpecialOrders(), getSettings()]);

  const open = orders.filter((order) => order.status === 'novo' || order.status === 'em_contato');
  const rest = orders.filter((order) => order.status !== 'novo' && order.status !== 'em_contato');

  return (
    <>
      <PageHeading
        title="Encomendas especiais"
        description="Solicitações de kits para eventos, presentes corporativos e atacado."
      />

      {!settings.special_orders_enabled ? (
        <Notice tone="warning" className="mb-6">
          O formulário de encomendas está desligado no site. As solicitações já recebidas
          continuam listadas abaixo.
        </Notice>
      ) : null}

      {orders.length === 0 ? (
        <EmptyState
          icon={<ClipboardList size={28} strokeWidth={1.25} />}
          title="Nenhuma encomenda recebida"
          description="As solicitações enviadas pela página de encomendas do site aparecem aqui."
        />
      ) : (
        <>
          <section className="mb-10">
            <h2 className="mb-4 font-display text-xl">Em aberto</h2>
            {open.length === 0 ? (
              <p className="text-sm text-muted">
                Nenhuma solicitação aguardando contato. Bom sinal.
              </p>
            ) : (
              <div className="grid gap-4 xl:grid-cols-2">
                {open.map((order) => (
                  <SpecialOrderCard key={order.id} order={order} />
                ))}
              </div>
            )}
          </section>

          {rest.length > 0 ? (
            <section>
              <h2 className="mb-4 font-display text-xl">Histórico</h2>
              <div className="grid gap-4 xl:grid-cols-2">
                {rest.map((order) => (
                  <SpecialOrderCard key={order.id} order={order} />
                ))}
              </div>
            </section>
          ) : null}
        </>
      )}
    </>
  );
}
