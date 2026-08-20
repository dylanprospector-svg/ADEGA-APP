import { AlertTriangle } from 'lucide-react';
import type { Metadata } from 'next';
import { MenuBrowser } from '@/components/MenuBrowser';
import { StoreHeaderCard } from '@/components/StoreHeaderCard';
import { Notice } from '@/components/ui';
import { getCatalog } from '@/lib/catalog';
import { getActiveNeighborhoods } from '@/lib/delivery';
import { storeStatus } from '@/lib/hours';
import { getApprovedReviews } from '@/lib/reviews';
import { getSettings } from '@/lib/settings';

export const metadata: Metadata = {
  title: 'Cardápio',
  description:
    'Vinhos tintos, brancos, rosés, espumantes, cervejas especiais e destilados disponíveis para entrega e retirada.',
};

// O cardápio depende de preço e estoque, que mudam a qualquer momento no
// painel. Renderizar sob demanda evita anunciar como disponível algo que
// acabou de esgotar — o custo é uma consulta por visita, irrelevante aqui.
export const dynamic = 'force-dynamic';

export default async function MenuPage() {
  const [settings, catalog, neighborhoods, reviews] = await Promise.all([
    getSettings(),
    getCatalog(),
    getActiveNeighborhoods(),
    getApprovedReviews(50),
  ]);

  const status = storeStatus(settings);

  // O cabeçalho mostra a condição mais barata e mais rápida entre os bairros
  // atendidos; sem bairros cadastrados, vale a taxa padrão.
  const minDeliveryFee =
    neighborhoods.length > 0
      ? Math.min(...neighborhoods.map((n) => n.delivery_fee))
      : settings.default_delivery_fee;

  const minEta =
    neighborhoods.length > 0 ? Math.min(...neighborhoods.map((n) => n.eta_minutes)) : null;

  return (
    <div className="pb-24">
      <StoreHeaderCard
        settings={settings}
        statusLabel={status.label}
        isOpen={status.isOpen}
        rating={reviews.average}
        reviewCount={reviews.total}
        minDeliveryFee={minDeliveryFee}
        minEta={minEta}
      />

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {!status.isOpen ? (
          <Notice
            tone="warning"
            icon={<AlertTriangle size={17} strokeWidth={2.25} />}
            className="mt-8"
          >
            {settings.closed_message} Você pode montar o pedido agora — ele será atendido na
            reabertura.
          </Notice>
        ) : null}

        <MenuBrowser catalog={catalog} />
      </div>
    </div>
  );
}
