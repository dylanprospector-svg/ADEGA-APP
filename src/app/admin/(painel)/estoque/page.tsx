import { listProducts, listStockMovements } from '@/lib/admin-data';
import { hasFullAccess } from '@/lib/auth';
import { requireSession } from '@/lib/session';
import { StockManager } from './StockManager';

export const dynamic = 'force-dynamic';

export default async function StockPage() {
  // Única página do painel aberta ao nível restrito (repositor).
  const session = await requireSession();

  const [products, movements] = await Promise.all([listProducts(), listStockMovements(50)]);

  return (
    <StockManager
      products={products}
      movements={movements}
      restricted={!hasFullAccess(session.role)}
    />
  );
}
