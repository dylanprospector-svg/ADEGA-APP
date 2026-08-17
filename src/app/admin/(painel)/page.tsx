import {
  Boxes,
  ClipboardList,
  CircleDollarSign,
  Clock,
  Receipt,
  Star,
  TrendingUp,
} from 'lucide-react';
import Link from 'next/link';
import { NewOrderAlert } from '@/components/admin/NewOrderAlert';
import { OrderStatusBadge } from '@/components/admin/OrderStatusBadge';
import { RevenueChart } from '@/components/admin/RevenueChart';
import { StatTile } from '@/components/admin/StatTile';
import { StoreToggle } from '@/components/admin/StoreToggle';
import { DataTable, Td } from '@/components/admin/DataTable';
import { Badge, Card, EmptyState, PageHeading, buttonClass } from '@/components/ui';
import { getDashboardSummary, recentOrders } from '@/lib/admin-data';
import { money, relativeFromNow } from '@/lib/format';
import { storeStatus } from '@/lib/hours';
import { requireFullAccess } from '@/lib/session';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  await requireFullAccess();

  const [summary, orders, settings] = await Promise.all([
    getDashboardSummary(),
    recentOrders(8),
    getSettings(),
  ]);

  const status = storeStatus(settings);

  return (
    <>
      <PageHeading
        title="Visão geral"
        description="Resumo de vendas, fila de pedidos e alertas de estoque."
        actions={
          <>
            <NewOrderAlert initialCount={summary.pendingOrders} />
            <StoreToggle isOpen={status.isOpen} />
            <Link href="/admin/pdv" className={buttonClass('primary', 'md')}>
              <Receipt size={15} strokeWidth={1.75} />
              Novo pedido
            </Link>
          </>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Badge tone={status.isOpen ? 'positive' : 'danger'}>
          <Clock size={11} strokeWidth={2} />
          {status.isOpen ? 'Loja aberta' : 'Loja fechada'}
        </Badge>
        <span className="text-xs text-muted-soft">
          {status.label} · horário {settings.hours_mode === 'manual' ? 'manual' : 'automático'}
        </span>
      </div>

      {/* --- Números do dia ------------------------------------------------ */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Faturamento hoje"
          value={money(summary.todayRevenue)}
          support={`${summary.todayOrders} ${summary.todayOrders === 1 ? 'pedido' : 'pedidos'} hoje`}
          icon={CircleDollarSign}
          tone="accent"
        />
        <StatTile
          label="Últimos 7 dias"
          value={money(summary.weekRevenue)}
          support={`${summary.weekOrders} pedidos no período`}
          icon={TrendingUp}
        />
        <StatTile
          label="Ticket médio"
          value={money(summary.averageTicket)}
          support="Média dos últimos 7 dias"
          icon={Receipt}
        />
        <StatTile
          label="Pedidos novos"
          value={String(summary.pendingOrders)}
          support={summary.pendingOrders > 0 ? 'Aguardando aceite' : 'Fila em dia'}
          icon={ClipboardList}
          href="/admin/pedidos"
          tone={summary.pendingOrders > 0 ? 'accent' : 'default'}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        {/* --- Gráfico ---------------------------------------------------- */}
        <Card className="p-6">
          <h2 className="font-display text-xl">Vendas da semana</h2>
          <p className="mt-1 mb-6 text-sm text-muted">
            Passe o cursor em uma barra para ver o valor e o número de pedidos do dia.
          </p>
          <RevenueChart data={summary.dailyRevenue} />
        </Card>

        {/* --- Alertas ---------------------------------------------------- */}
        <div className="space-y-4">
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-display text-lg">Estoque baixo</h2>
              <Link
                href="/admin/estoque"
                className="text-xs text-muted transition-colors hover:text-accent"
              >
                Repor
              </Link>
            </div>

            {summary.lowStock.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-muted">
                <Boxes size={15} strokeWidth={1.5} className="text-accent/60" />
                Nenhum item no limite mínimo.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {summary.lowStock.map((product) => (
                  <li key={product.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate text-ink/85">{product.name}</span>
                    <Badge tone={product.stock === 0 ? 'danger' : 'warning'}>
                      {product.stock === 0 ? 'Esgotado' : `${product.stock} un.`}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-lg">Pendências</h2>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-center justify-between gap-3">
                <Link
                  href="/admin/avaliacoes"
                  className="flex items-center gap-2 text-muted transition-colors hover:text-accent"
                >
                  <Star size={14} strokeWidth={1.5} className="text-accent/60" />
                  Avaliações a conferir
                </Link>
                <span className="tabular-nums">{summary.pendingReviews}</span>
              </li>
              <li className="flex items-center justify-between gap-3">
                <Link
                  href="/admin/encomendas"
                  className="flex items-center gap-2 text-muted transition-colors hover:text-accent"
                >
                  <ClipboardList size={14} strokeWidth={1.5} className="text-accent/60" />
                  Encomendas sem contato
                </Link>
                <span className="tabular-nums">{summary.newSpecialOrders}</span>
              </li>
            </ul>
          </Card>
        </div>
      </div>

      {/* --- Pedidos recentes --------------------------------------------- */}
      <section className="mt-8">
        <div className="mb-4 flex items-end justify-between gap-4">
          <h2 className="font-display text-xl">Pedidos recentes</h2>
          <Link
            href="/admin/pedidos"
            className="text-xs text-muted transition-colors hover:text-accent"
          >
            Ver todos
          </Link>
        </div>

        {orders.length === 0 ? (
          <EmptyState
            icon={<ClipboardList size={28} strokeWidth={1.25} />}
            title="Nenhum pedido registrado"
            description="Os pedidos do site e os lançados no PDV aparecem aqui."
          />
        ) : (
          <DataTable
            headers={[
              'Código',
              'Cliente',
              'Tipo',
              'Situação',
              { label: 'Total', align: 'right' },
              { label: 'Recebido', align: 'right' },
            ]}
          >
            {orders.map((order) => (
              <tr key={order.id} className="transition-colors hover:bg-ink/4">
                <Td>
                  <Link
                    href={`/admin/pedidos/${order.id}`}
                    className="font-mono tracking-widest text-accent"
                  >
                    {order.code}
                  </Link>
                </Td>
                <Td>
                  <span className="block truncate text-ink/85">{order.customer_name}</span>
                  <span className="block text-xs text-muted-soft">
                    {order.channel === 'pdv' ? 'Balcão / telefone' : 'Site'}
                  </span>
                </Td>
                <Td>
                  <span className="text-xs text-muted">
                    {order.fulfillment === 'pickup' ? 'Retirada' : 'Entrega'}
                    {order.neighborhood_name ? ` · ${order.neighborhood_name}` : ''}
                  </span>
                </Td>
                <Td>
                  <OrderStatusBadge status={order.status} />
                </Td>
                <Td align="right" className="tabular-nums">
                  {money(order.total)}
                </Td>
                <Td align="right" className="text-xs whitespace-nowrap text-muted-soft">
                  {relativeFromNow(order.created_at)}
                </Td>
              </tr>
            ))}
          </DataTable>
        )}
      </section>
    </>
  );
}
