import type { Metadata, Viewport } from 'next';
import { Fraunces, Plus_Jakarta_Sans } from 'next/font/google';
import { isDarkColor } from '@/lib/color';
import { getSettings } from '@/lib/settings';
import './globals.css';

/**
 * Serifada macia e encorpada. Os eixos SOFT e WONK arredondam as terminações e
 * dão um leve desalinho proposital — tem personalidade artesanal, sem a
 * frieza de uma serifada clássica fina.
 */
const display = Fraunces({
  subsets: ['latin'],
  axes: ['SOFT', 'WONK', 'opsz'],
  variable: '--font-brand-display',
  display: 'swap',
});

/** Sans geométrica e calorosa: corpo de texto, formulários e painel. */
const body = Plus_Jakarta_Sans({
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

  // O tema segue a cor de fundo escolhida no painel. Bordas, sombras, chips de
  // status e o color-scheme nativo se ajustam a partir deste atributo.
  const theme = isDarkColor(settings.color_base) ? 'dark' : 'light';

  return (
    <html
      lang="pt-BR"
      data-theme={theme}
      className={`${display.variable} ${body.variable}`}
      style={brandVars}
    >
      <body className="min-h-dvh bg-base text-ink antialiased">{children}</body>
    </html>
  );
}
