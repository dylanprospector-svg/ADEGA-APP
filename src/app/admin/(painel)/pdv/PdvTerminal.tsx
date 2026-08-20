'use client';

import {
  Check,
  Minus,
  Plus,
  Printer,
  Search,
  ShoppingBag,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState, useTransition } from 'react';
import {
  createManualOrder,
  lookupCustomers,
  type PdvItemInput,
} from '@/app/admin/(painel)/actions';
import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  Notice,
  PageHeading,
  Select,
  Textarea,
  buttonClass,
  cn,
} from '@/components/ui';
import { formatPhone, money, parseMoney } from '@/lib/format';
import { deliveryFeeFor, orderTotals, round2 } from '@/lib/pricing';
import { foldAccents } from '@/lib/text';
import type {
  FulfillmentKind,
  Neighborhood,
  PaymentMethod,
  Product,
  Settings,
} from '@/lib/types';

type Line = { product: Product; quantity: number; notes: string | null };

type CustomerHit = {
  id: string;
  name: string;
  phone: string;
  orders_count: number;
  total_spent: number;
};

export function PdvTerminal({
  products,
  neighborhoods,
  settings,
}: {
  products: Product[];
  neighborhoods: Neighborhood[];
  settings: Settings;
}) {
  const [lines, setLines] = useState<Line[]>([]);
  const [query, setQuery] = useState('');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [customerQuery, setCustomerQuery] = useState('');
  const [hits, setHits] = useState<CustomerHit[]>([]);
  const [searchingCustomer, startCustomerSearch] = useTransition();

  const [fulfillment, setFulfillment] = useState<FulfillmentKind>('pickup');
  const [neighborhoodId, setNeighborhoodId] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [complement, setComplement] = useState('');

  const [payment, setPayment] = useState<PaymentMethod>('dinheiro');
  const [changeFor, setChangeFor] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [notes, setNotes] = useState('');
  const [markDelivered, setMarkDelivered] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ code: string; orderId: string } | null>(null);
  const [submitting, startSubmit] = useTransition();

  const sellable = useMemo(
    () => products.filter((product) => product.is_available),
    [products],
  );

  const results = useMemo(() => {
    const term = foldAccents(query.trim());
    if (!term) return sellable.slice(0, 12);
    return sellable
      .filter((product) =>
        foldAccents([product.name, product.origin, product.grape].filter(Boolean).join(' ')).includes(
          term,
        ),
      )
      .slice(0, 24);
  }, [sellable, query]);

  const subtotal = round2(
    lines.reduce((sum, line) => sum + Number(line.product.price) * line.quantity, 0),
  );

  const neighborhood = neighborhoods.find((item) => item.id === neighborhoodId) ?? null;
  const deliveryFee = deliveryFeeFor(fulfillment, neighborhood, settings);
  // O desconto do cupom é confirmado no servidor; aqui o total mostra sem ele.
  const totals = orderTotals({ subtotal, deliveryFee, discount: 0 });

  function addProduct(product: Product) {
    setLines((current) => {
      const existing = current.find((line) => line.product.id === product.id);
      if (existing) {
        return current.map((line) =>
          line.product.id === product.id ? { ...line, quantity: line.quantity + 1 } : line,
        );
      }
      return [...current, { product, quantity: 1, notes: null }];
    });
  }

  function setQuantity(productId: string, quantity: number) {
    setLines((current) =>
      quantity <= 0
        ? current.filter((line) => line.product.id !== productId)
        : current.map((line) =>
            line.product.id === productId ? { ...line, quantity } : line,
          ),
    );
  }

  function searchCustomer() {
    const term = customerQuery.trim();
    if (term.length < 3) return;
    startCustomerSearch(async () => {
      setHits(await lookupCustomers(term));
    });
  }

  function pickCustomer(customer: CustomerHit) {
    setName(customer.name);
    setPhone(formatPhone(customer.phone));
    setHits([]);
    setCustomerQuery('');
  }

  function reset() {
    setLines([]);
    setName('');
    setPhone('');
    setStreet('');
    setNumber('');
    setComplement('');
    setNeighborhoodId('');
    setCouponCode('');
    setNotes('');
    setChangeFor('');
    setDone(null);
    setError(null);
  }

  function submit() {
    setError(null);

    const items: PdvItemInput[] = lines.map((line) => ({
      product_id: line.product.id,
      quantity: line.quantity,
      options: [],
      notes: line.notes,
    }));

    startSubmit(async () => {
      const result = await createManualOrder({
        items,
        customerName: name,
        customerPhone: phone,
        fulfillment,
        neighborhoodId: fulfillment === 'delivery' ? neighborhoodId || null : null,
        addressStreet: fulfillment === 'delivery' ? street.trim() || null : null,
        addressNumber: fulfillment === 'delivery' ? number.trim() || null : null,
        addressComplement: fulfillment === 'delivery' ? complement.trim() || null : null,
        paymentMethod: payment,
        changeFor: payment === 'dinheiro' ? parseMoney(changeFor) || null : null,
        couponCode: couponCode.trim() || null,
        notes: notes.trim() || null,
        markAsDelivered: markDelivered,
      });

      if (result.ok) setDone({ code: result.code, orderId: result.orderId });
      else setError(result.error);
    });
  }

  /* --- Confirmação -------------------------------------------------------- */
  if (done) {
    return (
      <>
        <PageHeading title="PDV / Balcão" />
        <Card className="mx-auto max-w-lg p-8 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full border border-accent/40 text-accent">
            <Check size={26} strokeWidth={1.5} />
          </div>
          <h2 className="mt-6 font-display text-3xl leading-tight">Pedido lançado</h2>
          <p className="mt-5 font-display text-4xl tracking-[0.18em] text-accent">{done.code}</p>
          <p className="mt-5 text-sm text-muted">
            O estoque já foi baixado e o pedido entrou na fila
            {markDelivered ? ' como concluído' : ' como aceito'}.
          </p>

          <div className="mt-8 flex flex-col gap-2">
            <Link
              href={`/admin/pedidos/${done.orderId}`}
              className={buttonClass('primary', 'lg', 'w-full')}
            >
              <Printer size={16} strokeWidth={1.75} />
              Abrir e imprimir comprovante
            </Link>
            <Button variant="outline" onClick={reset}>
              Lançar outro pedido
            </Button>
          </div>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeading
        title="PDV / Balcão"
        description="Lançamento manual de venda presencial ou por telefone. Reprecificado pelo catálogo, com baixa de estoque."
      />

      {/* No celular a comanda fica abaixo do catálogo; esta barra fixa mostra o
          total corrente e leva direto ao fechamento, sem rolar a página toda. */}
      {lines.length > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-50 border-t border-accent/40 bg-surface/95 px-4 py-3 backdrop-blur-lg xl:hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[0.625rem] tracking-[0.16em] text-muted-soft uppercase">
                {lines.reduce((sum, line) => sum + line.quantity, 0)} item(ns)
              </p>
              <p className="font-display text-xl leading-none text-accent tabular-nums">
                {money(totals.total)}
              </p>
            </div>
            <a href="#fechamento" className={buttonClass('primary', 'md', 'shrink-0')}>
              Fechar pedido
            </a>
          </div>
        </div>
      ) : null}

      <div
        className={cn(
          'grid gap-6 xl:grid-cols-[1.3fr_1fr] xl:items-start',
          lines.length > 0 && 'max-xl:pb-24',
        )}
      >
        {/* --- Catálogo --------------------------------------------------- */}
        <div>
          <div className="relative mb-4">
            <Search
              size={15}
              strokeWidth={1.5}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-accent/60"
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar produto por nome, uva ou origem"
              className="pl-9"
              autoFocus
            />
          </div>

          {results.length === 0 ? (
            <Card className="p-6 text-sm text-muted">
              Nenhum produto disponível encontrado.
            </Card>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {results.map((product) => {
                const outOfStock = product.track_stock && product.stock <= 0;
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => addProduct(product)}
                    disabled={outOfStock}
                    className={cn(
                      'surface-panel rounded-card p-3.5 text-left transition-colors',
                      outOfStock
                        ? 'cursor-not-allowed opacity-45'
                        : 'hover:border-accent/40 hover:bg-accent/6',
                    )}
                  >
                    <span className="block truncate text-sm text-ink/90">{product.name}</span>
                    <span className="mt-1 flex items-center justify-between gap-2">
                      <span className="text-sm text-accent tabular-nums">
                        {money(product.price)}
                      </span>
                      <span className="text-xs text-muted-soft tabular-nums">
                        {product.track_stock
                          ? outOfStock
                            ? 'esgotado'
                            : `${product.stock} un.`
                          : 'livre'}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* --- Comanda ---------------------------------------------------- */}
        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="mb-4 flex items-center gap-2 font-display text-lg">
              <ShoppingBag size={16} strokeWidth={1.5} className="text-accent" />
              Comanda
              {lines.length > 0 ? (
                <Badge tone="accent">{lines.reduce((sum, line) => sum + line.quantity, 0)}</Badge>
              ) : null}
            </h2>

            {lines.length === 0 ? (
              <p className="text-sm text-muted">
                Toque em um produto ao lado para começar a comanda.
              </p>
            ) : (
              <ul className="space-y-3">
                {lines.map((line) => (
                  <li key={line.product.id} className="border-b border-hairline pb-3 last:border-0">
                    <div className="flex items-start justify-between gap-3">
                      <span className="min-w-0 flex-1 truncate text-sm text-ink/90">
                        {line.product.name}
                      </span>
                      <span className="shrink-0 text-sm text-accent tabular-nums">
                        {money(Number(line.product.price) * line.quantity)}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex items-center rounded-card border border-hairline">
                        <button
                          type="button"
                          onClick={() => setQuantity(line.product.id, line.quantity - 1)}
                          className="flex size-7 items-center justify-center text-ink/70 hover:text-accent"
                          aria-label="Diminuir"
                        >
                          <Minus size={12} strokeWidth={2} />
                        </button>
                        <span className="w-7 text-center text-xs tabular-nums">
                          {line.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuantity(line.product.id, line.quantity + 1)}
                          className="flex size-7 items-center justify-center text-ink/70 hover:text-accent"
                          aria-label="Aumentar"
                        >
                          <Plus size={12} strokeWidth={2} />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setQuantity(line.product.id, 0)}
                        className="ml-auto rounded-card p-1.5 text-ink/45 transition-colors hover:text-red-300"
                        aria-label="Remover item"
                      >
                        <Trash2 size={13} strokeWidth={1.5} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* --- Cliente -------------------------------------------------- */}
          <Card className="p-5">
            <h2 className="mb-4 font-display text-lg">Cliente</h2>

            <div className="flex gap-2">
              <Input
                value={customerQuery}
                onChange={(event) => setCustomerQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    searchCustomer();
                  }
                }}
                placeholder="Buscar por telefone ou nome"
              />
              <Button
                type="button"
                variant="outline"
                onClick={searchCustomer}
                disabled={searchingCustomer || customerQuery.trim().length < 3}
                className="shrink-0"
              >
                {searchingCustomer ? '...' : <Search size={14} strokeWidth={1.75} />}
              </Button>
            </div>

            {hits.length > 0 ? (
              <ul className="mt-3 divide-y divide-ink/8 overflow-hidden rounded-card border border-hairline">
                {hits.map((hit) => (
                  <li key={hit.id}>
                    <button
                      type="button"
                      onClick={() => pickCustomer(hit)}
                      className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors hover:bg-accent/8"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm text-ink/90">{hit.name}</span>
                        <span className="block text-xs text-muted-soft">
                          {formatPhone(hit.phone)} · {hit.orders_count} pedidos ·{' '}
                          {money(hit.total_spent)}
                        </span>
                      </span>
                      <UserPlus size={14} strokeWidth={1.5} className="shrink-0 text-accent/70" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            <div className="mt-4 grid gap-4">
              <Field label="Nome" hint="Em branco, entra como venda de balcão.">
                <Input value={name} onChange={(event) => setName(event.target.value)} maxLength={90} />
              </Field>

              <Field label="Telefone" hint="Necessário para registrar no histórico do cliente.">
                <Input
                  value={phone}
                  onChange={(event) => setPhone(formatPhone(event.target.value))}
                  inputMode="tel"
                  placeholder="(00) 00000-0000"
                />
              </Field>
            </div>
          </Card>

          {/* --- Entrega e pagamento -------------------------------------- */}
          <Card className="p-5">
            <h2 className="mb-4 font-display text-lg">Entrega e pagamento</h2>

            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setFulfillment('pickup')}
                className={cn(
                  'rounded-card border p-3 text-sm transition-colors',
                  fulfillment === 'pickup'
                    ? 'border-accent/60 bg-accent/10 text-accent'
                    : 'border-hairline text-ink/70 hover:border-accent/30',
                )}
              >
                Balcão
              </button>
              <button
                type="button"
                onClick={() => setFulfillment('delivery')}
                className={cn(
                  'rounded-card border p-3 text-sm transition-colors',
                  fulfillment === 'delivery'
                    ? 'border-accent/60 bg-accent/10 text-accent'
                    : 'border-hairline text-ink/70 hover:border-accent/30',
                )}
              >
                Entrega
              </button>
            </div>

            {fulfillment === 'delivery' ? (
              <div className="mt-4 grid gap-4">
                <Field label="Bairro">
                  <Select
                    value={neighborhoodId}
                    onChange={(event) => setNeighborhoodId(event.target.value)}
                  >
                    <option value="">Taxa padrão ({money(settings.default_delivery_fee)})</option>
                    {neighborhoods.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.name} — {money(option.delivery_fee)}
                      </option>
                    ))}
                  </Select>
                </Field>

                <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
                  <Field label="Rua" required>
                    <Input value={street} onChange={(event) => setStreet(event.target.value)} />
                  </Field>
                  <Field label="Número" required>
                    <Input value={number} onChange={(event) => setNumber(event.target.value)} />
                  </Field>
                </div>

                <Field label="Complemento">
                  <Input value={complement} onChange={(event) => setComplement(event.target.value)} />
                </Field>
              </div>
            ) : null}

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Forma de pagamento">
                <Select
                  value={payment}
                  onChange={(event) => setPayment(event.target.value as PaymentMethod)}
                >
                  <option value="dinheiro">Dinheiro</option>
                  <option value="pix">Pix</option>
                  <option value="cartao_entrega">Cartão</option>
                </Select>
              </Field>

              {payment === 'dinheiro' ? (
                <Field label="Troco para">
                  <Input
                    value={changeFor}
                    onChange={(event) => setChangeFor(event.target.value)}
                    inputMode="decimal"
                    placeholder="0,00"
                  />
                </Field>
              ) : null}

              {settings.coupons_enabled ? (
                <Field label="Cupom" hint="Validado ao lançar o pedido.">
                  <Input
                    value={couponCode}
                    onChange={(event) => setCouponCode(event.target.value.toUpperCase())}
                    className="font-mono tracking-widest uppercase"
                  />
                </Field>
              ) : null}
            </div>

            <Field label="Observações" className="mt-4">
              <Textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                maxLength={500}
                className="min-h-16"
              />
            </Field>

            <label className="mt-4 flex cursor-pointer items-start gap-2.5">
              <input
                type="checkbox"
                checked={markDelivered}
                onChange={(event) => setMarkDelivered(event.target.checked)}
                className="mt-0.5 size-4 accent-[var(--color-accent)]"
              />
              <span>
                <span className="block text-sm text-ink">Pedido já entregue ao cliente</span>
                <span className="block text-xs text-muted-soft">
                  Venda de balcão finalizada na hora. Desmarque para o pedido entrar na fila de
                  preparo.
                </span>
              </span>
            </label>
          </Card>

          {/* --- Fechamento ---------------------------------------------- */}
          <Card id="fechamento" className="scroll-mt-20 p-5">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="tabular-nums">{money(totals.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Taxa de entrega</dt>
                <dd className="tabular-nums">
                  {totals.deliveryFee > 0 ? money(totals.deliveryFee) : '—'}
                </dd>
              </div>
              {couponCode.trim() ? (
                <div className="flex justify-between text-xs text-accent/80">
                  <dt>Cupom {couponCode.trim()}</dt>
                  <dd>desconto aplicado no lançamento</dd>
                </div>
              ) : null}
            </dl>

            <div className="mt-4 flex items-baseline justify-between border-t border-hairline pt-4">
              <span className="text-sm tracking-wide text-ink/80 uppercase">Total</span>
              <span className="font-display text-3xl leading-none text-accent tabular-nums">
                {money(totals.total)}
              </span>
            </div>

            {error ? (
              <Notice tone="danger" className="mt-4">
                {error}
              </Notice>
            ) : null}

            <div className="mt-5 flex gap-2">
              <Button
                type="button"
                size="lg"
                className="flex-1"
                onClick={submit}
                disabled={submitting || lines.length === 0}
              >
                {submitting ? 'Lançando...' : 'Lançar pedido'}
              </Button>
              {lines.length > 0 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  onClick={reset}
                  disabled={submitting}
                  title="Limpar comanda"
                >
                  <X size={16} strokeWidth={1.75} />
                </Button>
              ) : null}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
