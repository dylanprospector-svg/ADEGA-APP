'use client';

import { useState } from 'react';
import { stagger } from '@/lib/motion';
import type { CatalogProduct } from '@/lib/types';
import { useCart } from './CartProvider';
import { ProductCard } from './ProductCard';
import { ProductModal } from './ProductModal';
import { Reveal } from './Reveal';
import { cn } from './ui';

/**
 * Grade de produtos com modal de detalhe e entrada animada.
 * Usada na landing (destaques); o cardápio tem sua própria navegação.
 */
export function ProductGrid({
  products,
  className,
  animate = true,
}: {
  products: CatalogProduct[];
  className?: string;
  animate?: boolean;
}) {
  const { add } = useCart();
  const [selected, setSelected] = useState<CatalogProduct | null>(null);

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

  return (
    <>
      <div className={cn('grid gap-5 sm:grid-cols-2 lg:grid-cols-3', className)}>
        {products.map((product, index) =>
          animate ? (
            <Reveal key={product.id} delay={stagger(index)}>
              <ProductCard product={product} onSelect={setSelected} onQuickAdd={quickAdd} />
            </Reveal>
          ) : (
            <ProductCard
              key={product.id}
              product={product}
              onSelect={setSelected}
              onQuickAdd={quickAdd}
            />
          ),
        )}
      </div>

      <ProductModal product={selected} onClose={() => setSelected(null)} />
    </>
  );
}
