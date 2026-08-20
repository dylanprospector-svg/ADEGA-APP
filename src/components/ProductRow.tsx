'use client';

import { Plus, SlidersHorizontal } from 'lucide-react';
import Image from 'next/image';
import { abvLabel, money, volumeLabel } from '@/lib/format';
import type { CatalogProduct } from '@/lib/types';
import { BottleGlyph } from './BottleGlyph';
import { cn } from './ui';

/**
 * Item do cardápio em linha: miniatura à esquerda, informação no meio e o
 * botão de adicionar à direita.
 *
 * Formato escolhido para o cardápio porque cabe muito mais rótulo na tela do
 * que o cartão vertical — o cliente varre a lista sem rolar tanto.
 */
export function ProductRow({
  product,
  onSelect,
  onQuickAdd,
}: {
  product: CatalogProduct;
  onSelect: (product: CatalogProduct) => void;
  onQuickAdd: (product: CatalogProduct) => void;
}) {
  const meta = [product.origin, product.grape, abvLabel(product.abv), volumeLabel(product.volume_ml)]
    .filter(Boolean)
    .join(' · ');

  const hasOptions = product.options.length > 0;
  const unavailable = !product.in_stock;

  return (
    <article
      className={cn(
        'group flex items-center gap-3.5 rounded-card bg-surface p-3 shadow-soft sm:gap-4 sm:p-3.5',
        unavailable ? 'opacity-65' : 'hover-lift',
      )}
    >
      <button
        type="button"
        onClick={() => onSelect(product)}
        aria-label={`Ver detalhes de ${product.name}`}
        className="relative size-20 shrink-0 overflow-hidden rounded-2xl bg-tint sm:size-24"
      >
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            sizes="96px"
            className="object-cover transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-110"
            unoptimized
          />
        ) : (
          <span className="flex size-full items-center justify-center">
            <BottleGlyph className="h-[80%] transition-transform duration-500 ease-[var(--ease-out-back)] group-hover:-translate-y-0.5" />
          </span>
        )}

        {unavailable ? (
          <span className="absolute inset-0 flex items-center justify-center bg-surface/75 text-[0.5625rem] font-bold tracking-wider text-ink/70 uppercase backdrop-blur-[1px]">
            Esgotado
          </span>
        ) : null}
      </button>

      <button
        type="button"
        onClick={() => onSelect(product)}
        className="min-w-0 flex-1 text-left"
      >
        <h3 className="truncate font-display text-base leading-snug font-bold text-ink transition-colors group-hover:text-accent sm:text-lg">
          {product.name}
        </h3>

        {meta ? (
          <p className="mt-0.5 truncate text-[0.6875rem] font-semibold text-muted-soft">{meta}</p>
        ) : null}

        <p className="mt-1.5 flex flex-wrap items-baseline gap-2">
          {product.list_price ? (
            <span className="text-xs font-medium text-muted-soft line-through">
              {money(product.list_price)}
            </span>
          ) : null}
          <span className="font-display text-lg leading-none font-bold text-accent sm:text-xl">
            {money(product.effective_price)}
          </span>
        </p>
      </button>

      {unavailable ? (
        <span className="shrink-0 px-2 text-[0.625rem] font-bold text-muted-soft uppercase">
          Indisponível
        </span>
      ) : (
        <button
          type="button"
          onClick={() => (hasOptions ? onSelect(product) : onQuickAdd(product))}
          aria-label={
            hasOptions ? `Escolher opções de ${product.name}` : `Adicionar ${product.name}`
          }
          className="inline-flex shrink-0 items-center gap-1.5 self-center rounded-pill bg-accent px-3.5 py-2.5 text-xs font-bold text-surface shadow-glow transition-transform duration-300 ease-[var(--ease-out-back)] hover:scale-105 active:scale-95 sm:px-4"
        >
          {hasOptions ? (
            <SlidersHorizontal size={13} strokeWidth={2.5} />
          ) : (
            <Plus size={15} strokeWidth={3} />
          )}
          <span className="max-sm:sr-only">{hasOptions ? 'Escolher' : 'Adicionar'}</span>
        </button>
      )}
    </article>
  );
}
