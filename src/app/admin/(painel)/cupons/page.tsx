import { CouponsManager } from '@/components/admin/managers';
import { Notice } from '@/components/ui';
import { listCoupons } from '@/lib/admin-data';
import { requireFullAccess } from '@/lib/session';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export default async function CouponsPage() {
  await requireFullAccess();

  const [coupons, settings] = await Promise.all([listCoupons(), getSettings()]);

  return (
    <>
      {!settings.coupons_enabled ? (
        <Notice tone="warning" className="mb-6">
          O campo de cupom está desligado no site. Os cupons abaixo continuam cadastrados, mas o
          cliente não consegue aplicá-los até você reativar o recurso em Configurações.
        </Notice>
      ) : null}

      <CouponsManager coupons={coupons} />
    </>
  );
}
