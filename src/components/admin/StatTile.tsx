import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { Card, cn } from '@/components/ui';

/**
 * Número em destaque do painel.
 *
 * O valor é o elemento dominante (serifada, grande); rótulo e apoio ficam em
 * tinta secundária. Sem gráfico dentro — quando o número é a resposta, ele é a
 * resposta inteira.
 */
export function StatTile({
  label,
  value,
  support,
  icon: Icon,
  href,
  tone = 'default',
}: {
  label: string;
  value: string;
  support?: string;
  icon?: LucideIcon;
  href?: string;
  tone?: 'default' | 'accent' | 'warning';
}) {
  const content = (
    <Card
      className={cn(
        'h-full p-5 transition-colors',
        href && 'hover:border-accent/35',
        tone === 'accent' && 'border-accent/35',
        tone === 'warning' && 'border-amber-500/35',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[0.625rem] font-medium tracking-[0.16em] text-muted-soft uppercase">
          {label}
        </p>
        {Icon ? (
          <Icon
            size={15}
            strokeWidth={1.5}
            className={cn(
              'shrink-0',
              tone === 'warning' ? 'text-amber-300' : 'text-accent/70',
            )}
          />
        ) : null}
      </div>

      <p
        className={cn(
          'mt-3 font-display text-3xl leading-none tabular-nums',
          tone === 'warning' ? 'text-amber-300' : 'text-ink',
        )}
      >
        {value}
      </p>

      {support ? <p className="mt-2 text-xs text-muted">{support}</p> : null}
    </Card>
  );

  return href ? (
    <Link href={href} className="block">
      {content}
    </Link>
  ) : (
    content
  );
}
