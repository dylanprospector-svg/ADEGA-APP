import { ArrowLeft, ExternalLink, MapPin, Phone, Store } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CourierSelect } from '@/components/admin/CourierSelect';
import { OrderStatusActions } from '@/components/admin/OrderStatusActions';
import { OrderStatusBadge } from '@/components/admin/OrderStatusBadge';
import { PrintButton } from '@/components/admin/PrintButton';
import { Badge, Card, PageHeading, buttonClass } from '@/components/ui';
import { listCouriers } from '@/lib/admin-data';
import { PAYMENT_LABELS, STATUS_LABELS } from '@/lib/brand';
import { formatDateTime, formatPhone, money } from '@/lib/format';
import { getOrderById } from '@/lib/orders';
import { requireFullAccess } from '@/lib/session';
import { getSettings } from '@/lib/settings';
import { buildOrderMessage, whatsappLink } from '@/lib/whatsapp';

export const dynamic = 'force-dynamic';

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireFullAccess();

  const { id } = await params;
  const [order, couriers, settings] = await Promise.all([
    getOrderById(id),
    listCouriers(),
    getSettings(),
  ]);

  if (!order) notFound();

  const customerWhatsapp = order.customer_phone.replace(/\D/g, '');
  const resend = whatsappLink(order.customer_phone, buildOrderMessage(order, settings));

  return (
    <>
      <Link
        href="/admin/pedidos"
        className="no-print mb-4 inline-flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-accent"
      >
        <ArrowLeft size={13} strokeWidth={1.75} />
        Voltar para a fila
      </Link>

      <PageHeading
        title={`Pedido ${order.code}`}
        description={`${order.channel === 'pdv' ? 'Lançado no balcão' : 'Recebido pelo site'} em ${formatDateTime(order.created_at)}`}
        actions={
          <>
            <PrintButton />
            <div className="no-print">
              <OrderStatusActions
                orderId={order.id}
                status={order.status}
                fulfillment={order.fulfillment}
              />
            </div>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-start">
        {/* --- Comprovante (é o que sai na impressão) --------------------- */}
        <Card className="print-sheet p-6 sm:p-8">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-hairline pb-5">
            <div>
              <p className="font-display text-xl">{settings.store_name}</p>
              {settings.address_line ? (
                <p className="mt-1 text-xs text-muted">{settings.address_line}</p>
              ) : null}
              {settings.whatsapp_number ? (
                <p className="text-xs text-muted">
                  WhatsApp {formatPhone(settings.whatsapp_number.slice(-11))}
                </p>
              ) : null}
            </div>

            <div className="text-right">
              <p className="font-mono text-lg tracking-widest text-accent">{order.code}</p>
              <p className="mt-1 text-xs text-muted">{formatDateTime(order.created_at)}</p>
            </div>
          </header>

          <section className="border-b border-hairline py-5">
            <p className="eyebrow mb-2">Cliente</p>
            <p className="text-sm text-ink/90">{order.customer_name}</p>
            <p className="text-sm text-muted">{formatPhone(order.customer_phone)}</p>

            <p className="eyebrow mt-5 mb-2">
              {order.fulfillment === 'pickup' ? 'Retirada' : 'Entrega'}
            </p>
            {order.fulfillment === 'pickup' ? (
              <p className="text-sm text-muted">Retirada no balcão da loja.</p>
            ) : (
              <p className="text-sm leading-relaxed text-muted">
                {[order.address_street, order.address_number].filter(Boolean).join(', ')}
                {order.address_complement ? ` — ${order.address_complement}` : ''}
                {order.neighborhood_name ? (
                  <span className="block">Bairro: {order.neighborhood_name}</span>
                ) : null}
                {order.address_reference ? (
                  <span className="block">Referência: {order.address_reference}</span>
                ) : null}
              </p>
            )}
          </section>

          <section className="py-5">
            <p className="eyebrow mb-3">Itens</p>
            <ul className="divide-y divide-white/6">
              {order.items.map((item) => (
                <li key={item.id} className="flex justify-between gap-4 py-2.5 first:pt-0">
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
                      <p className="mt-1 text-xs text-accent/80 italic">Obs.: {item.notes}</p>
                    ) : null}
                  </div>
                  <p className="shrink-0 text-sm tabular-nums">{money(item.line_total)}</p>
                </li>
              ))}
            </ul>
          </section>

          <dl className="space-y-2 border-t border-hairline pt-5 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Subtotal</dt>
              <dd className="tabular-nums">{money(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Taxa de entrega</dt>
              <dd className="tabular-nums">
                {order.delivery_fee > 0 ? money(order.delivery_fee) : '—'}
              </dd>
            </div>
            {order.discount > 0 ? (
              <div className="flex justify-between text-accent">
                <dt>Desconto {order.coupon_code ? `(${order.coupon_code})` : ''}</dt>
                <dd className="tabular-nums">−{money(order.discount)}</dd>
              </div>
            ) : null}
            <div className="flex items-baseline justify-between border-t border-hairline pt-3">
              <dt className="text-sm tracking-wide uppercase">Total</dt>
              <dd className="font-display text-2xl leading-none text-accent tabular-nums">
                {money(order.total)}
              </dd>
            </div>
            <div className="flex justify-between pt-1">
              <dt className="text-muted">Pagamento</dt>
              <dd>
                {PAYMENT_LABELS[order.payment_method] ?? order.payment_method}
                {order.change_for ? ` · troco para ${money(order.change_for)}` : ''}
              </dd>
            </div>
          </dl>

          {order.notes ? (
            <p className="mt-5 border-t border-hairline pt-4 text-sm leading-relaxed text-muted">
              <span className="text-ink/80">Observações:</span> {order.notes}
            </p>
          ) : null}

          <p className="mt-6 border-t border-hairline pt-4 text-xs leading-relaxed text-muted-soft">
            {settings.responsible_notice} Entrega somente a maiores de 18 anos, mediante
            apresentação de documento de identificação com foto.
          </p>
        </Card>

        {/* --- Painel lateral (não sai na impressão) ---------------------- */}
        <div className="no-print space-y-4">
          <Card className="p-5">
            <p className="eyebrow mb-3">Situação</p>
            <OrderStatusBadge status={order.status} />

            <ol className="mt-5 space-y-3">
              {order.status_history.map((entry, index) => (
                <li key={`${entry.status}-${index}`} className="flex gap-3 text-sm">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent/60" />
                  <span>
                    <span className="block text-ink/85">
                      {STATUS_LABELS[entry.status] ?? entry.status}
                    </span>
                    <span className="block text-xs text-muted-soft">
                      {formatDateTime(entry.at)}
                      {entry.by ? ` · ${entry.by}` : ''}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </Card>

          {order.fulfillment === 'delivery' ? (
            <Card className="p-5">
              <p className="eyebrow mb-3">Entregador</p>
              <CourierSelect
                orderId={order.id}
                couriers={couriers.filter((courier) => courier.is_active)}
                current={order.courier_id}
              />
            </Card>
          ) : null}

          <Card className="p-5">
            <p className="eyebrow mb-3">Contato</p>
            <div className="flex flex-col gap-2">
              {customerWhatsapp.length >= 10 ? (
                <>
                  <a
                    href={`https://wa.me/${customerWhatsapp.length > 11 ? customerWhatsapp : `55${customerWhatsapp}`}`}
                    target="_blank"
                    rel="noreferrer"
                    className={buttonClass('outline', 'sm')}
                  >
                    <Phone size={13} strokeWidth={1.75} />
                    Falar com o cliente
                  </a>
                  <a
                    href={resend}
                    target="_blank"
                    rel="noreferrer"
                    className={buttonClass('ghost', 'sm')}
                  >
                    <ExternalLink size={13} strokeWidth={1.75} />
                    Reenviar resumo do pedido
                  </a>
                </>
              ) : (
                <p className="text-xs text-muted-soft">
                  Venda de balcão sem telefone informado.
                </p>
              )}

              <Link
                href={`/pedido/${order.code}`}
                target="_blank"
                className={buttonClass('ghost', 'sm')}
              >
                <ExternalLink size={13} strokeWidth={1.75} />
                Abrir acompanhamento do cliente
              </Link>
            </div>
          </Card>

          <Card className="p-5">
            <p className="eyebrow mb-3">Origem</p>
            <div className="flex flex-wrap gap-2">
              <Badge tone="neutral">
                {order.channel === 'pdv' ? (
                  <>
                    <Store size={11} strokeWidth={2} />
                    Balcão / telefone
                  </>
                ) : (
                  <>
                    <MapPin size={11} strokeWidth={2} />
                    Site
                  </>
                )}
              </Badge>
              <Badge tone="neutral">
                {order.fulfillment === 'pickup' ? 'Retirada' : 'Entrega'}
              </Badge>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
