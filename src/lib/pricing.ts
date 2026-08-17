import type { CartItem, Coupon, FulfillmentKind, Neighborhood, Settings } from './types';

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function cartSubtotal(items: CartItem[]): number {
  return round2(items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0));
}

export function cartCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export type CouponCheck =
  | { ok: true; discount: number; coupon: Pick<Coupon, 'code' | 'kind' | 'value' | 'min_order'> }
  | { ok: false; reason: string };

/**
 * Regras do cupom, aplicadas sobre o subtotal (nunca sobre a taxa de entrega).
 * Mesma função usada no checkout e no PDV, para não divergirem.
 */
export function evaluateCoupon(
  coupon: Coupon | null,
  subtotal: number,
  now = new Date(),
): CouponCheck {
  if (!coupon) return { ok: false, reason: 'Cupom não encontrado.' };
  if (!coupon.is_active) return { ok: false, reason: 'Este cupom não está ativo.' };

  if (new Date(coupon.starts_at) > now) {
    return { ok: false, reason: 'Este cupom ainda não está valendo.' };
  }
  if (coupon.expires_at && new Date(coupon.expires_at) < now) {
    return { ok: false, reason: 'Este cupom expirou.' };
  }
  if (coupon.max_uses != null && coupon.uses >= coupon.max_uses) {
    return { ok: false, reason: 'Este cupom atingiu o limite de usos.' };
  }
  if (subtotal < Number(coupon.min_order)) {
    return {
      ok: false,
      reason: `Este cupom vale para pedidos a partir de ${new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
      }).format(Number(coupon.min_order))}.`,
    };
  }

  const raw =
    coupon.kind === 'percent'
      ? (subtotal * Number(coupon.value)) / 100
      : Number(coupon.value);

  // O desconto nunca deixa o subtotal negativo.
  const discount = round2(Math.min(raw, subtotal));
  if (discount <= 0) return { ok: false, reason: 'Este cupom não gera desconto neste pedido.' };

  return {
    ok: true,
    discount,
    coupon: {
      code: coupon.code,
      kind: coupon.kind,
      value: Number(coupon.value),
      min_order: Number(coupon.min_order),
    },
  };
}

export function deliveryFeeFor(
  fulfillment: FulfillmentKind,
  neighborhood: Neighborhood | null,
  settings: Settings,
): number {
  if (fulfillment === 'pickup') return 0;
  if (neighborhood) return round2(Number(neighborhood.delivery_fee));
  return round2(Number(settings.default_delivery_fee));
}

export type OrderTotals = {
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
};

export function orderTotals(input: {
  subtotal: number;
  deliveryFee: number;
  discount: number;
}): OrderTotals {
  const subtotal = round2(input.subtotal);
  const deliveryFee = round2(input.deliveryFee);
  const discount = round2(Math.min(input.discount, subtotal));
  return {
    subtotal,
    deliveryFee,
    discount,
    total: round2(subtotal + deliveryFee - discount),
  };
}

/** Pedido mínimo: do bairro quando houver, senão o global. */
export function minimumOrderFor(
  fulfillment: FulfillmentKind,
  neighborhood: Neighborhood | null,
  settings: Settings,
): number {
  if (fulfillment === 'pickup') return 0;
  const neighborhoodMin = neighborhood ? Number(neighborhood.min_order) : 0;
  return Math.max(neighborhoodMin, Number(settings.min_order_value));
}
