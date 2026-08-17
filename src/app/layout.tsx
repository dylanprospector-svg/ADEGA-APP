import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Inter } from 'next/font/google';
import { getSettings } from '@/lib/settings';
import './globals.css';

/** Serifada com personalidade: títulos, números, sensação de rótulo. */
const display = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-brand-display',
  display: 'swap',
});

/** Sans limpa: corpo de texto, formulários, painel. */
const body = Inter({
  subsets: ['latin'],
  variable: '--font-brand-body',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  const title = `${settings.store_name} · ${settings.store_tagline}`;
  const description =
    'Seleção de vinhos, espumantes, cervejas especiais e destilados com entrega e retirada. Venda proibida para menores de 18 anos.';

  return {
    title: { default: title, template: `%s · ${settings.store_name}` },
    description,
    applicationName: settings.store_name,
    openGraph: {
      title,
      description,
      type: 'website',
      siteName: settings.store_name,
    },
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = {
  themeColor: '#0B0B0C',
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();

  // Paleta da loja vinda do banco -> CSS variables consumidas pelo @theme.
  const brandVars = {
    '--brand-base': settings.color_base,
    '--brand-surface': settings.color_surface,
    '--brand-accent': settings.color_accent,
    '--brand-wine': settings.color_wine,
    '--brand-text': settings.color_text,
  } as React.CSSProperties;

  return (
    <html lang="pt-BR" className={`${display.variable} ${body.variable}`} style={brandVars}>
      <body className="min-h-dvh bg-base text-ink antialiased">{children}</body>
    </html>
  );
}
