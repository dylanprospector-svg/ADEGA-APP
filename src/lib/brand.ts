import type { Settings } from './types';

/**
 * Identidade padrão da loja.
 *
 * O nome "SEM NOME" é placeholder. Em produção, tudo isto vive na linha única
 * da tabela `settings` e é editado em /admin/configuracoes — nome, logo, cores
 * e contatos. Este objeto é apenas o fallback usado antes do banco existir.
 */
export const DEFAULT_SETTINGS: Settings = {
  id: 1,
  store_name: 'SEM NOME',
  store_tagline: 'Adega, vinhos e destilados',
  logo_url: null,
  // Creme quente + carmim profundo. Fundo claro para o cardápio respirar, e um
  // vermelho de vinho escuro o bastante para servir de texto sobre ele.
  color_base: '#FDF7F3',
  color_surface: '#FFFFFF',
  color_accent: '#D6103F',
  color_wine: '#5B2333',
  color_text: '#241318',
  whatsapp_number: '5500000000000',
  instagram_handle: null,
  pix_key: null,
  pix_holder: null,
  address_line: null,
  default_delivery_fee: 8,
  min_order_value: 30,
  pickup_enabled: true,
  delivery_enabled: true,
  hours_mode: 'auto',
  is_open_manual: true,
  opening_hours: [
    { weekday: 0, open: '17:00', close: '22:00', closed: false },
    { weekday: 1, open: '10:00', close: '22:00', closed: true },
    { weekday: 2, open: '10:00', close: '22:00', closed: false },
    { weekday: 3, open: '10:00', close: '22:00', closed: false },
    { weekday: 4, open: '10:00', close: '23:00', closed: false },
    { weekday: 5, open: '10:00', close: '23:59', closed: false },
    { weekday: 6, open: '10:00', close: '23:59', closed: false },
  ],
  closed_message:
    'Estamos fechados neste momento. Confira nossos horários de funcionamento.',
  coupons_enabled: true,
  reviews_enabled: true,
  special_orders_enabled: true,
  age_gate_enabled: true,
  banner_enabled: false,
  banner_text: null,
  banner_coupon: null,
  responsible_notice:
    'Venda proibida para menores de 18 anos. Aprecie com moderação.',
  updated_at: new Date(0).toISOString(),
};

export const WEEKDAY_NAMES = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
] as const;

export const PAYMENT_LABELS: Record<string, string> = {
  pix: 'Pix',
  cartao_entrega: 'Cartão na entrega',
  dinheiro: 'Dinheiro',
};

export const STATUS_LABELS: Record<string, string> = {
  novo: 'Novo',
  aceito: 'Aceito',
  preparando: 'Em separação',
  pronto: 'Pronto',
  em_rota: 'Saiu para entrega',
  entregue: 'Concluído',
  cancelado: 'Cancelado',
};

/** Ordem do fluxo operacional de um pedido. */
export const STATUS_FLOW = [
  'novo',
  'aceito',
  'preparando',
  'pronto',
  'em_rota',
  'entregue',
] as const;

export const SPECIAL_ORDER_STATUS_LABELS: Record<string, string> = {
  novo: 'Novo',
  em_contato: 'Em contato',
  orcado: 'Orçado',
  fechado: 'Fechado',
  perdido: 'Perdido',
};

export const ROLE_LABELS: Record<string, string> = {
  owner: 'Dono',
  manager: 'Gerente',
  stock: 'Estoque',
};
