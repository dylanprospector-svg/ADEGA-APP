import Image from 'next/image';
import { cn } from './ui';

/**
 * Marca da loja.
 *
 * Sem logo enviado, desenha um monograma em SVG a partir da inicial do nome —
 * assim "SEM NOME" já aparece como marca, e trocar por um logo real é só
 * preencher logo_url nas configurações.
 */
export function Logo({
  storeName,
  tagline,
  logoUrl,
  size = 'md',
  showTagline = true,
  className,
}: {
  storeName: string;
  tagline?: string;
  logoUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}) {
  const marks = {
    sm: { box: 32, text: 'text-base', tag: 'text-[0.5rem]', track: 'tracking-[0.18em]' },
    md: { box: 40, text: 'text-lg', tag: 'text-[0.5625rem]', track: 'tracking-[0.2em]' },
    lg: { box: 56, text: 'text-2xl', tag: 'text-[0.625rem]', track: 'tracking-[0.24em]' },
  }[size];

  const initial = storeName.trim().charAt(0).toUpperCase() || 'A';

  return (
    <span className={cn('flex items-center gap-3', className)}>
      {logoUrl ? (
        <Image
          src={logoUrl}
          alt={storeName}
          width={marks.box}
          height={marks.box}
          className="rounded-card object-contain"
          unoptimized
        />
      ) : (
        <svg
          width={marks.box}
          height={marks.box}
          viewBox="0 0 48 48"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect
            x="1"
            y="1"
            width="46"
            height="46"
            rx="3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            className="text-accent/45"
          />
          <rect
            x="5.5"
            y="5.5"
            width="37"
            height="37"
            rx="1.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.75"
            className="text-accent/22"
          />
          <text
            x="24"
            y="24"
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily="var(--font-display)"
            fontSize="22"
            fontWeight="500"
            fill="currentColor"
            className="text-accent"
          >
            {initial}
          </text>
        </svg>
      )}

      <span className="flex min-w-0 flex-col leading-none">
        <span
          className={cn(
            'font-display truncate font-medium text-ink uppercase',
            marks.text,
            marks.track,
          )}
        >
          {storeName}
        </span>
        {showTagline && tagline ? (
          <span
            className={cn(
              'mt-1 truncate font-medium tracking-[0.2em] text-accent/70 uppercase',
              marks.tag,
            )}
          >
            {tagline}
          </span>
        ) : null}
      </span>
    </span>
  );
}
