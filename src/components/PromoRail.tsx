'use client';

import { BadgePercent } from 'lucide-react';
import Image from 'next/image';
import { money } from '@/lib/format';
import type { CatalogProduct } from '@/lib/types';
import { BottleGlyph } from './BottleGlyph';

/**
 * "Promoções do dia": tira horizontal com os rótulos que estão com preço
 * reduzido. Rola de lado no celular e vira grade no desktop.
 */
export function PromoRail({
  products,
  onSelect,
  onQuickAdd,
}: {
  products: CatalogProduct[];
  onSelect: (product: CatalogProduct) => void;
  onQuickAdd: (product: CatalogProduct) => void;
}) {
  if (products.length === 0) return null;

  return (
    <section className="mt-8">
      <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-bold sm:text-2xl">
        <span className="flex size-8 items-center justify-center rounded-full bg-accent/12 text-accent">
          <BadgePercent size={17} strokeWidth={2.5} />
        </span>
        Promoções do dia
      </h2>

      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
        {products.map((product) => {
          const saving =
            product.list_price != null ? product.list_price - product.effective_price : 0;

          return (
            <article
              key={product.id}
              className="hover-lift group flex w-64 shrink-0 snap-start flex-col overflow-hidden rounded-card bg-surface shadow-soft sm:w-auto"
            >
              <button
                type="button"
                onClick={() => onSelect(product)}
                aria-label={`Ver detalhes de ${product.name}`}
                className="relative aspect-[16/10] w-full overflow-hidden bg-tint"
              >
                {product.image_url ? (
                  <Image
                    src={product.image_url}
                    alt={product.name}
                    fill
                    sizes="256px"
                    className="object-cover transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-110"
                    unoptimized
                  />
                ) : (
                  <span className="flex size-full items-center justify-center">
                    <BottleGlyph className="h-[85%]" />
                  </span>
                )}

                {saving > 0 ? (
                  <span className="animate-pop-in absolute top-2.5 left-2.5 rounded-pill bg-accent px-2.5 py-1 text-[0.625rem] font-bold text-surface shadow-soft">
                    Economize {money(saving)}
                  </span>
                ) : null}
              </button>

              <div className="flex flex-1 flex-col p-4">
                <button type="button" onClick={() => onSelect(product)} className="text-left">
                  <h3 className="truncate font-display text-lg leading-snug font-bold text-ink transition-colors group-hover:text-accent">
                    {product.name}
                  </h3>
                </button>

                {product.description ? (
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                    {product.description}
                  </p>
                ) : null}

                <p className="mt-3 flex items-baseline gap-2">
                  {product.list_price ? (
                    <span className="text-xs font-medium text-muted-soft line-through">
                      {money(product.list_price)}
                    </span>
                  ) : null}
                  <span className="font-display text-2xl leading-none font-bold text-accent">
                    {money(product.effective_price)}
                  </span>
                </p>

                <button
                  type="button"
                  onClick={() =>
                    product.options.length > 0 ? onSelect(product) : onQuickAdd(product)
                  }
                  className="sheen mt-4 w-full rounded-pill bg-gradient-to-r from-accent to-wine py-2.5 text-sm font-bold text-white shadow-glow transition-transform duration-300 ease-[var(--ease-out-back)] hover:scale-[1.03] active:scale-95"
                >
                  {product.options.length > 0 ? 'Escolher' : 'Quero!'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
