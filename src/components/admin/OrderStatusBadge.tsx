import { Badge } from '@/components/ui';
import { STATUS_LABELS } from '@/lib/brand';
import type { OrderStatus } from '@/lib/types';

const TONE: Record<OrderStatus, 'accent' | 'neutral' | 'positive' | 'warning' | 'danger' | 'wine'> =
  {
    novo: 'accent',
    aceito: 'neutral',
    preparando: 'warning',
    pronto: 'wine',
    em_rota: 'wine',
    entregue: 'positive',
    cancelado: 'danger',
  };

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge tone={TONE[status] ?? 'neutral'}>{STATUS_LABELS[status] ?? status}</Badge>;
}
