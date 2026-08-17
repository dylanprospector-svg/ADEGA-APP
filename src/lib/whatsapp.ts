import { PAYMENT_LABELS } from './brand';
import { money } from './format';
import type { OrderItemOption, OrderWithItems, Settings } from './types';

function optionsLine(options: OrderItemOption[]): string[] {
  return options.map((option) => {
    const delta = Number(option.price_delta);
    const suffix = delta > 0 ? ` (+${money(delta)})` : '';
    return `    - ${option.option}: ${option.item}${suffix}`;
  });
}

/**
 * Monta a mensagem do pedido para o WhatsApp da loja.
 *
 * Sem emojis por decisão de identidade: texto limpo, separadores em traço,
 * legível tanto no app quanto impresso.
 */
export function buildOrderMessage(order: OrderWithItems, settings: Settings): string {
  const lines: string[] = [];
  const rule = '------------------------------';

  lines.push(`PEDIDO ${order.code} - ${settings.store_name}`);
  lines.push(rule);
  lines.push(`Cliente: ${order.customer_name}`);
  lines.push(`Telefone: ${order.customer_phone}`);
  lines.push('');

  lines.push('ITENS');
  for (const item of order.items) {
    lines.push(
      `${item.quantity}x ${item.name_snapshot} - ${money(Number(item.line_total))}`,
    );
    lines.push(...optionsLine(item.options ?? []));
    if (item.notes) lines.push(`    Obs.: ${item.notes}`);
  }
  lines.push('');

  lines.push(rule);
  lines.push(`Subtotal: ${money(Number(order.subtotal))}`);
  if (Number(order.delivery_fee) > 0) {
    lines.push(`Taxa de entrega: ${money(Number(order.delivery_fee))}`);
  }
  if (Number(order.discount) > 0) {
    const code = order.coupon_code ? ` (${order.coupon_code})` : '';
    lines.push(`Desconto${code}: -${money(Number(order.discount))}`);
  }
  lines.push(`TOTAL: ${money(Number(order.total))}`);
  lines.push(rule);

  if (order.fulfillment === 'delivery') {
    lines.push('ENTREGA');
    const street = [order.address_street, order.address_number]
      .filter(Boolean)
      .join(', ');
    if (street) lines.push(street);
    if (order.address_complement) lines.push(`Complemento: ${order.address_complement}`);
    if (order.neighborhood_name) lines.push(`Bairro: ${order.neighborhood_name}`);
    if (order.address_reference) lines.push(`Referência: ${order.address_reference}`);
  } else {
    lines.push('RETIRADA NO BALCÃO');
    if (settings.address_line) lines.push(settings.address_line);
  }
  lines.push('');

  lines.push(`Pagamento: ${PAYMENT_LABELS[order.payment_method] ?? order.payment_method}`);
  if (order.payment_method === 'pix' && settings.pix_key) {
    lines.push(`Chave Pix: ${settings.pix_key}`);
    if (settings.pix_holder) lines.push(`Favorecido: ${settings.pix_holder}`);
  }
  if (order.payment_method === 'dinheiro' && order.change_for) {
    lines.push(`Troco para: ${money(Number(order.change_for))}`);
  }

  if (order.notes) {
    lines.push('');
    lines.push(`Observações: ${order.notes}`);
  }

  lines.push('');
  lines.push(`Acompanhe o pedido: /pedido/${order.code}`);

  return lines.join('\n');
}

/** Link wa.me com a mensagem já codificada. */
export function whatsappLink(phone: string, message: string): string {
  const number = phone.replace(/\D/g, '');
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

/** Mensagem para o formulário de encomenda especial. */
export function buildSpecialOrderMessage(input: {
  name: string;
  phone: string;
  kind: string;
  quantity: number | null;
  desiredDate: string | null;
  description: string | null;
  storeName: string;
}): string {
  const lines: string[] = [];
  lines.push(`ENCOMENDA ESPECIAL - ${input.storeName}`);
  lines.push('------------------------------');
  lines.push(`Nome: ${input.name}`);
  lines.push(`Telefone: ${input.phone}`);
  lines.push(`Tipo: ${input.kind}`);
  if (input.quantity) lines.push(`Quantidade estimada: ${input.quantity}`);
  if (input.desiredDate) lines.push(`Data desejada: ${input.desiredDate}`);
  if (input.description) {
    lines.push('');
    lines.push('Detalhes:');
    lines.push(input.description);
  }
  return lines.join('\n');
}
