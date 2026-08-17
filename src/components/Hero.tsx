import { ArrowRight, Clock, MapPin, Truck } from 'lucide-react';
import Link from 'next/link';
import type { HeroAsset } from '@/lib/hero-asset';
import { money } from '@/lib/format';
import { buttonClass } from './ui';

/**
 * Composição de garrafas em SVG usada quando a loja ainda não colocou foto ou
 * vídeo em /public. Luz vinda de cima, silhuetas em vidro escuro — a ideia é
 * parecer vitrine iluminada, não placeholder.
 */
function BottleShelf() {
  const bottles = [
    { x: 60, scale: 0.86, opacity: 0.5 },
    { x: 168, scale: 1.06, opacity: 0.78 },
    { x: 286, scale: 1.22, opacity: 1 },
    { x: 410, scale: 1.02, opacity: 0.72 },
    { x: 520, scale: 0.82, opacity: 0.44 },
  ];

  return (
    <svg
      viewBox="0 0 600 460"
      aria-hidden="true"
      className="h-full w-full"
      preserveAspectRatio="xMidYMax slice"
    >
      <defs>
        <linearGradient id="hero-glass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.05" />
          <stop offset="42%" stopColor="var(--color-accent)" stopOpacity="0.3" />
          <stop offset="58%" stopColor="var(--color-ink)" stopOpacity="0.16" />
          <stop offset="100%" stopColor="var(--color-wine)" stopOpacity="0.34" />
        </linearGradient>
        <linearGradient id="hero-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.3" />
          <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="hero-pool" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.32" />
          <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* feixe de luz sobre a prateleira */}
      <path d="M230 0h140l90 300H140Z" fill="url(#hero-beam)" />

      {bottles.map((bottle) => (
        <g
          key={bottle.x}
          transform={`translate(${bottle.x} ${430 - 300 * bottle.scale}) scale(${bottle.scale})`}
          opacity={bottle.opacity}
        >
          <path
            d="M26 0h20v54c0 10 5 15 11 22 7 9 11 20 11 33v170a12 12 0 0 1-12 12H16a12 12 0 0 1-12-12V109c0-13 4-24 11-33 6-7 11-12 11-22V0Z"
            fill="url(#hero-glass)"
            stroke="var(--color-accent)"
            strokeOpacity="0.42"
            strokeWidth="1.1"
          />
          <rect
            x="7"
            y="150"
            width="58"
            height="72"
            rx="2"
            fill="var(--color-ink)"
            fillOpacity="0.06"
            stroke="var(--color-accent)"
            strokeOpacity="0.3"
            strokeWidth="0.8"
          />
          {/* reflexo vertical no vidro */}
          <path d="M18 30v250" stroke="var(--color-ink)" strokeOpacity="0.2" strokeWidth="1.6" />
        </g>
      ))}

      {/* poça de luz na bancada */}
      <ellipse cx="300" cy="432" rx="270" ry="26" fill="url(#hero-pool)" />
      <path d="M0 432h600" stroke="var(--color-accent)" strokeOpacity="0.24" strokeWidth="1" />
    </svg>
  );
}

export function Hero({
  storeName,
  tagline,
  asset,
  statusLabel,
  isOpen,
  deliveryFee,
  minOrder,
  addressLine,
}: {
  storeName: string;
  tagline: string;
  asset: HeroAsset;
  statusLabel: string;
  isOpen: boolean;
  deliveryFee: number;
  minOrder: number;
  addressLine: string | null;
}) {
  return (
    <section className="relative flex min-h-[86svh] items-center overflow-hidden border-b border-hairline">
      {/* Camada de fundo: vídeo, foto ou ilustração. */}
      <div className="absolute inset-0" aria-hidden="true">
        {asset.kind === 'video' ? (
          <video
            className="size-full object-cover"
            src={asset.src}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
          />
        ) : asset.kind === 'image' ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={asset.src} alt="" className="size-full object-cover" />
        ) : (
          <div className="absolute inset-0">
            <div className="animate-pour absolute top-[-12%] left-1/2 size-[42rem] -translate-x-1/2 rounded-full bg-accent/10 blur-[130px]" />
            <div className="absolute inset-x-0 bottom-0 h-[72%] opacity-85">
              <BottleShelf />
            </div>
          </div>
        )}

        {/* Véus que garantem contraste do texto sobre qualquer mídia. */}
        <div className="absolute inset-0 bg-gradient-to-b from-base/72 via-base/58 to-base" />
        <div className="absolute inset-0 bg-gradient-to-r from-base via-base/62 to-transparent" />
      </div>

      <div className="relative mx-auto w-full max-w-6xl px-4 py-24 sm:px-6 sm:py-28">
        <div className="max-w-2xl">
          <p className="eyebrow">{tagline}</p>

          <h1 className="mt-5 font-display text-[2.75rem] leading-[1.04] text-balance sm:text-6xl lg:text-7xl">
            A garrafa certa
            <span className="block text-accent italic">para a ocasião certa</span>
          </h1>

          <div className="rule-gold mt-7 w-32" />

          <p className="mt-7 max-w-lg text-[0.9375rem] leading-relaxed text-ink/80 sm:text-base">
            Curadoria de vinhos, espumantes, cervejas especiais e destilados escolhidos garrafa
            por garrafa. Entrega na região no mesmo dia ou retirada no balcão, com atendimento
            de quem conhece o que vende.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href="/cardapio" className={buttonClass('primary', 'lg')}>
              Ver o cardápio
              <ArrowRight size={17} strokeWidth={1.75} />
            </Link>
            <Link href="/encomendas" className={buttonClass('outline', 'lg')}>
              Encomendas e eventos
            </Link>
          </div>

          <dl className="mt-12 grid max-w-xl grid-cols-1 gap-x-8 gap-y-4 border-t border-hairline pt-7 sm:grid-cols-3">
            <div className="flex items-start gap-2.5">
              <Clock
                size={15}
                strokeWidth={1.5}
                className={isOpen ? 'mt-0.5 text-emerald-300' : 'mt-0.5 text-ink/45'}
              />
              <div>
                <dt className="text-[0.625rem] tracking-[0.16em] text-muted-soft uppercase">
                  Agora
                </dt>
                <dd className={isOpen ? 'text-sm text-emerald-300' : 'text-sm text-ink/70'}>
                  {statusLabel}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Truck size={15} strokeWidth={1.5} className="mt-0.5 text-accent/75" />
              <div>
                <dt className="text-[0.625rem] tracking-[0.16em] text-muted-soft uppercase">
                  Entrega
                </dt>
                <dd className="text-sm text-ink/70">
                  {deliveryFee > 0 ? `A partir de ${money(deliveryFee)}` : 'Consulte o bairro'}
                  {minOrder > 0 ? ` · mínimo ${money(minOrder)}` : ''}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <MapPin size={15} strokeWidth={1.5} className="mt-0.5 text-accent/75" />
              <div>
                <dt className="text-[0.625rem] tracking-[0.16em] text-muted-soft uppercase">
                  Retirada
                </dt>
                <dd className="text-sm text-ink/70">{addressLine ?? 'No balcão da loja'}</dd>
              </div>
            </div>
          </dl>
        </div>
      </div>

      <p className="absolute right-4 bottom-4 hidden text-[0.625rem] tracking-[0.2em] text-ink/25 uppercase sm:block">
        {storeName}
      </p>
    </section>
  );
}
