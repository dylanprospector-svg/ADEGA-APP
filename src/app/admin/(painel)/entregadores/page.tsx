import { CouriersManager } from '@/components/admin/managers';
import { listCouriers } from '@/lib/admin-data';
import { requireFullAccess } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function CouriersPage() {
  await requireFullAccess();

  const couriers = await listCouriers();

  return <CouriersManager couriers={couriers} />;
}
