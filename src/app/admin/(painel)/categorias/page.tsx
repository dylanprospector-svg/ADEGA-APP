import { CategoriesManager } from '@/components/admin/managers';
import { listCategories, listProducts } from '@/lib/admin-data';
import { requireFullAccess } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function CategoriesPage() {
  await requireFullAccess();

  const [categories, products] = await Promise.all([listCategories(), listProducts()]);

  // Contagem por categoria: mostra de imediato quais seções estão vazias.
  const productCounts: Record<string, number> = {};
  for (const product of products) {
    if (!product.category_id) continue;
    productCounts[product.category_id] = (productCounts[product.category_id] ?? 0) + 1;
  }

  return <CategoriesManager categories={categories} productCounts={productCounts} />;
}
