import { AgeGate } from '@/components/AgeGate';
import { CartDrawer } from '@/components/CartDrawer';
import { CartProvider } from '@/components/CartProvider';
import { PromoBanner } from '@/components/PromoBanner';
import { ScrollProgress } from '@/components/motion';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { storeStatus } from '@/lib/hours';
import { getSettings } from '@/lib/settings';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  const status = storeStatus(settings);

  return (
    <CartProvider>
      <ScrollProgress />

      {settings.age_gate_enabled ? (
        <AgeGate storeName={settings.store_name} responsibleNotice={settings.responsible_notice} />
      ) : null}

      {settings.banner_enabled && settings.banner_text ? (
        <PromoBanner text={settings.banner_text} coupon={settings.banner_coupon} />
      ) : null}

      <SiteHeader
        storeName={settings.store_name}
        tagline={settings.store_tagline}
        logoUrl={settings.logo_url}
        statusLabel={status.label}
        isOpen={status.isOpen}
      />

      <main className="min-h-[60vh]">{children}</main>

      <SiteFooter settings={settings} />

      <CartDrawer minOrderValue={settings.min_order_value} />
    </CartProvider>
  );
}
