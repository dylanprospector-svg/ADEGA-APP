'use client';

import { Boxes, History, Minus, Plus, Search, SlidersHorizontal } from 'lucide-react';
import { useMemo, useState, useTransition } from 'react';
import { adjustStock, setProductAvailability } from '@/app/admin/(painel)/actions';
import { ActionButton } from '@/components/admin/ActionButton';
import { DataTable, Td } from '@/components/admin/DataTable';
import { Modal } from '@/components/Modal';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Notice,
  PageHeading,
  Select,
  Textarea,
} from '@/components/ui';
import { formatDateTime } from '@/lib/format';
import { foldAccents } from '@/lib/text';
import type { Product, StockMovement } from '@/lib/types';

const REASON_LABELS: Record<string, string> = {
  reposicao: 'Reposição',
  venda: 'Venda',
  perda: 'Perda / quebra',
  ajuste: 'Ajuste de contagem',
};

/** Reposição rápida com uma quantidade fixa, sem abrir formulário. */
function QuickAdd({ productId, amount }: { productId: string; amount: number }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run() {
    setError(null);
    const formData = new FormData();
    formData.set('product_id', productId);
    formData.set('mode', 'delta');
    formData.set('amount', String(amount));
    formData.set('reason', 'reposicao');
    formData.set('note', `Reposição rápida de ${amount}`);

    startTransition(async () => {
      const result = await adjustStock(formData);
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={run}
        disabled={pending}
        title={`Repor ${amount} unidades`}
      >
        <Plus size={11} strokeWidth={2.25} />
        {amount}
      </Button>
      {error ? (
        <Notice tone="danger" className="mt-2">
          {error}
        </Notice>
      ) : null}
    </>
  );
}

function AdjustModal({
  product,
  onClose,
}: {
  product: Product | null;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<'delta' | 'set'>('delta');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!product) return null;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const result = await adjustStock(formData);
      if (result.ok) onClose();
      else setError(result.error);
    });
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Estoque · ${product.name}`}
      description={`Estoque atual: ${product.stock} ${product.stock === 1 ? 'unidade' : 'unidades'}. Mínimo definido: ${product.min_stock}.`}
    >
      <form onSubmit={handleSubmit}>
        <input type="hidden" name="product_id" value={product.id} />
        <input type="hidden" name="mode" value={mode} />

        <div className="mb-5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setMode('delta')}
            className={
              mode === 'delta'
                ? 'rounded-card border border-accent/60 bg-accent/10 p-3 text-left'
                : 'rounded-card border border-hairline p-3 text-left hover:border-accent/30'
            }
          >
            <span className="block text-sm font-medium">Somar ou subtrair</span>
            <span className="mt-0.5 block text-xs text-muted">
              Entrada de mercadoria ou baixa por perda
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMode('set')}
            className={
              mode === 'set'
                ? 'rounded-card border border-accent/60 bg-accent/10 p-3 text-left'
                : 'rounded-card border border-hairline p-3 text-left hover:border-accent/30'
            }
          >
            <span className="block text-sm font-medium">Definir contagem</span>
            <span className="mt-0.5 block text-xs text-muted">
              Você contou a prateleira e informa o total
            </span>
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label={mode === 'set' ? 'Total contado' : 'Quantidade'}
            required
            hint={
              mode === 'set'
                ? 'O sistema calcula a diferença e registra no histórico.'
                : 'Use número negativo para dar baixa (ex.: -2).'
            }
          >
            <Input
              name="amount"
              type="number"
              required
              defaultValue={mode === 'set' ? product.stock : ''}
              min={mode === 'set' ? 0 : undefined}
              autoFocus
            />
          </Field>

          <Field label="Motivo" required>
            <Select name="reason" defaultValue={mode === 'set' ? 'ajuste' : 'reposicao'}>
              <option value="reposicao">Reposição de mercadoria</option>
              <option value="perda">Perda, quebra ou vencimento</option>
              <option value="ajuste">Ajuste de contagem</option>
            </Select>
          </Field>
        </div>

        <Field label="Observação" hint="Opcional. Ex.: nota fiscal, fornecedor, lote." className="mt-4">
          <Textarea name="note" maxLength={240} className="min-h-16" />
        </Field>

        {error ? (
          <Notice tone="danger" className="mt-5">
            {error}
          </Notice>
        ) : null}

        <div className="mt-6 flex gap-2">
          <Button type="submit" className="flex-1" disabled={pending}>
            {pending ? 'Registrando...' : 'Registrar movimento'}
          </Button>
          <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
            Cancelar
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function StockManager({
  products,
  movements,
  restricted,
}: {
  products: Product[];
  movements: StockMovement[];
  /** true quando o usuário é do nível estoque: painel enxuto, sem preços. */
  restricted: boolean;
}) {
  const [query, setQuery] = useState('');
  const [onlyLow, setOnlyLow] = useState(false);
  const [adjusting, setAdjusting] = useState<Product | null>(null);

  const productName = useMemo(
    () => new Map(products.map((product) => [product.id, product.name])),
    [products],
  );

  const filtered = useMemo(() => {
    const term = foldAccents(query.trim());
    return products
      .filter((product) => (onlyLow ? product.track_stock && product.stock <= product.min_stock : true))
      .filter((product) =>
        term
          ? foldAccents([product.name, product.origin, product.grape].filter(Boolean).join(' ')).includes(
              term,
            )
          : true,
      );
  }, [products, query, onlyLow]);

  const lowCount = products.filter(
    (product) => product.track_stock && product.stock <= product.min_stock,
  ).length;

  return (
    <>
      <PageHeading
        title="Estoque"
        description={
          restricted
            ? 'Controle de estoque e disponibilidade dos produtos.'
            : 'Reposição, baixas e histórico de movimentos.'
        }
        actions={
          lowCount > 0 ? (
            <Button
              variant={onlyLow ? 'primary' : 'outline'}
              onClick={() => setOnlyLow((value) => !value)}
            >
              {onlyLow ? 'Mostrar todos' : `Ver ${lowCount} em alerta`}
            </Button>
          ) : null
        }
      />

      <div className="relative mb-5 max-w-sm">
        <Search
          size={15}
          strokeWidth={1.5}
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-accent/60"
        />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar produto"
          className="pl-9"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Boxes size={28} strokeWidth={1.25} />}
          title={
            products.length === 0
              ? 'Nenhum produto cadastrado'
              : onlyLow
                ? 'Nenhum produto em alerta'
                : 'Nenhum produto encontrado'
          }
          description={
            products.length === 0
              ? 'O estoque aparece aqui depois que os produtos forem cadastrados.'
              : 'Ajuste a busca ou o filtro.'
          }
        />
      ) : (
        <DataTable
          headers={[
            'Produto',
            { label: 'Estoque', align: 'right' },
            { label: 'Mínimo', align: 'right' },
            'Situação',
            'Vitrine',
            { label: 'Reposição rápida', align: 'right' },
            { label: 'Ações', align: 'right' },
          ]}
        >
          {filtered.map((product) => {
            const outOfStock = product.track_stock && product.stock <= 0;
            const low = product.track_stock && product.stock > 0 && product.stock <= product.min_stock;

            return (
              <tr key={product.id} className="transition-colors hover:bg-ink/4">
                <Td>
                  <span className="block max-w-56 truncate text-ink/90">{product.name}</span>
                  <span className="block truncate text-xs text-muted-soft">
                    {[product.origin, product.grape].filter(Boolean).join(' · ') || '—'}
                  </span>
                </Td>

                <Td align="right">
                  <span
                    className={
                      outOfStock
                        ? 'font-display text-lg text-red-300 tabular-nums'
                        : low
                          ? 'font-display text-lg text-amber-300 tabular-nums'
                          : 'font-display text-lg tabular-nums'
                    }
                  >
                    {product.track_stock ? product.stock : '—'}
                  </span>
                </Td>

                <Td align="right" className="text-xs text-muted tabular-nums">
                  {product.track_stock ? product.min_stock : '—'}
                </Td>

                <Td>
                  {!product.track_stock ? (
                    <Badge tone="neutral">Sem controle</Badge>
                  ) : outOfStock ? (
                    <Badge tone="danger">Esgotado</Badge>
                  ) : low ? (
                    <Badge tone="warning">Repor</Badge>
                  ) : (
                    <Badge tone="positive">Em ordem</Badge>
                  )}
                </Td>

                <Td>
                  <ActionButton
                    action={() => setProductAvailability(product.id, !product.is_available)}
                    variant={product.is_available ? 'ghost' : 'outline'}
                    title={
                      product.is_available ? 'Ocultar do cardápio' : 'Voltar a exibir no cardápio'
                    }
                  >
                    {product.is_available ? 'À venda' : 'Oculto'}
                  </ActionButton>
                </Td>

                <Td align="right">
                  {product.track_stock ? (
                    <div className="flex items-center justify-end gap-1">
                      <QuickAdd productId={product.id} amount={1} />
                      <QuickAdd productId={product.id} amount={6} />
                      <QuickAdd productId={product.id} amount={12} />
                    </div>
                  ) : (
                    <span className="text-xs text-muted-soft">—</span>
                  )}
                </Td>

                <Td align="right">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setAdjusting(product)}
                    title="Ajustar estoque"
                  >
                    <SlidersHorizontal size={12} strokeWidth={1.75} />
                    Ajustar
                  </Button>
                </Td>
              </tr>
            );
          })}
        </DataTable>
      )}

      {/* --- Histórico ---------------------------------------------------- */}
      <section className="mt-8">
        <h2 className="mb-4 flex items-center gap-2 font-display text-xl">
          <History size={17} strokeWidth={1.5} className="text-accent" />
          Histórico de movimentos
        </h2>

        {movements.length === 0 ? (
          <Card className="p-6 text-sm text-muted">
            Nenhum movimento registrado ainda. Reposições, baixas e vendas aparecem aqui.
          </Card>
        ) : (
          <DataTable
            headers={[
              'Data',
              'Produto',
              { label: 'Movimento', align: 'right' },
              'Motivo',
              'Observação',
              'Responsável',
            ]}
          >
            {movements.map((movement) => (
              <tr key={movement.id}>
                <Td className="text-xs whitespace-nowrap text-muted">
                  {formatDateTime(movement.created_at)}
                </Td>
                <Td className="max-w-48 truncate text-ink/85">
                  {productName.get(movement.product_id) ?? 'Produto removido'}
                </Td>
                <Td align="right">
                  <span
                    className={
                      movement.delta > 0
                        ? 'inline-flex items-center gap-0.5 text-emerald-300 tabular-nums'
                        : 'inline-flex items-center gap-0.5 text-red-300 tabular-nums'
                    }
                  >
                    {movement.delta > 0 ? (
                      <Plus size={11} strokeWidth={2.25} />
                    ) : (
                      <Minus size={11} strokeWidth={2.25} />
                    )}
                    {Math.abs(movement.delta)}
                  </span>
                </Td>
                <Td className="text-xs text-muted">
                  {REASON_LABELS[movement.reason] ?? movement.reason}
                </Td>
                <Td className="max-w-56 truncate text-xs text-muted-soft">
                  {movement.note ?? '—'}
                </Td>
                <Td className="text-xs text-muted-soft">{movement.staff_name ?? 'Sistema'}</Td>
              </tr>
            ))}
          </DataTable>
        )}
      </section>

      <AdjustModal product={adjusting} onClose={() => setAdjusting(null)} />
    </>
  );
}
