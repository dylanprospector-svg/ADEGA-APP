import Image from 'next/image';
import { cn } from './ui';

/**
 * Marca da loja.
 *
 * Sem logo enviado, desenha um monograma: quadrado arredondado na cor da marca
 * com a inicial do nome. Trocar por um logo real é só preencher logo_url nas
 * configurações.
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
    sm: { box: 38, text: 'text-lg', tag: 'text-[0.5625rem]', radius: 'rounded-xl' },
    md: { box: 46, text: 'text-xl', tag: 'text-[0.625rem]', radius: 'rounded-2xl' },
    lg: { box: 62, text: 'text-3xl', tag: 'text-[0.6875rem]', radius: 'rounded-[1.25rem]' },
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
          className={cn('object-contain', marks.radius)}
          unoptimized
        />
      ) : (
        <span
          aria-hidden="true"
          className={cn(
            'flex shrink-0 items-center justify-center bg-accent text-surface shadow-soft',
            marks.radius,
          )}
          style={{ width: marks.box, height: marks.box }}
        >
          <span className="font-display text-[1.4em] leading-none font-bold">{initial}</span>
        </span>
      )}

      <span className="flex min-w-0 flex-col leading-none">
        <span className={cn('font-display truncate font-bold text-ink', marks.text)}>
          {storeName}
        </span>
        {showTagline && tagline ? (
          <span
            className={cn(
              'mt-1 truncate font-bold tracking-[0.14em] text-accent uppercase',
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
