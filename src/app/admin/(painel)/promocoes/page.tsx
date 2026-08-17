import { PromotionsManager } from '@/components/admin/managers';
import { listProducts, listPromotions } from '@/lib/admin-data';
import { requireFullAccess } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function PromotionsPage() {
  await requireFullAccess();

  const [promotions, products] = await Promise.all([listPromotions(), listProducts()]);

  return <PromotionsManager promotions={promotions} products={products} />;
}
