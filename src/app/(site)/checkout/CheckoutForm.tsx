'use client';

import {
  AlertTriangle,
  ArrowRight,
  BadgePercent,
  Banknote,
  Check,
  CreditCard,
  ExternalLink,
  QrCode,
  ShoppingBag,
  Store,
  Truck,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState, useTransition } from 'react';
import { useCart } from '@/components/CartProvider';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Notice,
  Select,
  Textarea,
  buttonClass,
  cn,
} from '@/components/ui';
import { formatPhone, money, parseMoney } from '@/lib/format';
import { deliveryFeeFor, minimumOrderFor, orderTotals } from '@/lib/pricing';
import type { FulfillmentKind, Neighborhood, PaymentMethod, Settings } from '@/lib/types';
import { checkCoupon, submitOrder } from '../actions';

const PAYMENTS: { value: PaymentMethod; label: string; icon: typeof QrCode; hint: string }[] = [
  { value: 'pix', label: 'Pix', icon: QrCode, hint: 'Chave enviada na confirmação' },
  {
    value: 'cartao_entrega',
    label: 'Cartão na entrega',
    icon: CreditCard,
    hint: 'Maquininha com o entregador',
  },
  { value: 'dinheiro', label: 'Dinheiro', icon: Banknote, hint: 'Informe o troco necessário' },
];

type AppliedCoupon = { code: string; discount: number; description: string };

export function CheckoutForm({
  settings,
  neighborhoods,
}: {
  settings: Settings;
  neighborhoods: Neighborhood[];
}) {
  const { items, subtotal, count, ready, clear } = useCart();

  const [fulfillment, setFulfillment] = useState<FulfillmentKind>(
    settings.delivery_enabled ? 'delivery' : 'pickup',
  );
  const [neighborhoodId, setNeighborhoodId] = useState<string>('');
  const [payment, setPayment] = useState<PaymentMethod>('pix');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [reference, setReference] = useState('');
  const [changeFor, setChangeFor] = useState('');
  const [notes, setNotes] = useState('');

  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [checkingCoupon, startCouponCheck] = useTransition();

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{
    code: string;
    whatsappUrl: string;
    saved: boolean;
  } | null>(null);
  const [submitting, startSubmit] = useTransition();

  // Recupera os dados de contato da última compra neste navegador.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('adega:customer:v1');
      if (!saved) return;
      const parsed = JSON.parse(saved) as Partial<{
        name: string;
        phone: string;
        street: string;
        number: string;
        complement: string;
        reference: string;
        neighborhoodId: string;
      }>;
      setName(parsed.name ?? '');
      setPhone(parsed.phone ?? '');
      setStreet(parsed.street ?? '');
      setNumber(parsed.number ?? '');
      setComplement(parsed.complement ?? '');
      setReference(parsed.reference ?? '');
      if (parsed.neighborhoodId) setNeighborhoodId(parsed.neighborhoodId);
    } catch {
      // Sem dados salvos, segue com o formulário vazio.
    }
  }, []);

  const neighborhood = useMemo(
    () => neighborhoods.find((n) => n.id === neighborhoodId) ?? null,
    [neighborhoods, neighborhoodId],
  );

  const deliveryFee = deliveryFeeFor(fulfillment, neighborhood, settings);
  const minimum = minimumOrderFor(fulfillment, neighborhood, settings);
  const totals = orderTotals({ subtotal, deliveryFee, discount: coupon?.discount ?? 0 });
  const belowMinimum = minimum > 0 && subtotal < minimum;

  // O desconto depende do subtotal: se o carrinho mudar, revalida o cupom.
  useEffect(() => {
    if (!coupon) return;
    setCoupon(null);
    setCouponError('O carrinho mudou. Aplique o cupom novamente.');
    // Só reage ao subtotal, e não a cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal]);

  function applyCoupon() {
    const code = couponInput.trim();
    if (!code) return;
    setCouponError(null);

    startCouponCheck(async () => {
      const result = await checkCoupon(code, subtotal);
      if (result.ok) {
        setCoupon({ code: result.code, discount: result.discount, description: result.description });
        setCouponError(null);
      } else {
        setCoupon(null);
        setCouponError(result.error);
      }
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startSubmit(async () => {
      const result = await submitOrder({
        items: items.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
          options: item.options,
          notes: item.notes,
        })),
        customerName: name,
        customerPhone: phone,
        fulfillment,
        neighborhoodId: fulfillment === 'delivery' ? neighborhoodId || null : null,
        addressStreet: fulfillment === 'delivery' ? street.trim() || null : null,
        addressNumber: fulfillment === 'delivery' ? number.trim() || null : null,
        addressComplement: fulfillment === 'delivery' ? complement.trim() || null : null,
        addressReference: fulfillment === 'delivery' ? reference.trim() || null : null,
        paymentMethod: payment,
        changeFor: payment === 'dinheiro' ? parseMoney(changeFor) || null : null,
        couponCode: coupon?.code ?? null,
        notes: notes.trim() || null,
      });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      try {
        window.localStorage.setItem(
          'adega:customer:v1',
          JSON.stringify({ name, phone, street, number, complement, reference, neighborhoodId }),
        );
      } catch {
        // Falha ao memorizar os dados não impede a conclusão do pedido.
      }

      clear();
      setSuccess({ code: result.code, whatsappUrl: result.whatsappUrl, saved: result.saved });
      // Abre o WhatsApp já com a mensagem montada. Se o navegador bloquear a
      // janela, o botão da tela de confirmação faz o mesmo em um clique.
      window.open(result.whatsappUrl, '_blank', 'noopener,noreferrer');
    });
  }

  /* --- Confirmação -------------------------------------------------------- */
  if (success) {
    return (
      <Card className="mx-auto max-w-xl p-8 text-center sm:p-10">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full border border-accent/40 text-accent">
          <Check size={26} strokeWidth={1.5} />
        </div>

        <h1 className="mt-6 font-display text-3xl leading-tight">Pedido registrado</h1>
        <div className="rule-accent mx-auto mt-5 w-20" />

        <p className="mt-6 text-sm leading-relaxed text-muted">
          Envie a mensagem no WhatsApp para a loja confirmar o pedido. Guarde o código abaixo
          para acompanhar o andamento.
        </p>

        <p className="mt-6 font-display text-4xl tracking-[0.18em] text-accent">{success.code}</p>

        <a
          href={success.whatsappUrl}
          target="_blank"
          rel="noreferrer"
          className={buttonClass('primary', 'lg', 'mt-8 w-full')}
        >
          Enviar pedido pelo WhatsApp
          <ExternalLink size={16} strokeWidth={1.75} />
        </a>

        {success.saved ? (
          <Link
            href={`/pedido/${success.code}`}
            className={buttonClass('outline', 'md', 'mt-3 w-full')}
          >
            Acompanhar status do pedido
          </Link>
        ) : (
          <Notice tone="warning" className="mt-4 text-left">
            O banco de dados ainda não está configurado, portanto este pedido não foi salvo para
            acompanhamento. A mensagem do WhatsApp está completa e válida.
          </Notice>
        )}

        <Link
          href="/cardapio"
          className="mt-6 block text-xs tracking-wide text-muted transition-colors hover:text-accent"
        >
          Voltar ao cardápio
        </Link>
      </Card>
    );
  }

  /* --- Carrinho vazio ----------------------------------------------------- */
  if (ready && items.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingBag size={30} strokeWidth={1.25} />}
        title="Nenhum item no carrinho"
        description="Escolha um rótulo no cardápio para montar seu pedido."
        action={
          <Link href="/cardapio" className={buttonClass('primary', 'md', 'mt-1')}>
            Ver cardápio
          </Link>
        }
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-start">
      <div className="space-y-6">
        {/* --- Contato ------------------------------------------------------ */}
        <Card className="p-6">
          <h2 className="font-display text-xl">Seus dados</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Nome completo" required>
              <Input
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                minLength={2}
                maxLength={90}
                autoComplete="name"
                placeholder="Quem vai receber o pedido"
              />
            </Field>

            <Field label="Telefone com DDD" required hint="Usado para confirmar a entrega.">
              <Input
                value={phone}
                onChange={(event) => setPhone(formatPhone(event.target.value))}
                required
                inputMode="tel"
                autoComplete="tel"
                placeholder="(00) 00000-0000"
              />
            </Field>
          </div>
        </Card>

        {/* --- Entrega ou retirada ------------------------------------------ */}
        <Card className="p-6">
          <h2 className="font-display text-xl">Entrega</h2>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {settings.delivery_enabled ? (
              <button
                type="button"
                onClick={() => setFulfillment('delivery')}
                className={cn(
                  'flex items-start gap-3 rounded-card border p-4 text-left transition-colors',
                  fulfillment === 'delivery'
                    ? 'border-accent/60 bg-accent/10'
                    : 'border-hairline hover:border-accent/30',
                )}
              >
                <Truck size={18} strokeWidth={1.5} className="mt-0.5 shrink-0 text-accent" />
                <span>
                  <span className="block text-sm font-medium">Entregar no endereço</span>
                  <span className="mt-0.5 block text-xs text-muted">
                    Taxa conforme o bairro selecionado
                  </span>
                </span>
              </button>
            ) : null}

            {settings.pickup_enabled ? (
              <button
                type="button"
                onClick={() => setFulfillment('pickup')}
                className={cn(
                  'flex items-start gap-3 rounded-card border p-4 text-left transition-colors',
                  fulfillment === 'pickup'
                    ? 'border-accent/60 bg-accent/10'
                    : 'border-hairline hover:border-accent/30',
                )}
              >
                <Store size={18} strokeWidth={1.5} className="mt-0.5 shrink-0 text-accent" />
                <span>
                  <span className="block text-sm font-medium">Retirar no balcão</span>
                  <span className="mt-0.5 block text-xs text-muted">
                    Sem taxa e sem pedido mínimo
                  </span>
                </span>
              </button>
            ) : null}
          </div>

          {fulfillment === 'delivery' ? (
            <div className="mt-5 grid gap-4">
              <Field
                label="Bairro"
                required={neighborhoods.length > 0}
                hint={
                  neighborhood
                    ? `Taxa ${money(neighborhood.delivery_fee)} · previsão ${neighborhood.eta_minutes} min${
                        neighborhood.min_order > 0
                          ? ` · mínimo ${money(neighborhood.min_order)}`
                          : ''
                      }`
                    : neighborhoods.length === 0
                      ? `Nenhum bairro cadastrado. Será aplicada a taxa padrão de ${money(settings.default_delivery_fee)}.`
                      : 'Selecione para calcular a taxa de entrega.'
                }
              >
                <Select
                  value={neighborhoodId}
                  onChange={(event) => setNeighborhoodId(event.target.value)}
                  required={neighborhoods.length > 0}
                  disabled={neighborhoods.length === 0}
                >
                  <option value="">Selecione o bairro</option>
                  {neighborhoods.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name} — {money(option.delivery_fee)}
                    </option>
                  ))}
                </Select>
              </Field>

              <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
                <Field label="Rua" required>
                  <Input
                    value={street}
                    onChange={(event) => setStreet(event.target.value)}
                    required
                    autoComplete="address-line1"
                    placeholder="Nome da rua ou avenida"
                  />
                </Field>
                <Field label="Número" required>
                  <Input
                    value={number}
                    onChange={(event) => setNumber(event.target.value)}
                    required
                    placeholder="000"
                  />
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Complemento">
                  <Input
                    value={complement}
                    onChange={(event) => setComplement(event.target.value)}
                    placeholder="Apartamento, bloco, sala"
                  />
                </Field>
                <Field label="Ponto de referência">
                  <Input
                    value={reference}
                    onChange={(event) => setReference(event.target.value)}
                    placeholder="Ajuda o entregador a localizar"
                  />
                </Field>
              </div>
            </div>
          ) : (
            <Notice tone="neutral" className="mt-5">
              Retirada no balcão
              {settings.address_line ? `: ${settings.address_line}.` : '.'} Apresente o código do
              pedido e um documento de identificação com foto.
            </Notice>
          )}
        </Card>

        {/* --- Pagamento ---------------------------------------------------- */}
        <Card className="p-6">
          <h2 className="font-display text-xl">Pagamento</h2>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {PAYMENTS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setPayment(option.value)}
                className={cn(
                  'rounded-card border p-4 text-left transition-colors',
                  payment === option.value
                    ? 'border-accent/60 bg-accent/10'
                    : 'border-hairline hover:border-accent/30',
                )}
              >
                <option.icon size={18} strokeWidth={1.5} className="text-accent" />
                <span className="mt-3 block text-sm font-medium">{option.label}</span>
                <span className="mt-0.5 block text-xs text-muted">{option.hint}</span>
              </button>
            ))}
          </div>

          {payment === 'dinheiro' ? (
            <Field
              label="Troco para"
              hint="Deixe em branco se não precisar de troco."
              className="mt-5 max-w-48"
            >
              <Input
                value={changeFor}
                onChange={(event) => setChangeFor(event.target.value)}
                inputMode="decimal"
                placeholder="0,00"
              />
            </Field>
          ) : null}

          {payment === 'pix' && settings.pix_key ? (
            <Notice tone="neutral" className="mt-5">
              Chave Pix: <strong className="text-accent">{settings.pix_key}</strong>
              {settings.pix_holder ? ` · ${settings.pix_holder}` : ''}. Envie o comprovante no
              WhatsApp junto com o pedido.
            </Notice>
          ) : null}
        </Card>

        {/* --- Observações -------------------------------------------------- */}
        <Card className="p-6">
          <h2 className="font-display text-xl">Observações do pedido</h2>
          <Textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            maxLength={500}
            placeholder="Instruções de entrega, horário preferido, mensagem para presente."
            className="mt-4"
          />
        </Card>
      </div>

      {/* --- Resumo ------------------------------------------------------- */}
      <Card className="p-6 lg:sticky lg:top-28">
        <h2 className="font-display text-xl">Resumo</h2>

        <ul className="mt-5 space-y-3 border-b border-hairline pb-5">
          {items.map((item) => (
            <li key={item.key} className="flex justify-between gap-3 text-sm">
              <span className="min-w-0">
                <span className="text-ink/85">
                  {item.quantity}× {item.name}
                </span>
                {item.options.length > 0 ? (
                  <span className="mt-0.5 block text-xs text-muted">
                    {item.options.map((option) => option.item).join(' · ')}
                  </span>
                ) : null}
                {item.notes ? (
                  <span className="mt-0.5 block text-xs text-accent/70 italic">{item.notes}</span>
                ) : null}
              </span>
              <span className="shrink-0 text-ink/85 tabular-nums">
                {money(item.unit_price * item.quantity)}
              </span>
            </li>
          ))}
        </ul>

        {/* --- Cupom -------------------------------------------------------- */}
        {settings.coupons_enabled ? (
          <div className="border-b border-hairline py-5">
            <label className="mb-2 flex items-center gap-1.5 text-xs font-medium tracking-wide text-ink/70 uppercase">
              <BadgePercent size={13} strokeWidth={1.75} className="text-accent" />
              Cupom de desconto
            </label>

            {coupon ? (
              <div className="flex items-center justify-between gap-3 rounded-card border border-accent/40 bg-accent/10 px-3 py-2.5">
                <span className="min-w-0">
                  <span className="block font-mono text-sm tracking-widest text-accent">
                    {coupon.code}
                  </span>
                  <span className="block text-xs text-muted">{coupon.description}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCoupon(null);
                    setCouponInput('');
                    setCouponError(null);
                  }}
                  className="shrink-0 text-xs text-muted underline underline-offset-4 transition-colors hover:text-ink"
                >
                  Remover
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Input
                  value={couponInput}
                  onChange={(event) => setCouponInput(event.target.value.toUpperCase())}
                  placeholder="Digite o código"
                  className="font-mono tracking-widest uppercase"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={applyCoupon}
                  disabled={checkingCoupon || couponInput.trim().length === 0}
                  className="shrink-0"
                >
                  {checkingCoupon ? '...' : 'Aplicar'}
                </Button>
              </div>
            )}

            {couponError ? <p className="mt-2 text-xs text-red-300">{couponError}</p> : null}
          </div>
        ) : null}

        {/* --- Totais ------------------------------------------------------- */}
        <dl className="space-y-2.5 py-5 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">
              Subtotal <span className="text-muted-soft">({count} itens)</span>
            </dt>
            <dd className="tabular-nums">{money(totals.subtotal)}</dd>
          </div>

          <div className="flex justify-between">
            <dt className="text-muted">
              {fulfillment === 'pickup' ? 'Retirada no balcão' : 'Taxa de entrega'}
            </dt>
            <dd className="tabular-nums">
              {totals.deliveryFee > 0 ? money(totals.deliveryFee) : 'Sem custo'}
            </dd>
          </div>

          {totals.discount > 0 ? (
            <div className="flex justify-between text-accent">
              <dt>Desconto</dt>
              <dd className="tabular-nums">−{money(totals.discount)}</dd>
            </div>
          ) : null}
        </dl>

        <div className="flex items-baseline justify-between border-t border-hairline pt-5">
          <span className="text-sm tracking-wide text-ink/80 uppercase">Total</span>
          <span className="font-display text-3xl leading-none text-accent tabular-nums">
            {money(totals.total)}
          </span>
        </div>

        {belowMinimum ? (
          <Notice
            tone="warning"
            icon={<AlertTriangle size={16} strokeWidth={1.5} />}
            className="mt-5"
          >
            Pedido mínimo de {money(minimum)} para entrega neste bairro. Faltam{' '}
            {money(minimum - subtotal)}, ou escolha retirada no balcão.
          </Notice>
        ) : null}

        {error ? (
          <Notice tone="danger" icon={<AlertTriangle size={16} strokeWidth={1.5} />} className="mt-5">
            {error}
          </Notice>
        ) : null}

        <Button
          type="submit"
          size="lg"
          className="mt-6 w-full"
          disabled={submitting || items.length === 0 || belowMinimum}
        >
          {submitting ? 'Registrando pedido...' : 'Confirmar e enviar no WhatsApp'}
          {!submitting ? <ArrowRight size={16} strokeWidth={1.75} /> : null}
        </Button>

        <p className="mt-4 text-xs leading-relaxed text-muted-soft">
          Ao confirmar, o pedido é registrado e a mensagem é aberta no WhatsApp da loja para
          envio. A entrega é feita somente a maiores de 18 anos, com apresentação de documento.
        </p>

        <Badge tone="neutral" className="mt-4">
          {settings.responsible_notice}
        </Badge>
      </Card>
    </form>
  );
}
