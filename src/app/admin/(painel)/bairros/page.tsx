import { NeighborhoodsManager } from '@/components/admin/managers';
import { listNeighborhoods } from '@/lib/admin-data';
import { requireFullAccess } from '@/lib/session';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export default async function NeighborhoodsPage() {
  await requireFullAccess();

  const [neighborhoods, settings] = await Promise.all([listNeighborhoods(), getSettings()]);

  return (
    <NeighborhoodsManager
      neighborhoods={neighborhoods}
      defaultFee={settings.default_delivery_fee}
    />
  );
}
