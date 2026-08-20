import {
  Children,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react';
import { cn } from '@/components/ui';

type Header = string | { label: string; align?: 'left' | 'right' | 'center' };

type TdProps = {
  children?: ReactNode;
  align?: 'left' | 'right' | 'center';
  className?: string;
  colSpan?: number;
  label?: string;
};

/** Colunas de ação não ganham rótulo: no cartão elas ocupam a linha inteira. */
function isActionColumn(label: string): boolean {
  return /^a(ç|c)(ão|oes|ões)$/i.test(label.trim());
}

/**
 * Tabela do painel.
 *
 * No desktop é uma tabela comum. Abaixo de 48rem cada linha vira um cartão
 * empilhado e cada célula mostra o nome da coluna à esquerda — a regra está em
 * globals.css (.table-cards), alimentada pelo data-label de cada <Td>.
 *
 * O rótulo é injetado aqui, casando a posição da célula com a do cabeçalho, em
 * vez de ser repetido em cada chamada. Passar `label` no <Td> sobrescreve.
 *
 * A alternativa — rolar a tabela na horizontal — esconde no celular justamente
 * as colunas de ação, que ficam à direita.
 */
export function DataTable({
  headers,
  children,
  className,
}: {
  headers: Header[];
  children: ReactNode;
  className?: string;
}) {
  const labels = headers.map((header) => (typeof header === 'string' ? header : header.label));

  const rows = Children.map(children, (row) => {
    if (!isValidElement(row)) return row;

    const rowElement = row as ReactElement<{ children?: ReactNode }>;
    const cells = Children.map(rowElement.props.children, (cell, index) => {
      if (!isValidElement(cell)) return cell;

      const cellElement = cell as ReactElement<TdProps>;
      // Um label explícito na chamada tem prioridade.
      if (cellElement.props.label !== undefined) return cellElement;

      const label = labels[index] ?? '';
      return cloneElement(cellElement, { label: isActionColumn(label) ? '' : label });
    });

    return cloneElement(rowElement, undefined, cells);
  });

  return (
    <div className={cn('overflow-x-auto md:surface-panel md:rounded-card', className)}>
      <table className="table-cards w-full text-sm md:min-w-max">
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
        <tbody className="md:divide-y md:divide-ink/8">{rows}</tbody>
      </table>
    </div>
  );
}

export function Td({ children, align = 'left', className, colSpan, label = '' }: TdProps) {
  return (
    <td
      colSpan={colSpan}
      data-label={label}
      className={cn(
        'px-4 py-3 align-middle max-md:px-0',
        align === 'right' && 'md:text-right',
        align === 'center' && 'md:text-center',
        className,
      )}
    >
      {children}
    </td>
  );
}
