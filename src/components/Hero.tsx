'use client';

import { ArrowRight, ChevronDown, Clock, Sparkle, Truck } from 'lucide-react';
import Link from 'next/link';
import type { HeroAsset } from '@/lib/hero-asset';
import { money } from '@/lib/format';
import { LineMask, Magnetic } from './motion';
import { buttonClass, cn } from './ui';

/**
 * Garrafa ilustrada. Vidro colorido com brilho, rótulo claro e um leve giro —
 * desenhada em vez de fotografada para o hero funcionar sem foto de acervo.
 */
function Bottle({
  tone,
  label,
  className,
  floatDelay = 0,
  floatDuration = 6,
  rotate = 0,
}: {
  tone: 'accent' | 'wine' | 'amber';
  label: string;
  className?: string;
  floatDelay?: number;
  floatDuration?: number;
  rotate?: number;
}) {
  const fills = {
    accent: { body: 'var(--color-accent)', deep: 'color-mix(in oklab, var(--color-accent) 70%, black)' },
    wine: { body: 'var(--color-wine)', deep: 'color-mix(in oklab, var(--color-wine) 70%, black)' },
    amber: { body: '#E08A1E', deep: '#A8600F' },
  }[tone];

  const id = `${tone}-${label.replace(/\W/g, '')}`;

  return (
    <div
      className={cn('animate-float absolute', className)}
      style={
        {
          '--float-delay': `${floatDelay}ms`,
          '--float-duration': `${floatDuration}s`,
          '--float-rot': `${rotate}deg`,
        } as React.CSSProperties
      }
    >
      <svg viewBox="0 0 90 240" className="h-full w-full drop-shadow-xl" aria-hidden="true">
        <defs>
          <linearGradient id={`g-${id}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={fills.deep} />
            <stop offset="38%" stopColor={fills.body} />
            <stop offset="62%" stopColor={fills.body} />
            <stop offset="100%" stopColor={fills.deep} />
          </linearGradient>
        </defs>

        {/* corpo */}
        <path
          d="M35 8h20v52c0 11 5 16 11 24 7 10 12 22 12 36v104a14 14 0 0 1-14 14H26a14 14 0 0 1-14-14V120c0-14 5-26 12-36 6-8 11-13 11-24V8Z"
          fill={`url(#g-${id})`}
        />
        {/* lacre */}
        <rect x="33" y="4" width="24" height="16" rx="5" fill={fills.deep} />
        {/* rótulo */}
        <rect x="16" y="150" width="58" height="62" rx="8" fill="var(--color-surface)" opacity="0.95" />
        <rect x="26" y="164" width="38" height="4" rx="2" fill={fills.body} opacity="0.6" />
        <rect x="30" y="176" width="30" height="3" rx="1.5" fill={fills.body} opacity="0.35" />
        <rect x="34" y="186" width="22" height="3" rx="1.5" fill={fills.body} opacity="0.25" />
        {/* reflexo no vidro */}
        <path d="M24 40v170" stroke="white" strokeOpacity="0.4" strokeWidth="5" strokeLinecap="round" />
      </svg>
    </div>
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
  const hasMedia = asset.kind !== 'illustration';

  return (
    <section className="relative overflow-hidden">
      {/* Bolhas de cor: dão volume ao fundo claro sem competir com o texto. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <span className="blob animate-blob top-[-14%] left-[-8%] size-[34rem] bg-accent/25" />
        <span className="blob animate-blob-slow right-[-10%] bottom-[-24%] size-[30rem] bg-wine/20" />
        <span className="blob top-[24%] right-[22%] size-[18rem] bg-amber-300/30" />
      </div>

      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pt-14 pb-20 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:pt-20 lg:pb-28">
        {/* --- Texto ------------------------------------------------------- */}
        <div>
          <LineMask delay={60}>
            <span className="eyebrow-pill">
              <Sparkle size={13} strokeWidth={2.5} />
              {tagline}
            </span>
          </LineMask>

          <h1 className="mt-6 font-display text-5xl leading-[1.02] text-balance sm:text-6xl lg:text-7xl">
            <LineMask delay={200}>
              <span>A garrafa certa</span>
            </LineMask>
            <LineMask delay={330}>
              <span className="text-gradient-accent">para a ocasião certa</span>
            </LineMask>
          </h1>

          <LineMask delay={470}>
            <p className="mt-6 max-w-lg text-base leading-relaxed text-muted sm:text-lg">
              Vinhos, espumantes, cervejas especiais e destilados escolhidos garrafa por garrafa.
              Entrega no mesmo dia ou retirada no balcão.
            </p>
          </LineMask>

          <div
            className="mt-9 flex flex-wrap items-center gap-3"
            style={{ animation: 'line-rise 800ms var(--ease-out-expo) 620ms both' }}
          >
            <Magnetic>
              <Link href="/cardapio" className={buttonClass('primary', 'lg', 'sheen')}>
                Ver o cardápio
                <ArrowRight size={18} strokeWidth={2.5} />
              </Link>
            </Magnetic>
            <Magnetic strength={0.18}>
              <Link href="/encomendas" className={buttonClass('outline', 'lg')}>
                Encomendas
              </Link>
            </Magnetic>
          </div>

          {/* Informações em pílulas, no lugar da tabela antiga. */}
          <div
            className="mt-10 flex flex-wrap gap-2.5"
            style={{ animation: 'line-rise 800ms var(--ease-out-expo) 760ms both' }}
          >
            <span
              className={cn(
                'inline-flex items-center gap-2 rounded-pill px-4 py-2.5 text-sm font-semibold',
                isOpen ? 'bg-emerald-100 text-emerald-800' : 'bg-ink/8 text-ink/60',
              )}
            >
              <span
                className={cn(
                  'size-2 rounded-full',
                  isOpen ? 'animate-pulse-ring bg-emerald-500' : 'bg-ink/30',
                )}
              />
              <Clock size={14} strokeWidth={2.5} />
              {statusLabel}
            </span>

            <span className="inline-flex items-center gap-2 rounded-pill bg-surface px-4 py-2.5 text-sm font-semibold text-ink/75 shadow-soft">
              <Truck size={14} strokeWidth={2.5} className="text-accent" />
              {deliveryFee > 0 ? `Entrega a partir de ${money(deliveryFee)}` : 'Entrega por bairro'}
            </span>

            {minOrder > 0 ? (
              <span className="inline-flex items-center gap-2 rounded-pill bg-surface px-4 py-2.5 text-sm font-semibold text-ink/75 shadow-soft">
                Mínimo {money(minOrder)}
              </span>
            ) : null}
          </div>

          {addressLine ? (
            <p className="mt-5 text-sm text-muted-soft">Retirada no balcão · {addressLine}</p>
          ) : null}
        </div>

        {/* --- Ilustração --------------------------------------------------- */}
        <div className="relative aspect-square w-full max-w-md justify-self-center lg:max-w-none">
          {hasMedia ? (
            <div className="relative size-full overflow-hidden rounded-[2.5rem] shadow-lift">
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
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={asset.src} alt="" className="size-full object-cover" />
              )}
            </div>
          ) : (
            <>
              {/* Disco de fundo que ancora as garrafas. */}
              <span
                aria-hidden="true"
                className="absolute inset-[8%] rounded-full bg-gradient-to-br from-accent/15 via-surface to-amber-200/40 shadow-lift"
              />
              <span
                aria-hidden="true"
                className="absolute inset-[8%] rounded-full border-2 border-dashed border-accent/20"
              />

              <Bottle
                tone="wine"
                label="tinto"
                className="left-[8%] h-[62%] w-[26%] bottom-[16%]"
                floatDelay={0}
                floatDuration={6.5}
                rotate={-4}
              />
              <Bottle
                tone="accent"
                label="rose"
                className="left-1/2 h-[76%] w-[30%] bottom-[12%] -translate-x-1/2"
                floatDelay={400}
                floatDuration={5.5}
                rotate={2}
              />
              <Bottle
                tone="amber"
                label="destilado"
                className="right-[8%] h-[58%] w-[25%] bottom-[18%]"
                floatDelay={800}
                floatDuration={7}
                rotate={5}
              />

              {/* Selo girando no canto. */}
              <span
                aria-hidden="true"
                className="animate-float absolute top-[6%] right-[4%] flex size-24 flex-col items-center justify-center rounded-full bg-accent text-center text-surface shadow-glow"
                style={{ '--float-duration': '4.5s', '--float-delay': '200ms' } as React.CSSProperties}
              >
                <span className="font-display text-2xl leading-none">100+</span>
                <span className="mt-1 text-[0.5625rem] font-bold tracking-widest uppercase">
                  rótulos
                </span>
              </span>
            </>
          )}
        </div>
      </div>

      <a
        href="#destaques"
        aria-label="Ver destaques"
        className="relative mx-auto mb-6 hidden w-fit flex-col items-center gap-1 text-muted-soft transition-colors hover:text-accent sm:flex"
      >
        <span className="text-[0.625rem] font-bold tracking-[0.25em] uppercase">Role</span>
        <ChevronDown size={18} strokeWidth={2.5} className="animate-scroll-cue" />
      </a>

      <span className="sr-only">{storeName}</span>
    </section>
  );
}
