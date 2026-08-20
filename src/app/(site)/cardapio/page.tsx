import type { Metadata } from 'next';
import { MenuBrowser } from '@/components/MenuBrowser';
import { Notice } from '@/components/ui';
import { AlertTriangle } from 'lucide-react';
import { getCatalog } from '@/lib/catalog';
import { storeStatus } from '@/lib/hours';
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
  const [settings, catalog] = await Promise.all([getSettings(), getCatalog()]);
  const status = storeStatus(settings);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-6 sm:pt-14">
      <header className="mb-8">
        <p className="eyebrow-pill">Cardápio</p>
        <h1 className="mt-4 font-display text-4xl leading-tight text-balance sm:text-5xl">
          Nossa seleção completa
        </h1>
        <div className="rule-accent mt-6 w-24" />
        <p className="mt-6 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          Todos os rótulos com origem, uva, teor alcoólico e sugestão de harmonização. Preço e
          disponibilidade atualizados conforme o estoque da loja.
        </p>
      </header>

      {!status.isOpen ? (
        <Notice
          tone="warning"
          icon={<AlertTriangle size={17} strokeWidth={1.5} />}
          className="mb-6"
        >
          {settings.closed_message} Você pode montar o pedido agora — ele será atendido na
          reabertura.
        </Notice>
      ) : null}

      <MenuBrowser catalog={catalog} />
    </div>
  );
}
