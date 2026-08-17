import type { ReactNode } from 'react';
import { cn } from '@/components/ui';

/**
 * Casca de tabela do painel. Rola na horizontal em telas estreitas, para
 * nenhuma coluna sumir no celular.
 */
export function DataTable({
  headers,
  children,
  className,
}: {
  headers: (string | { label: string; align?: 'left' | 'right' | 'center' })[];
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('surface-panel overflow-x-auto rounded-card', className)}>
      <table className="w-full min-w-max text-sm">
        <thead>
          <tr className="border-b border-hairline">
            {headers.map((header, index) => {
              const label = typeof header === 'string' ? header : header.label;
              const align = typeof header === 'string' ? 'left' : (header.align ?? 'left');
              return (
                <th
                  key={`${label}-${index}`}
                  scope="col"
                  className={cn(
                    'px-4 py-3 text-[0.6875rem] font-medium tracking-[0.12em] text-muted-soft uppercase whitespace-nowrap',
                    align === 'right' && 'text-right',
                    align === 'center' && 'text-center',
                    align === 'left' && 'text-left',
                  )}
                >
                  {label}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/6">{children}</tbody>
      </table>
    </div>
  );
}

export function Td({
  children,
  align = 'left',
  className,
  colSpan,
}: {
  children?: ReactNode;
  align?: 'left' | 'right' | 'center';
  className?: string;
  colSpan?: number;
}) {
  return (
    <td
      colSpan={colSpan}
      className={cn(
        'px-4 py-3 align-middle',
        align === 'right' && 'text-right',
        align === 'center' && 'text-center',
        className,
      )}
    >
      {children}
    </td>
  );
}
