import { listNeighborhoods, listProducts } from '@/lib/admin-data';
import { requireFullAccess } from '@/lib/session';
import { getSettings } from '@/lib/settings';
import { PdvTerminal } from './PdvTerminal';

export const dynamic = 'force-dynamic';

export default async function PdvPage() {
  await requireFullAccess();

  const [products, neighborhoods, settings] = await Promise.all([
    listProducts(),
    listNeighborhoods(),
    getSettings(),
  ]);

  return (
    <PdvTerminal
      products={products}
      neighborhoods={neighborhoods.filter((neighborhood) => neighborhood.is_active)}
      settings={settings}
    />
  );
}
