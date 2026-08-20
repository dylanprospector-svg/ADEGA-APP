'use client';

import {
  Beer,
  Gift,
  GlassWater,
  Grape,
  Martini,
  Package,
  Search,
  Wine,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { stagger } from '@/lib/motion';
import { foldAccents } from '@/lib/text';
import type { CatalogCategory, CatalogProduct } from '@/lib/types';
import { useCart } from './CartProvider';
import { ProductModal } from './ProductModal';
import { ProductRow } from './ProductRow';
import { PromoRail } from './PromoRail';
import { Reveal } from './Reveal';
import { EmptyState, Input, cn } from './ui';

/** Ícones disponíveis para categorias (campo `icon` da tabela categories). */
const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Wine,
  Beer,
  Martini,
  GlassWater,
  Grape,
  Gift,
  Package,
};

function matches(product: CatalogProduct, query: string): boolean {
  const haystack = foldAccents(
    [product.name, product.description, product.origin, product.grape, product.pairing]
      .filter(Boolean)
      .join(' '),
  );
  // Todos os termos precisam aparecer: "malbec argentina" funciona.
  return foldAccents(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => haystack.includes(term));
}

export function MenuBrowser({ catalog }: { catalog: CatalogCategory[] }) {
  const { add } = useCart();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<CatalogProduct | null>(null);
  const [activeSlug, setActiveSlug] = useState<string>(catalog[0]?.slug ?? '');
  const navRef = useRef<HTMLDivElement>(null);

  const searching = query.trim().length > 0;

  const results = useMemo(() => {
    if (!searching) return [];
    return catalog
      .flatMap((category) => category.products)
      .filter((product) => matches(product, query));
  }, [catalog, query, searching]);

  /** Rótulos com preço reduzido, para a tira de promoções. */
  const promos = useMemo(
    () =>
      catalog
        .flatMap((category) => category.products)
        .filter((product) => product.in_stock && product.list_price != null)
        .slice(0, 6),
    [catalog],
  );

  // Scroll spy: destaca a categoria visível na navegação por âncora.
  useEffect(() => {
    if (searching || catalog.length === 0) return;

    const sections = catalog
      .map((category) => document.getElementById(`categoria-${category.slug}`))
      .filter((el): el is HTMLElement => el !== null);

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActiveSlug(visible.target.id.replace('categoria-', ''));
      },
      // A faixa estreita no topo evita que a seção seguinte roube o destaque.
      { rootMargin: '-30% 0px -60% 0px', threshold: 0 },
    );

    for (const section of sections) observer.observe(section);
    return () => observer.disconnect();
  }, [catalog, searching]);

  // Mantém o item ativo visível na barra rolável do mobile.
  useEffect(() => {
    if (!activeSlug || !navRef.current) return;
    const chip = navRef.current.querySelector<HTMLElement>(`[data-slug="${activeSlug}"]`);
    chip?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [activeSlug]);

  function quickAdd(product: CatalogProduct) {
    add({
      product_id: product.id,
      name: product.name,
      image_url: product.image_url,
      unit_price: product.effective_price,
      base_price: product.effective_price,
      quantity: 1,
      options: [],
      notes: null,
    });
  }

  if (catalog.length === 0) {
    return (
      <EmptyState
        icon={<Wine size={30} strokeWidth={2} />}
        title="Cardápio em preparação"
        description="Nenhum produto disponível neste momento. Cadastre produtos no painel administrativo para que apareçam aqui."
      />
    );
  }

  return (
    <>
      {!searching ? (
        <PromoRail products={promos} onSelect={setSelected} onQuickAdd={quickAdd} />
      ) : null}

      {/* --- Busca e categorias, fixas abaixo do cabeçalho ------------------ */}
      <div className="sticky top-16 z-40 -mx-4 mt-8 bg-base/90 px-4 py-4 backdrop-blur-xl sm:top-20 sm:-mx-6 sm:px-6">
        <div className="relative mx-auto max-w-2xl">
          <Search
            size={17}
            strokeWidth={2.25}
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-accent"
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar no cardápio"
            aria-label="Buscar no cardápio"
            className="rounded-pill bg-surface pl-11 shadow-soft"
          />
          {searching ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpar busca"
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-pill p-1.5 text-ink/45 transition-colors hover:bg-ink/6 hover:text-ink"
            >
              <X size={15} strokeWidth={2.25} />
            </button>
          ) : null}
        </div>

        {!searching ? (
          <div
            ref={navRef}
            className="no-scrollbar mx-auto mt-3.5 flex w-fit max-w-full gap-2 overflow-x-auto pb-1"
            role="navigation"
            aria-label="Categorias"
          >
            {catalog.map((category) => {
              const Icon = category.icon ? CATEGORY_ICONS[category.icon] : undefined;
              const isActive = activeSlug === category.slug;
              return (
                <a
                  key={category.slug}
                  href={`#categoria-${category.slug}`}
                  data-slug={category.slug}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-2 rounded-pill px-4 py-2.5 text-sm font-bold whitespace-nowrap',
                    'transition-all duration-400 ease-[var(--ease-out-back)]',
                    isActive
                      ? 'scale-105 bg-accent text-surface shadow-glow'
                      : 'bg-surface text-ink/65 shadow-soft hover:scale-105 hover:text-accent',
                  )}
                >
                  {Icon ? <Icon size={15} strokeWidth={2.25} /> : null}
                  {category.name}
                </a>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* --- Resultados da busca ------------------------------------------- */}
      {searching ? (
        <section className="mt-6">
          <p className="mb-4 text-sm font-bold text-muted">
            {results.length === 0
              ? 'Nenhum resultado'
              : `${results.length} ${results.length === 1 ? 'resultado' : 'resultados'} para "${query.trim()}"`}
          </p>

          {results.length === 0 ? (
            <EmptyState
              icon={<Search size={28} strokeWidth={2} />}
              title="Não encontramos esse rótulo"
              description="Tente buscar pela uva, pelo país de origem ou pelo tipo de bebida."
            />
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              {results.map((product) => (
                <ProductRow
                  key={product.id}
                  product={product}
                  onSelect={setSelected}
                  onQuickAdd={quickAdd}
                />
              ))}
            </div>
          )}
        </section>
      ) : (
        /* --- Cardápio por categoria -------------------------------------- */
        <div className="mt-4 space-y-10">
          {catalog.map((category) => {
            const Icon = category.icon ? CATEGORY_ICONS[category.icon] : Wine;

            return (
              <section key={category.id} id={`categoria-${category.slug}`} className="scroll-mt-44">
                <header className="mb-4 flex items-center gap-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent/12 text-accent">
                    <Icon size={17} strokeWidth={2.5} />
                  </span>
                  <h2 className="font-display text-xl leading-none font-bold sm:text-2xl">
                    {category.name}
                  </h2>
                  <span className="rounded-pill bg-ink/8 px-2.5 py-1 text-[0.6875rem] font-bold text-muted-soft">
                    {category.products.length}
                  </span>
                </header>

                {category.description ? (
                  <p className="mb-4 max-w-2xl text-sm leading-relaxed text-muted">
                    {category.description}
                  </p>
                ) : null}

                <div className="grid gap-3 lg:grid-cols-2">
                  {category.products.map((product, index) => (
                    <Reveal key={product.id} variant="up" delay={stagger(index, 45, 240)}>
                      <ProductRow
                        product={product}
                        onSelect={setSelected}
                        onQuickAdd={quickAdd}
                      />
                    </Reveal>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <ProductModal product={selected} onClose={() => setSelected(null)} />
    </>
  );
}
