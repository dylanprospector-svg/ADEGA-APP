import type { Metadata } from 'next';
import { getActiveNeighborhoods } from '@/lib/delivery';
import { getSettings } from '@/lib/settings';
import { CheckoutForm } from './CheckoutForm';

export const metadata: Metadata = {
  title: 'Finalizar pedido',
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const [settings, neighborhoods] = await Promise.all([
    getSettings(),
    getActiveNeighborhoods(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-6 sm:pt-14">
      <header className="mb-8">
        <p className="eyebrow-pill">Checkout</p>
        <h1 className="mt-4 font-display text-4xl leading-tight sm:text-5xl">Finalizar pedido</h1>
        <div className="rule-accent mt-6 w-24" />
      </header>

      <CheckoutForm settings={settings} neighborhoods={neighborhoods} />
    </div>
  );
}
