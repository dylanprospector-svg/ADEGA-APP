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
        'group surface-panel relative flex flex-col overflow-hidden rounded-card transition-all duration-300',
        unavailable
          ? 'opacity-65'
          : 'hover:-translate-y-0.5 hover:border-accent/35 hover:shadow-xl hover:shadow-black/40',
      )}
    >
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="relative aspect-4/3 w-full overflow-hidden bg-black/35 text-left"
        aria-label={`Ver detalhes de ${product.name}`}
      >
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            unoptimized
          />
        ) : (
          <span className="flex h-full items-center justify-center">
            <BottleGlyph className="h-4/5 text-accent/28 transition-colors duration-500 group-hover:text-accent/45" />
          </span>
        )}

        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />

        <span className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
          {product.promo_label ? <Badge tone="accent">{product.promo_label}</Badge> : null}
          {lowStock ? <Badge tone="warning">Últimas unidades</Badge> : null}
        </span>

        {unavailable ? (
          <span className="absolute inset-0 flex items-center justify-center bg-base/72">
            <span className="rounded-card border border-hairline bg-base/85 px-3 py-1.5 text-xs font-medium tracking-[0.16em] text-ink/80 uppercase">
              Esgotado
            </span>
          </span>
        ) : null}
      </button>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <button type="button" onClick={() => onSelect(product)} className="text-left">
          <h3 className="font-display text-lg leading-snug text-ink transition-colors group-hover:text-accent">
            {product.name}
          </h3>
        </button>

        {meta.length > 0 ? (
          <p className="mt-1.5 text-[0.6875rem] tracking-[0.08em] text-accent/65 uppercase">
            {meta.join(' · ')}
          </p>
        ) : null}

        {product.description ? (
          <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-muted">
            {product.description}
          </p>
        ) : null}

        <div className="mt-4 flex items-end justify-between gap-3 pt-1">
          <div className="min-w-0">
            {product.list_price ? (
              <p className="text-xs text-muted-soft line-through">{money(product.list_price)}</p>
            ) : null}
            <p className="font-display text-2xl leading-none text-accent">
              {money(product.effective_price)}
            </p>
          </div>

          {unavailable ? (
            <span className="text-xs tracking-wide text-muted-soft">Indisponível</span>
          ) : (
            <button
              type="button"
              onClick={() => (hasOptions ? onSelect(product) : onQuickAdd(product))}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-card border border-accent/40 px-3 py-2 text-xs font-medium tracking-wide text-accent transition-colors hover:bg-accent hover:text-base"
            >
              {hasOptions ? (
                <>
                  <SlidersHorizontal size={13} strokeWidth={1.75} />
                  Escolher
                </>
              ) : (
                <>
                  <Plus size={14} strokeWidth={2} />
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
