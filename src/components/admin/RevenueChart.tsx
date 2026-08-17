import { money } from '@/lib/format';
import { cn } from '@/components/ui';

const WEEKDAY_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] as const;

export type RevenuePoint = { date: string; total: number; orders: number };

/**
 * Faturamento dos últimos sete dias.
 *
 * Série única, então usa um só matiz (o dourado da marca) e dispensa legenda —
 * o título já diz o que é. Rótulo direto apenas na melhor barra; o resto dos
 * valores aparece no tooltip de cada barra. A tabela equivalente vai junto,
 * oculta visualmente, para leitor de tela e para quem não distingue a altura.
 */
export function RevenueChart({ data }: { data: RevenuePoint[] }) {
  if (data.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted-soft">
        Sem vendas registradas nos últimos sete dias.
      </p>
    );
  }

  const max = Math.max(...data.map((point) => point.total));
  const best = data.reduce((top, point) => (point.total > top.total ? point : top), data[0]);

  function label(iso: string): { day: string; date: string } {
    const date = new Date(`${iso}T12:00:00`);
    return {
      day: WEEKDAY_SHORT[date.getDay()] ?? '',
      date: `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`,
    };
  }

  return (
    <figure>
      {/* Área de plotagem. Altura fixa: a comparação é entre as barras. */}
      <div className="flex h-40 items-end gap-0.5" role="presentation">
        {data.map((point) => {
          const ratio = max > 0 ? point.total / max : 0;
          // Piso de 2px mantém o dia sem venda legível como "zero", não ausente.
          const height = point.total > 0 ? Math.max(ratio * 100, 3) : 0;
          const isBest = point.date === best.date && point.total > 0;
          const { day, date } = label(point.date);

          return (
            <div key={point.date} className="group relative flex flex-1 flex-col justify-end">
              {isBest ? (
                <span className="mb-1.5 text-center text-[0.625rem] whitespace-nowrap text-accent tabular-nums">
                  {money(point.total)}
                </span>
              ) : null}

              <div
                className={cn(
                  // Ponta arredondada de 4px, ancorada na linha de base.
                  'w-full rounded-t-[4px] transition-colors',
                  point.total > 0
                    ? isBest
                      ? 'bg-accent'
                      : 'bg-accent/45 group-hover:bg-accent/75'
                    : 'bg-white/8',
                )}
                style={{ height: `${height}%` }}
              />

              {/* Tooltip por barra: valor exato sem poluir o gráfico. */}
              <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 rounded-card border border-hairline bg-base px-2.5 py-1.5 text-center text-xs whitespace-nowrap shadow-lg shadow-black/50 group-hover:block">
                <span className="block text-ink tabular-nums">{money(point.total)}</span>
                <span className="block text-[0.625rem] text-muted">
                  {point.orders} {point.orders === 1 ? 'pedido' : 'pedidos'} · {date}
                </span>
              </span>

              <span className="mt-2 text-center text-[0.625rem] text-muted-soft">{day}</span>
            </div>
          );
        })}
      </div>

      {/* Linha de base discreta. */}
      <div className="mt-0 h-px bg-white/10" />

      <figcaption className="mt-3 text-xs text-muted-soft">
        Faturamento por dia nos últimos sete dias. Pedidos cancelados não entram na conta.
      </figcaption>

      {/* Mesma informação em tabela, para leitor de tela. */}
      <table className="sr-only">
        <caption>Faturamento e pedidos por dia</caption>
        <thead>
          <tr>
            <th scope="col">Dia</th>
            <th scope="col">Faturamento</th>
            <th scope="col">Pedidos</th>
          </tr>
        </thead>
        <tbody>
          {data.map((point) => {
            const { day, date } = label(point.date);
            return (
              <tr key={point.date}>
                <th scope="row">
                  {day} {date}
                </th>
                <td>{money(point.total)}</td>
                <td>{point.orders}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </figure>
  );
}
