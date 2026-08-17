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
import { ProductCard } from './ProductCard';
import { ProductModal } from './ProductModal';
import { Reveal } from './Reveal';
import { EmptyState, Input, cn } from './ui';

/** Ícones disponíveis para categorias (campo `icon` da tabela categories). */
const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Wine: Wine,
  Beer: Beer,
  Martini: Martini,
  GlassWater: GlassWater,
  Grape: Grape,
  Gift: Gift,
  Package: Package,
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
      // A faixa estreita no topo evita que a seção seguinte "roube" o destaque.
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
        icon={<Wine size={30} strokeWidth={1.25} />}
        title="Cardápio em preparação"
        description="Nenhum produto disponível neste momento. Cadastre produtos no painel administrativo para que apareçam aqui."
      />
    );
  }

  return (
    <>
      {/* Busca + navegação de categorias, fixas abaixo do cabeçalho. */}
      <div className="sticky top-16 z-40 -mx-4 border-b border-hairline bg-base/93 px-4 py-3 backdrop-blur-lg sm:top-20 sm:-mx-6 sm:px-6">
        <div className="relative mx-auto max-w-md">
          <Search
            size={15}
            strokeWidth={1.5}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-accent/60"
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por rótulo, uva, país ou harmonização"
            aria-label="Buscar no cardápio"
            className="pl-9"
          />
          {searching ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpar busca"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-card p-1 text-ink/50 transition-colors hover:text-ink"
            >
              <X size={14} strokeWidth={1.5} />
            </button>
          ) : null}
        </div>

        {!searching ? (
          <div
            ref={navRef}
            className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-0.5"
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
                    'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs tracking-wide whitespace-nowrap transition-colors',
                    isActive
                      ? 'border-accent/60 bg-accent/12 text-accent'
                      : 'border-hairline text-ink/65 hover:border-accent/35 hover:text-ink',
                  )}
                >
                  {Icon ? <Icon size={13} strokeWidth={1.5} /> : null}
                  {category.name}
                </a>
              );
            })}
          </div>
        ) : null}
      </div>

      {searching ? (
        <section className="mt-8">
          <p className="eyebrow mb-5">
            {results.length === 0
              ? 'Nenhum resultado'
              : `${results.length} ${results.length === 1 ? 'resultado' : 'resultados'} para "${query.trim()}"`}
          </p>

          {results.length === 0 ? (
            <EmptyState
              icon={<Search size={28} strokeWidth={1.25} />}
              title="Não encontramos esse rótulo"
              description="Tente buscar pela uva, pelo país de origem ou pelo tipo de bebida."
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((product) => (
                <ProductCard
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
        <div className="space-y-16 pt-12">
          {catalog.map((category) => {
            const Icon = category.icon ? CATEGORY_ICONS[category.icon] : undefined;
            return (
              <section key={category.id} id={`categoria-${category.slug}`} className="scroll-mt-44">
                <Reveal>
                  <header className="mb-7">
                    <div className="flex items-center gap-3">
                      {Icon ? (
                        <Icon size={19} strokeWidth={1.25} className="shrink-0 text-accent" />
                      ) : null}
                      <h2 className="font-display text-2xl leading-none sm:text-3xl">
                        {category.name}
                      </h2>
                      <span className="text-xs text-muted-soft tabular-nums">
                        {category.products.length}
                      </span>
                    </div>
                    {category.description ? (
                      <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-muted">
                        {category.description}
                      </p>
                    ) : null}
                    <div className="rule-gold mt-5" />
                  </header>
                </Reveal>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {category.products.map((product, index) => (
                    <Reveal key={product.id} delay={stagger(index)} as="div">
                      <ProductCard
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
