'use client';

import { Minus, Plus, ShoppingBag } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useMemo, useState } from 'react';
import { abvLabel, money, volumeLabel } from '@/lib/format';
import { round2 } from '@/lib/pricing';
import type { CatalogProduct, OrderItemOption } from '@/lib/types';
import { BottleGlyph } from './BottleGlyph';
import { useCart } from './CartProvider';
import { Modal } from './Modal';
import { Badge, Button, Checkbox, Textarea, cn } from './ui';

/** Seleção por opção: lista de ids de itens escolhidos. */
type Selection = Record<string, string[]>;

function defaultSelection(product: CatalogProduct): Selection {
  const selection: Selection = {};
  for (const option of product.options) {
    // Opção obrigatória de escolha única já vem com a primeira marcada.
    selection[option.id] =
      option.kind === 'single' && option.is_required && option.items[0]
        ? [option.items[0].id]
        : [];
  }
  return selection;
}

export function ProductModal({
  product,
  onClose,
}: {
  product: CatalogProduct | null;
  onClose: () => void;
}) {
  const { add } = useCart();
  const [selection, setSelection] = useState<Selection>({});
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [showErrors, setShowErrors] = useState(false);

  // Reinicia o formulário a cada produto aberto.
  useEffect(() => {
    if (!product) return;
    setSelection(defaultSelection(product));
    setQuantity(1);
    setNotes('');
    setShowErrors(false);
  }, [product]);

  const chosen = useMemo<OrderItemOption[]>(() => {
    if (!product) return [];
    const result: OrderItemOption[] = [];
    for (const option of product.options) {
      for (const itemId of selection[option.id] ?? []) {
        const item = option.items.find((i) => i.id === itemId);
        if (item) {
          result.push({
            option: option.name,
            item: item.name,
            price_delta: Number(item.price_delta),
          });
        }
      }
    }
    return result;
  }, [product, selection]);

  const unitPrice = product
    ? round2(
        product.effective_price + chosen.reduce((sum, option) => sum + option.price_delta, 0),
      )
    : 0;

  const missing = useMemo(() => {
    if (!product) return [] as string[];
    return product.options
      .filter((option) => option.is_required && (selection[option.id] ?? []).length === 0)
      .map((option) => option.id);
  }, [product, selection]);

  if (!product) return null;

  // Cópia local: o TypeScript não mantém o estreitamento de um parâmetro
  // dentro de funções aninhadas, e `toggle`/`submit` são fechamentos.
  const active = product;

  const meta = [
    product.origin,
    product.grape,
    abvLabel(product.abv),
    volumeLabel(product.volume_ml),
  ].filter(Boolean);

  function toggle(optionId: string, itemId: string, kind: 'single' | 'multi', maxSelect: number) {
    setSelection((current) => {
      const selected = current[optionId] ?? [];

      if (kind === 'single') {
        const option = active.options.find((o) => o.id === optionId);
        // Em opção não obrigatória, clicar no item já marcado desmarca.
        const next =
          selected[0] === itemId && !option?.is_required ? [] : [itemId];
        return { ...current, [optionId]: next };
      }

      if (selected.includes(itemId)) {
        return { ...current, [optionId]: selected.filter((id) => id !== itemId) };
      }
      if (selected.length >= Math.max(maxSelect, 1)) return current;
      return { ...current, [optionId]: [...selected, itemId] };
    });
  }

  function submit() {
    if (missing.length > 0) {
      setShowErrors(true);
      return;
    }
    add({
      product_id: active.id,
      name: active.name,
      image_url: active.image_url,
      unit_price: unitPrice,
      base_price: active.effective_price,
      quantity,
      options: chosen,
      notes: notes.trim() || null,
    });
    onClose();
  }

  const maxQuantity = product.track_stock ? Math.max(product.stock, 1) : 99;

  return (
    <Modal open onClose={onClose} size="lg">
      <div className="grid gap-6 sm:grid-cols-[minmax(0,11rem)_1fr]">
        <div className="relative hidden aspect-3/4 overflow-hidden rounded-card bg-black/35 sm:block">
          {product.image_url ? (
            <Image
              src={product.image_url}
              alt={product.name}
              fill
              sizes="220px"
              className="object-cover"
              unoptimized
            />
          ) : (
            <span className="flex h-full items-center justify-center">
              <BottleGlyph className="h-4/5 text-accent/30" />
            </span>
          )}
        </div>

        <div className="min-w-0">
          {product.promo_label ? (
            <Badge tone="accent" className="mb-3">
              {product.promo_label}
            </Badge>
          ) : null}

          <h2 className="font-display text-2xl leading-tight sm:text-3xl">{product.name}</h2>

          {meta.length > 0 ? (
            <p className="mt-2 text-[0.6875rem] tracking-[0.1em] text-accent/70 uppercase">
              {meta.join(' · ')}
            </p>
          ) : null}

          {product.description ? (
            <p className="mt-4 text-sm leading-relaxed text-muted">{product.description}</p>
          ) : null}

          {product.pairing ? (
            <div className="mt-4 rounded-card border border-hairline bg-black/22 px-3.5 py-3">
              <p className="eyebrow mb-1.5">Harmonização</p>
              <p className="text-sm leading-relaxed text-ink/80">{product.pairing}</p>
            </div>
          ) : null}

          <div className="mt-5 flex items-baseline gap-3">
            {product.list_price ? (
              <span className="text-sm text-muted-soft line-through">
                {money(product.list_price)}
              </span>
            ) : null}
            <span className="font-display text-3xl leading-none text-accent">
              {money(product.effective_price)}
            </span>
          </div>
        </div>
      </div>

      {product.options.length > 0 ? (
        <div className="mt-7 space-y-5">
          {product.options.map((option) => {
            const selected = selection[option.id] ?? [];
            const isMissing = showErrors && missing.includes(option.id);

            return (
              <fieldset key={option.id}>
                <legend className="mb-2.5 flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-ink">{option.name}</span>
                  {option.is_required ? (
                    <Badge tone={isMissing ? 'danger' : 'neutral'}>Obrigatório</Badge>
                  ) : (
                    <Badge tone="neutral">
                      {option.kind === 'multi'
                        ? `Até ${Math.max(option.max_select, 1)}`
                        : 'Opcional'}
                    </Badge>
                  )}
                </legend>

                <div
                  className={cn(
                    'divide-y divide-white/6 overflow-hidden rounded-card border',
                    isMissing ? 'border-red-500/45' : 'border-hairline',
                  )}
                >
                  {option.items.map((item) => {
                    const isSelected = selected.includes(item.id);
                    return (
                      <label
                        key={item.id}
                        className={cn(
                          'flex cursor-pointer items-center gap-3 px-3.5 py-3 transition-colors',
                          isSelected ? 'bg-accent/10' : 'hover:bg-ink/4',
                        )}
                      >
                        {option.kind === 'single' ? (
                          <span
                            className={cn(
                              'flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors',
                              isSelected ? 'border-accent' : 'border-accent/40',
                            )}
                          >
                            {isSelected ? (
                              <span className="size-2 rounded-full bg-accent" />
                            ) : null}
                          </span>
                        ) : (
                          <Checkbox checked={isSelected} readOnly tabIndex={-1} />
                        )}

                        <input
                          type={option.kind === 'single' ? 'radio' : 'checkbox'}
                          name={option.id}
                          checked={isSelected}
                          onChange={() =>
                            toggle(option.id, item.id, option.kind, option.max_select)
                          }
                          className="sr-only"
                        />

                        <span className="flex-1 text-sm text-ink/90">{item.name}</span>

                        {Number(item.price_delta) !== 0 ? (
                          <span className="shrink-0 text-sm text-accent tabular-nums">
                            {Number(item.price_delta) > 0 ? '+' : '−'}
                            {money(Math.abs(Number(item.price_delta)))}
                          </span>
                        ) : (
                          <span className="shrink-0 text-xs text-muted-soft">Sem custo</span>
                        )}
                      </label>
                    );
                  })}
                </div>

                {isMissing ? (
                  <p className="mt-1.5 text-xs text-red-300">Escolha uma opção para continuar.</p>
                ) : null}
              </fieldset>
            );
          })}
        </div>
      ) : null}

      <div className="mt-6">
        <label className="mb-1.5 block text-xs font-medium tracking-wide text-ink/70 uppercase">
          Observação para este item
        </label>
        <Textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          maxLength={280}
          placeholder="Ex.: mensagem do cartão, preferência de safra, instrução de embalagem."
          className="min-h-20"
        />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-hairline pt-5">
        <div className="flex items-center rounded-card border border-hairline">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={quantity <= 1}
            className="flex size-10 items-center justify-center text-ink/70 transition-colors hover:text-accent disabled:opacity-35"
            aria-label="Diminuir quantidade"
          >
            <Minus size={15} strokeWidth={1.75} />
          </button>
          <span className="w-9 text-center text-sm font-medium tabular-nums">{quantity}</span>
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
            disabled={quantity >= maxQuantity}
            className="flex size-10 items-center justify-center text-ink/70 transition-colors hover:text-accent disabled:opacity-35"
            aria-label="Aumentar quantidade"
          >
            <Plus size={15} strokeWidth={1.75} />
          </button>
        </div>

        <Button size="lg" className="flex-1" onClick={submit}>
          <ShoppingBag size={16} strokeWidth={1.75} />
          Adicionar · {money(unitPrice * quantity)}
        </Button>
      </div>

      {product.track_stock && product.stock > 0 && product.stock <= 5 ? (
        <p className="mt-3 text-xs text-amber-300/85">
          Restam {product.stock} {product.stock === 1 ? 'unidade' : 'unidades'} em estoque.
        </p>
      ) : null}
    </Modal>
  );
}
