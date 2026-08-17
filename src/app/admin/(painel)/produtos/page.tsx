import { listCategories, listProducts } from '@/lib/admin-data';
import { requireFullAccess } from '@/lib/session';
import { ProductsManager } from './ProductsManager';

export const dynamic = 'force-dynamic';

export default async function ProductsPage() {
  await requireFullAccess();

  const [products, categories] = await Promise.all([listProducts(), listCategories()]);

  return <ProductsManager products={products} categories={categories} />;
}
