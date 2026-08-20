import { cn } from './ui';

/**
 * Indicador "ao vivo" da situação da loja.
 *
 * Loja aberta: o miolo respira e um halo se expande e some ao redor. Fechada:
 * ponto apagado e parado — a ausência de movimento já comunica o estado.
 *
 * O halo é um irmão absoluto em vez de box-shadow porque a pílula que envolve
 * o ponto tem overflow visível: uma sombra colorida ficaria presa atrás do
 * texto, enquanto o halo escalado aparece por cima do fundo.
 */
export function StatusDot({
  active,
  size = 'md',
  className,
}: {
  active: boolean;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const box = size === 'sm' ? 'size-2' : 'size-2.5';

  return (
    <span aria-hidden="true" className={cn('relative flex shrink-0', box, className)}>
      {active ? (
        <span className={cn('status-halo absolute inset-0 rounded-full bg-emerald-500')} />
      ) : null}

      <span
        className={cn(
          'relative rounded-full',
          box,
          active ? 'status-core bg-emerald-500 shadow-[0_0_6px_rgb(16_185_129/0.9)]' : 'bg-ink/30',
        )}
      />
    </span>
  );
}
