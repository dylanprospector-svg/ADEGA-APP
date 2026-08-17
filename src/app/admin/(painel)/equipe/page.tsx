import { listStaff } from '@/lib/admin-data';
import { requireOwner } from '@/lib/session';
import { StaffManager } from './StaffManager';

export const dynamic = 'force-dynamic';

export default async function StaffPage() {
  // Somente o dono gerencia contas.
  await requireOwner();

  const staff = await listStaff();

  return <StaffManager staff={staff} />;
}
