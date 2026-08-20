import { Bike, Clock, MapPin, Phone, Star, Timer } from 'lucide-react';
import Image from 'next/image';
import { money } from '@/lib/format';
import type { Settings } from '@/lib/types';
import { cn } from './ui';

function InstagramGlyph({ size = 15 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.25" />
      <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

/**
 * Cartão de identificação da loja, no topo do cardápio.
 *
 * Junta num só bloco o que o cliente checa antes de pedir: se está aberto, até
 * que horas, onde fica, quanto custa a entrega e como falar com a loja. A faixa
 * de fundo usa a imagem de capa enviada no painel; sem ela, um degradê da
 * própria paleta.
 */
export function StoreHeaderCard({
  settings,
  statusLabel,
  isOpen,
  rating,
  reviewCount,
  minDeliveryFee,
  minEta,
}: {
  settings: Settings;
  statusLabel: string;
  isOpen: boolean;
  rating: number;
  reviewCount: number;
  minDeliveryFee: number;
  minEta: number | null;
}) {
  const whatsapp = settings.whatsapp_number.replace(/\D/g, '');
  const instagram = settings.instagram_handle?.replace('@', '');

  return (
    <section className="relative">
      {/* --- Faixa de capa ------------------------------------------------- */}
      <div className="relative h-36 overflow-hidden rounded-b-[2rem] sm:h-52 sm:rounded-[2rem]">
        {settings.hero_media_url ? (
          <Image
            src={settings.hero_media_url}
            alt=""
            fill
            sizes="(max-width: 1152px) 100vw, 1152px"
            className="object-cover"
            priority
            unoptimized
          />
        ) : (
          <>
            <div className="absolute inset-0 bg-gradient-to-r from-wine via-accent to-wine" />
            <span className="blob animate-blob top-[-40%] left-[10%] size-72 bg-white/25" />
            <span className="blob animate-blob-slow right-[8%] bottom-[-50%] size-64 bg-white/20" />
          </>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent" />
      </div>

      {/* --- Cartão sobreposto --------------------------------------------- */}
      <div className="relative mx-auto -mt-12 max-w-3xl px-4 sm:-mt-16 sm:px-0">
        <div className="rounded-[1.75rem] bg-surface px-5 pt-14 pb-6 text-center shadow-lift sm:px-8 sm:pt-16">
          {/* Logo circular sobrepondo a borda do cartão. */}
          <span className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
            <span className="flex size-24 items-center justify-center overflow-hidden rounded-full border-4 border-surface bg-accent shadow-lift sm:size-28">
              {settings.logo_url ? (
                <Image
                  src={settings.logo_url}
                  alt={settings.store_name}
                  width={112}
                  height={112}
                  className="size-full object-cover"
                  unoptimized
                />
              ) : (
                <span className="font-display text-4xl font-bold text-surface">
                  {settings.store_name.trim().charAt(0).toUpperCase()}
                </span>
              )}
            </span>
          </span>

          <h1 className="font-display text-3xl leading-tight text-balance sm:text-4xl">
            <span className="text-gradient-accent">{settings.store_name}</span>
          </h1>
          <p className="mt-2 text-sm font-medium text-muted">{settings.store_tagline}</p>

          {/* Situação e reputação. */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <span
              className={cn(
                'inline-flex items-center gap-2 rounded-pill px-3.5 py-2 text-xs font-bold',
                isOpen ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-ink/8 text-ink/60',
              )}
            >
              <span
                className={cn(
                  'size-2 rounded-full',
                  isOpen ? 'animate-pulse-ring bg-emerald-500' : 'bg-ink/30',
                )}
              />
              <Clock size={13} strokeWidth={2.5} />
              {statusLabel}
            </span>

            {reviewCount > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-pill bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-700 dark:text-amber-300">
                <Star size={13} className="fill-current" />
                {rating.toFixed(1).replace('.', ',')}
                <span className="font-medium opacity-70">({reviewCount})</span>
              </span>
            ) : null}
          </div>

          {/* Endereço e entrega. */}
          <div className="mt-5 flex flex-col items-center gap-2 text-xs text-muted sm:text-sm">
            {settings.address_line ? (
              <span className="flex items-center gap-2">
                <MapPin size={14} strokeWidth={2.25} className="shrink-0 text-accent" />
                {settings.address_line}
              </span>
            ) : null}

            <span className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
              <span className="flex items-center gap-2">
                <Bike size={14} strokeWidth={2.25} className="shrink-0 text-accent" />
                {minDeliveryFee > 0 ? `Entrega a partir de ${money(minDeliveryFee)}` : 'Entrega grátis'}
              </span>
              {minEta ? (
                <span className="flex items-center gap-2">
                  <Timer size={14} strokeWidth={2.25} className="shrink-0 text-accent" />
                  {minEta} a {minEta + 20} min
                </span>
              ) : null}
              {settings.min_order_value > 0 ? (
                <span>Pedido mínimo {money(settings.min_order_value)}</span>
              ) : null}
            </span>
          </div>

          {/* Contatos. */}
          {whatsapp || instagram ? (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              {instagram ? (
                <a
                  href={`https://instagram.com/${instagram}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-pill border-2 border-hairline px-4 py-2.5 text-xs font-bold text-ink/70 transition-all duration-300 ease-[var(--ease-out-back)] hover:scale-105 hover:border-accent/50 hover:text-accent"
                >
                  <InstagramGlyph />
                  {settings.instagram_handle}
                </a>
              ) : null}

              {whatsapp ? (
                <a
                  href={`https://wa.me/${whatsapp}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-pill bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-soft transition-transform duration-300 ease-[var(--ease-out-back)] hover:scale-105"
                >
                  <Phone size={14} strokeWidth={2.5} />
                  WhatsApp
                </a>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
