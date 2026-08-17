import { PageHeading } from '@/components/ui';
import { requireFullAccess } from '@/lib/session';
import { getSettings } from '@/lib/settings';
import { SettingsForm } from './SettingsForm';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  await requireFullAccess();

  const settings = await getSettings();

  return (
    <>
      <PageHeading
        title="Configurações"
        description="Marca, cores, contatos, horários e liga/desliga de recursos do site."
      />
      <SettingsForm settings={settings} />
    </>
  );
}
