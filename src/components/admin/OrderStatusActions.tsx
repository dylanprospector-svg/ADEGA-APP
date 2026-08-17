'use client';

import { ArrowRight, Check, CircleSlash } from 'lucide-react';
import { setOrderStatus } from '@/app/admin/(painel)/actions';
import { STATUS_FLOW, STATUS_LABELS } from '@/lib/brand';
import type { FulfillmentKind, OrderStatus } from '@/lib/types';
import { ActionButton } from './ActionButton';

/** Próxima etapa do fluxo, ou null quando o pedido já terminou. */
function nextStatus(status: OrderStatus): OrderStatus | null {
  const index = STATUS_FLOW.indexOf(status as (typeof STATUS_FLOW)[number]);
  if (index < 0 || index >= STATUS_FLOW.length - 1) return null;
  return STATUS_FLOW[index + 1];
}

function labelFor(status: OrderStatus, fulfillment: FulfillmentKind): string {
  if (status === 'em_rota' && fulfillment === 'pickup') return 'Pronto para retirada';
  return STATUS_LABELS[status] ?? status;
}

/**
 * Avanço do pedido no fluxo operacional, mais o cancelamento.
 * Um botão por vez: quem está no balcão não precisa escolher entre sete opções.
 */
export function OrderStatusActions({
  orderId,
  status,
  fulfillment,
  compact = false,
}: {
  orderId: string;
  status: OrderStatus;
  fulfillment: FulfillmentKind;
  compact?: boolean;
}) {
  if (status === 'cancelado') {
    return (
      <ActionButton
        action={() => setOrderStatus(orderId, 'aceito')}
        variant="ghost"
        size={compact ? 'sm' : 'md'}
        confirm="Reabrir este pedido cancelado?"
      >
        Reabrir
      </ActionButton>
    );
  }

  if (status === 'entregue') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300">
        <Check size={13} strokeWidth={2} />
        Concluído
      </span>
    );
  }

  const next = nextStatus(status);

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {next ? (
        <ActionButton
          action={() => setOrderStatus(orderId, next)}
          variant="primary"
          size={compact ? 'sm' : 'md'}
        >
          {labelFor(next, fulfillment)}
          <ArrowRight size={13} strokeWidth={2} />
        </ActionButton>
      ) : null}

      <ActionButton
        action={() => setOrderStatus(orderId, 'cancelado')}
        variant="danger"
        size={compact ? 'sm' : 'md'}
        confirm="Cancelar este pedido? O cliente verá o cancelamento na página de acompanhamento."
        title="Cancelar pedido"
      >
        <CircleSlash size={13} strokeWidth={1.75} />
        {compact ? '' : 'Cancelar'}
      </ActionButton>
    </div>
  );
}
