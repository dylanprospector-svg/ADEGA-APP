'use client';

import { Plus, SlidersHorizontal } from 'lucide-react';
import Image from 'next/image';
import { abvLabel, money, volumeLabel } from '@/lib/format';
import type { CatalogProduct } from '@/lib/types';
import { BottleGlyph } from './BottleGlyph';
import { Badge, cn } from './ui';

export function ProductCard({
  product,
  onSelect,
  onQuickAdd,
}: {
  product: CatalogProduct;
  onSelect: (product: CatalogProduct) => void;
  onQuickAdd: (product: CatalogProduct) => void;
}) {
  const meta = [
    product.origin,
    product.grape,
    abvLabel(product.abv),
    volumeLabel(product.volume_ml),
  ].filter(Boolean);

  const hasOptions = product.options.length > 0;
  const unavailable = !product.in_stock;
  const lowStock =
    product.in_stock && product.track_stock && product.stock <= Math.max(product.min_stock, 1);

  return (
    <article
      className={cn(
        'group surface-panel relative flex h-full flex-col overflow-hidden rounded-card',
        unavailable ? 'opacity-70' : 'hover-lift',
      )}
    >
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="sheen relative aspect-[5/4] w-full overflow-hidden bg-tint text-left"
        aria-label={`Ver detalhes de ${product.name}`}
      >
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.07]"
            unoptimized
          />
        ) : (
          <span className="flex h-full items-center justify-center">
            <BottleGlyph className="h-[78%] transition-transform duration-700 ease-[var(--ease-out-back)] group-hover:-translate-y-1.5 group-hover:scale-105" />
          </span>
        )}

        <span className="absolute top-3 left-3 z-2 flex flex-col items-start gap-1.5">
          {product.promo_label ? (
            <Badge tone="accent" className="bg-accent text-surface shadow-soft">
              {product.promo_label}
            </Badge>
          ) : null}
          {lowStock ? (
            <Badge tone="warning" className="shadow-soft">
              Últimas unidades
            </Badge>
          ) : null}
        </span>

        {unavailable ? (
          <span className="absolute inset-0 z-2 flex items-center justify-center bg-surface/75 backdrop-blur-[2px]">
            <span className="rounded-pill bg-ink/85 px-4 py-2 text-xs font-bold tracking-widest text-surface uppercase">
              Esgotado
            </span>
          </span>
        ) : null}
      </button>

      <div className="flex flex-1 flex-col p-5">
        <button type="button" onClick={() => onSelect(product)} className="text-left">
          <h3 className="font-display text-xl leading-snug text-ink transition-colors duration-300 group-hover:text-accent">
            {product.name}
          </h3>
        </button>

        {meta.length > 0 ? (
          <p className="mt-2 text-xs font-semibold tracking-wide text-accent/85">
            {meta.join(' · ')}
          </p>
        ) : null}

        {product.description ? (
          <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted">
            {product.description}
          </p>
        ) : null}

        <div className="mt-5 flex items-end justify-between gap-3 pt-1">
          <div className="min-w-0">
            {product.list_price ? (
              <p className="text-xs font-medium text-muted-soft line-through">
                {money(product.list_price)}
              </p>
            ) : null}
            <p className="font-display text-3xl leading-none text-ink">
              {money(product.effective_price)}
            </p>
          </div>

          {unavailable ? (
            <span className="text-xs font-semibold text-muted-soft">Indisponível</span>
          ) : (
            <button
              type="button"
              onClick={() => (hasOptions ? onSelect(product) : onQuickAdd(product))}
              aria-label={hasOptions ? `Escolher opções de ${product.name}` : `Adicionar ${product.name}`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-pill bg-accent px-4 py-2.5 text-xs font-bold text-surface shadow-glow transition-all duration-300 ease-[var(--ease-out-back)] hover:scale-105 active:scale-95"
            >
              {hasOptions ? (
                <>
                  <SlidersHorizontal size={13} strokeWidth={2.5} />
                  Escolher
                </>
              ) : (
                <>
                  <Plus size={15} strokeWidth={3} />
                  Adicionar
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
