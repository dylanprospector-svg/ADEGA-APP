import { Check, CircleSlash, Clock, MapPin, Package, Store, Truck } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Badge, Card, Notice, buttonClass, cn } from '@/components/ui';
import { PAYMENT_LABELS, STATUS_FLOW, STATUS_LABELS } from '@/lib/brand';
import { formatDateTime, money } from '@/lib/format';
import { getOrderByCode, maskPhone } from '@/lib/orders';
import { getSettings } from '@/lib/settings';
import type { OrderStatus } from '@/lib/types';

export const metadata: Metadata = {
  title: 'Acompanhar pedido',
  robots: { index: false, follow: false },
};

// Status muda com frequência; a página não deve ficar em cache.
export const dynamic = 'force-dynamic';

const STEP_ICONS = {
  novo: Clock,
  aceito: Check,
  preparando: Package,
  pronto: Store,
  em_rota: Truck,
  entregue: Check,
} as const;

export default async function OrderTrackingPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const [order, settings] = await Promise.all([getOrderByCode(code), getSettings()]);

  if (!order) notFound();

  const cancelled = order.status === 'cancelado';
  const currentIndex = STATUS_FLOW.indexOf(order.status as (typeof STATUS_FLOW)[number]);

  // Na retirada, o passo de rota se chama outra coisa.
  const stepLabel = (status: OrderStatus): string =>
    status === 'em_rota' && order.fulfillment === 'pickup'
      ? 'Disponível para retirada'
      : (STATUS_LABELS[status] ?? status);

  const historyByStatus = new Map(
    order.status_history.map((entry) => [entry.status, entry.at] as const),
  );

  return (
    <div className="mx-auto max-w-3xl px-4 pt-10 pb-24 sm:px-6 sm:pt-14">
      <header className="text-center">
        <p className="eyebrow-pill">Acompanhamento</p>
        <h1 className="mt-4 font-display text-4xl leading-tight sm:text-5xl">
          Pedido {order.code}
        </h1>
        <div className="rule-accent mx-auto mt-6 w-24" />
        <p className="mt-5 text-sm text-muted">
          Registrado em {formatDateTime(order.created_at)} · {order.customer_name} ·{' '}
          {maskPhone(order.customer_phone)}
        </p>
      </header>

      {cancelled ? (
        <Notice tone="danger" icon={<CircleSlash size={17} strokeWidth={1.5} />} className="mt-8">
          Este pedido foi cancelado. Se você não solicitou o cancelamento, entre em contato com a
          loja pelo WhatsApp.
        </Notice>
      ) : (
        <Card className="mt-10 p-6 sm:p-8">
          <ol className="space-y-0">
            {STATUS_FLOW.map((status, index) => {
              const done = index <= currentIndex;
              const active = index === currentIndex;
              const Icon = STEP_ICONS[status];
              const at = historyByStatus.get(status);
              const isLast = index === STATUS_FLOW.length - 1;

              return (
                <li key={status} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span
                      className={cn(
                        'flex size-9 shrink-0 items-center justify-center rounded-full border transition-colors',
                        done
                          ? 'border-accent bg-accent/15 text-accent'
                          : 'border-hairline text-ink/25',
                        active && 'animate-pulse-ring',
                      )}
                    >
                      <Icon size={16} strokeWidth={1.5} />
                    </span>
                    {!isLast ? (
                      <span
                        className={cn(
                          'w-px flex-1 transition-colors',
                          index < currentIndex ? 'bg-accent/45' : 'bg-ink/12',
                        )}
                        style={{ minHeight: '2.25rem' }}
                      />
                    ) : null}
                  </div>

                  <div className={cn('pb-7', isLast && 'pb-0')}>
                    <p
                      className={cn(
                        'text-sm leading-none font-medium',
                        done ? 'text-ink' : 'text-ink/40',
                      )}
                    >
                      {stepLabel(status)}
                    </p>
                    {at ? (
                      <p className="mt-1.5 text-xs text-muted-soft">{formatDateTime(at)}</p>
                    ) : (
                      <p className="mt-1.5 text-xs text-muted-soft">
                        {done ? '' : 'Aguardando'}
                      </p>
                    )}
                    {active ? (
                      <Badge tone="accent" className="mt-2.5">
                        Etapa atual
                      </Badge>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        </Card>
      )}

      {/* --- Itens ---------------------------------------------------------- */}
      <Card className="mt-6 p-6 sm:p-8">
        <h2 className="font-display text-xl">Itens do pedido</h2>

        <ul className="mt-5 divide-y divide-ink/8">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-4 py-3.5 first:pt-0">
              <div className="min-w-0">
                <p className="text-sm text-ink/90">
                  {item.quantity}× {item.name_snapshot}
                </p>
                {item.options.length > 0 ? (
                  <ul className="mt-1 space-y-0.5">
                    {item.options.map((option, index) => (
                      <li key={`${option.item}-${index}`} className="text-xs text-muted">
                        {option.option}: {option.item}
                        {option.price_delta > 0 ? ` (+${money(option.price_delta)})` : ''}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {item.notes ? (
                  <p className="mt-1 text-xs text-accent/75 italic">{item.notes}</p>
                ) : null}
              </div>
              <p className="shrink-0 text-sm text-ink/90 tabular-nums">
                {money(item.line_total)}
              </p>
            </li>
          ))}
        </ul>

        <dl className="mt-5 space-y-2 border-t border-hairline pt-5 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd className="tabular-nums">{money(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">
              {order.fulfillment === 'pickup' ? 'Retirada' : 'Taxa de entrega'}
            </dt>
            <dd className="tabular-nums">
              {order.delivery_fee > 0 ? money(order.delivery_fee) : 'Sem custo'}
            </dd>
          </div>
          {order.discount > 0 ? (
            <div className="flex justify-between text-accent">
              <dt>Desconto {order.coupon_code ? `(${order.coupon_code})` : ''}</dt>
              <dd className="tabular-nums">−{money(order.discount)}</dd>
            </div>
          ) : null}
          <div className="flex items-baseline justify-between border-t border-hairline pt-3">
            <dt className="text-sm tracking-wide text-ink/80 uppercase">Total</dt>
            <dd className="font-display text-2xl leading-none text-accent tabular-nums">
              {money(order.total)}
            </dd>
          </div>
        </dl>
      </Card>

      {/* --- Entrega e pagamento -------------------------------------------- */}
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <Card className="p-6">
          <h3 className="eyebrow mb-3">
            {order.fulfillment === 'pickup' ? 'Retirada' : 'Entrega'}
          </h3>
          {order.fulfillment === 'pickup' ? (
            <p className="flex items-start gap-2.5 text-sm leading-relaxed text-muted">
              <Store size={15} strokeWidth={1.5} className="mt-0.5 shrink-0 text-accent/70" />
              {settings.address_line ?? 'Retirada no balcão da loja.'}
            </p>
          ) : (
            <p className="flex items-start gap-2.5 text-sm leading-relaxed text-muted">
              <MapPin size={15} strokeWidth={1.5} className="mt-0.5 shrink-0 text-accent/70" />
              <span>
                {[order.address_street, order.address_number].filter(Boolean).join(', ')}
                {order.address_complement ? ` — ${order.address_complement}` : ''}
                {order.neighborhood_name ? (
                  <span className="block">{order.neighborhood_name}</span>
                ) : null}
                {order.address_reference ? (
                  <span className="mt-1 block text-xs text-muted-soft">
                    Referência: {order.address_reference}
                  </span>
                ) : null}
              </span>
            </p>
          )}
        </Card>

        <Card className="p-6">
          <h3 className="eyebrow mb-3">Pagamento</h3>
          <p className="text-sm text-muted">
            {PAYMENT_LABELS[order.payment_method] ?? order.payment_method}
            {order.change_for ? ` · troco para ${money(order.change_for)}` : ''}
          </p>
          {order.payment_method === 'pix' && settings.pix_key ? (
            <p className="mt-2 text-xs leading-relaxed text-muted-soft">
              Chave Pix: <span className="text-accent">{settings.pix_key}</span>
              {settings.pix_holder ? ` · ${settings.pix_holder}` : ''}
            </p>
          ) : null}
          {order.notes ? (
            <p className="mt-3 border-t border-hairline pt-3 text-xs leading-relaxed text-muted">
              Observações: {order.notes}
            </p>
          ) : null}
        </Card>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/cardapio" className={buttonClass('outline', 'md')}>
          Fazer novo pedido
        </Link>
        {settings.whatsapp_number ? (
          <a
            href={`https://wa.me/${settings.whatsapp_number.replace(/\D/g, '')}?text=${encodeURIComponent(
              `Olá, gostaria de falar sobre o pedido ${order.code}.`,
            )}`}
            target="_blank"
            rel="noreferrer"
            className={buttonClass('ghost', 'md')}
          >
            Falar com a loja
          </a>
        ) : null}
      </div>

      <p className="mt-8 text-center text-xs leading-relaxed text-muted-soft">
        {settings.responsible_notice} A entrega exige apresentação de documento de identificação
        com foto comprovando maioridade.
      </p>
    </div>
  );
}
