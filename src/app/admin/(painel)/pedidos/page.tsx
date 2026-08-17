import { ClipboardList, Receipt } from 'lucide-react';
import Link from 'next/link';
import { DataTable, Td } from '@/components/admin/DataTable';
import { NewOrderAlert } from '@/components/admin/NewOrderAlert';
import { OrderStatusActions } from '@/components/admin/OrderStatusActions';
import { OrderStatusBadge } from '@/components/admin/OrderStatusBadge';
import { Badge, EmptyState, PageHeading, buttonClass, cn } from '@/components/ui';
import { PAYMENT_LABELS, STATUS_LABELS } from '@/lib/brand';
import { formatPhone, money, relativeFromNow } from '@/lib/format';
import { countPendingOrders } from '@/lib/admin-data';
import { listOrders } from '@/lib/orders';
import { requireFullAccess } from '@/lib/session';

export const dynamic = 'force-dynamic';

const FILTERS = [
  { value: 'todos', label: 'Todos' },
  { value: 'novo', label: 'Novos' },
  { value: 'aceito', label: 'Aceitos' },
  { value: 'preparando', label: 'Em separação' },
  { value: 'pronto', label: 'Prontos' },
  { value: 'em_rota', label: 'Em rota' },
  { value: 'entregue', label: 'Concluídos' },
  { value: 'cancelado', label: 'Cancelados' },
] as const;

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireFullAccess();

  const params = await searchParams;
  const active = FILTERS.some((filter) => filter.value === params.status)
    ? (params.status as string)
    : 'todos';

  const [orders, pending] = await Promise.all([
    listOrders({ status: active, limit: 80 }),
    countPendingOrders(),
  ]);

  return (
    <>
      <PageHeading
        title="Pedidos"
        description="Fila operacional do site e do balcão, do aceite até a entrega."
        actions={
          <>
            <NewOrderAlert initialCount={pending} />
            <Link href="/admin/pdv" className={buttonClass('primary', 'md')}>
              <Receipt size={15} strokeWidth={1.75} />
              Lançar pedido
            </Link>
          </>
        }
      />

      <nav className="no-scrollbar mb-6 flex gap-1.5 overflow-x-auto pb-1">
        {FILTERS.map((filter) => (
          <Link
            key={filter.value}
            href={filter.value === 'todos' ? '/admin/pedidos' : `/admin/pedidos?status=${filter.value}`}
            className={cn(
              'shrink-0 rounded-full border px-3.5 py-1.5 text-xs tracking-wide whitespace-nowrap transition-colors',
              active === filter.value
                ? 'border-accent/60 bg-accent/12 text-accent'
                : 'border-hairline text-ink/65 hover:border-accent/35 hover:text-ink',
            )}
          >
            {filter.label}
          </Link>
        ))}
      </nav>

      {orders.length === 0 ? (
        <EmptyState
          icon={<ClipboardList size={28} strokeWidth={1.25} />}
          title={
            active === 'todos'
              ? 'Nenhum pedido registrado'
              : `Nenhum pedido em "${STATUS_LABELS[active] ?? active}"`
          }
          description="Os pedidos feitos no site e os lançados no PDV aparecem nesta fila."
        />
      ) : (
        <DataTable
          headers={[
            'Código',
            'Cliente',
            'Entrega',
            'Pagamento',
            'Situação',
            { label: 'Total', align: 'right' },
            { label: 'Ações', align: 'right' },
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
                <span className="mt-0.5 block text-xs whitespace-nowrap text-muted-soft">
                  {relativeFromNow(order.created_at)}
                </span>
              </Td>

              <Td>
                <span className="block max-w-44 truncate text-ink/85">{order.customer_name}</span>
                <span className="block text-xs text-muted-soft">
                  {formatPhone(order.customer_phone)}
                </span>
              </Td>

              <Td>
                <span className="block text-xs text-ink/75">
                  {order.fulfillment === 'pickup' ? 'Retirada no balcão' : 'Entrega'}
                </span>
                {order.neighborhood_name ? (
                  <span className="block text-xs text-muted-soft">{order.neighborhood_name}</span>
                ) : null}
              </Td>

              <Td>
                <span className="text-xs text-muted">
                  {PAYMENT_LABELS[order.payment_method] ?? order.payment_method}
                </span>
                {order.channel === 'pdv' ? (
                  <Badge tone="neutral" className="mt-1 block w-fit">
                    PDV
                  </Badge>
                ) : null}
              </Td>

              <Td>
                <OrderStatusBadge status={order.status} />
              </Td>

              <Td align="right" className="tabular-nums">
                {money(order.total)}
                {order.discount > 0 ? (
                  <span className="block text-xs text-accent/70">
                    −{money(order.discount)}
                  </span>
                ) : null}
              </Td>

              <Td align="right">
                <div className="flex justify-end">
                  <OrderStatusActions
                    orderId={order.id}
                    status={order.status}
                    fulfillment={order.fulfillment}
                    compact
                  />
                </div>
              </Td>
            </tr>
          ))}
        </DataTable>
      )}
    </>
  );
}
