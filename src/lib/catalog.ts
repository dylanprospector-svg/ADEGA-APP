import 'server-only';
import { cache } from 'react';
import { DEMO_CATALOG } from './demo-catalog';
import { supabaseAdmin, supabasePublic } from './supabase';
import type {
  CatalogCategory,
  CatalogProduct,
  Category,
  Product,
  ProductOption,
  ProductOptionItem,
  Promotion,
} from './types';

/** Aplica promoção ativa e resolve estoque para a vitrine. */
export function resolveProduct(
  product: Product,
  options: ProductOption[],
  promotion: Promotion | null,
): CatalogProduct {
  const price = Number(product.price);
  const compareAt =
    product.compare_at_price != null ? Number(product.compare_at_price) : null;

  let effective = price;
  let listPrice = compareAt && compareAt > price ? compareAt : null;
  let promoLabel: string | null = listPrice ? 'Oferta' : null;

  if (promotion && Number(promotion.promo_price) < price) {
    effective = Number(promotion.promo_price);
    listPrice = price;
    promoLabel = promotion.label ?? 'Promoção';
  }

  const inStock =
    product.is_available && (!product.track_stock || Number(product.stock) > 0);

  return {
    ...product,
    price,
    compare_at_price: compareAt,
    stock: Number(product.stock),
    options,
    effective_price: effective,
    list_price: listPrice,
    promo_label: promoLabel,
    in_stock: inStock,
  };
}

function activePromotion(promotions: Promotion[], now: Date): Promotion | null {
  const valid = promotions.filter(
    (p) =>
      p.is_active &&
      new Date(p.starts_at) <= now &&
      (!p.ends_at || new Date(p.ends_at) >= now),
  );
  if (valid.length === 0) return null;
  // Melhor oferta para o cliente.
  return valid.reduce((best, p) =>
    Number(p.promo_price) < Number(best.promo_price) ? p : best,
  );
}

/**
 * Catálogo público completo, agrupado por categoria.
 * Cai no catálogo de demonstração se o Supabase não estiver configurado.
 */
export const getCatalog = cache(async (): Promise<CatalogCategory[]> => {
  const client = supabaseAdmin() ?? supabasePublic();
  if (!client) return DEMO_CATALOG;

  const [categoriesRes, productsRes, optionsRes, itemsRes, promotionsRes] =
    await Promise.all([
      client.from('categories').select('*').eq('is_active', true).order('sort_order'),
      client.from('products').select('*').order('sort_order').order('name'),
      client.from('product_options').select('*').order('sort_order'),
      client.from('product_option_items').select('*').order('sort_order'),
      client.from('promotions').select('*').eq('is_active', true),
    ]);

  if (categoriesRes.error || productsRes.error) return DEMO_CATALOG;

  const categories = (categoriesRes.data ?? []) as Category[];
  const products = (productsRes.data ?? []) as Product[];
  const optionRows = (optionsRes.data ?? []) as Omit<ProductOption, 'items'>[];
  const itemRows = (itemsRes.data ?? []) as ProductOptionItem[];
  const promotions = (promotionsRes.data ?? []) as Promotion[];

  const itemsByOption = new Map<string, ProductOptionItem[]>();
  for (const item of itemRows) {
    if (!item.is_available) continue;
    const list = itemsByOption.get(item.option_id) ?? [];
    list.push({ ...item, price_delta: Number(item.price_delta) });
    itemsByOption.set(item.option_id, list);
  }

  const optionsByProduct = new Map<string, ProductOption[]>();
  for (const option of optionRows) {
    const list = optionsByProduct.get(option.product_id) ?? [];
    list.push({ ...option, items: itemsByOption.get(option.id) ?? [] });
    optionsByProduct.set(option.product_id, list);
  }

  const promotionsByProduct = new Map<string, Promotion[]>();
  for (const promo of promotions) {
    const list = promotionsByProduct.get(promo.product_id) ?? [];
    list.push(promo);
    promotionsByProduct.set(promo.product_id, list);
  }

  const now = new Date();
  const resolved = products.map((product) =>
    resolveProduct(
      product,
      (optionsByProduct.get(product.id) ?? []).filter((o) => o.items.length > 0),
      activePromotion(promotionsByProduct.get(product.id) ?? [], now),
    ),
  );

  const grouped = categories.map<CatalogCategory>((category) => ({
    ...category,
    products: resolved.filter((p) => p.category_id === category.id),
  }));

  // Categorias vazias não aparecem no cardápio.
  return grouped.filter((category) => category.products.length > 0);
});

/** Destaques para a landing page. */
export async function getFeatured(limit = 6): Promise<CatalogProduct[]> {
  const catalog = await getCatalog();
  const all = catalog.flatMap((category) => category.products);
  const featured = all.filter((p) => p.is_featured && p.in_stock);
  const pool = featured.length >= 3 ? featured : all.filter((p) => p.in_stock);
  return pool.slice(0, limit);
}

export async function findCatalogProduct(id: string): Promise<CatalogProduct | null> {
  const catalog = await getCatalog();
  for (const category of catalog) {
    const found = category.products.find((p) => p.id === id);
    if (found) return found;
  }
  return null;
}
