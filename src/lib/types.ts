export type FulfillmentKind = 'delivery' | 'pickup';

export type OrderStatus =
  | 'novo'
  | 'aceito'
  | 'preparando'
  | 'pronto'
  | 'em_rota'
  | 'entregue'
  | 'cancelado';

export type OrderChannel = 'web' | 'pdv';
export type PaymentMethod = 'pix' | 'cartao_entrega' | 'dinheiro';
export type CouponKind = 'percent' | 'fixed';
export type StaffRole = 'owner' | 'manager' | 'stock';
export type StaffStatus = 'pending' | 'active' | 'disabled';
export type OptionKind = 'single' | 'multi';
export type SpecialOrderStatus = 'novo' | 'em_contato' | 'orcado' | 'fechado' | 'perdido';

export type OpeningHour = {
  weekday: number; // 0 = domingo
  open: string; // "18:00"
  close: string; // "23:30"
  closed: boolean;
};

export type Settings = {
  id: number;
  store_name: string;
  store_tagline: string;
  logo_url: string | null;
  hero_media_url: string | null;
  color_base: string;
  color_surface: string;
  color_accent: string;
  color_wine: string;
  color_text: string;
  whatsapp_number: string;
  instagram_handle: string | null;
  pix_key: string | null;
  pix_holder: string | null;
  address_line: string | null;
  default_delivery_fee: number;
  min_order_value: number;
  pickup_enabled: boolean;
  delivery_enabled: boolean;
  hours_mode: 'auto' | 'manual';
  is_open_manual: boolean;
  opening_hours: OpeningHour[];
  closed_message: string;
  coupons_enabled: boolean;
  reviews_enabled: boolean;
  special_orders_enabled: boolean;
  age_gate_enabled: boolean;
  banner_enabled: boolean;
  banner_text: string | null;
  banner_coupon: string | null;
  responsible_notice: string;
  updated_at: string;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  sort_order: number;
  is_active: boolean;
};

export type ProductOptionItem = {
  id: string;
  option_id: string;
  name: string;
  price_delta: number;
  is_available: boolean;
  sort_order: number;
};

export type ProductOption = {
  id: string;
  product_id: string;
  name: string;
  kind: OptionKind;
  is_required: boolean;
  max_select: number;
  sort_order: number;
  items: ProductOptionItem[];
};

export type Product = {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  origin: string | null;
  grape: string | null;
  abv: number | null;
  volume_ml: number | null;
  pairing: string | null;
  price: number;
  compare_at_price: number | null;
  cost: number | null;
  image_url: string | null;
  is_available: boolean;
  track_stock: boolean;
  stock: number;
  min_stock: number;
  is_featured: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

/** Produto já resolvido para a vitrine: preço efetivo e estado de estoque. */
export type CatalogProduct = Product & {
  options: ProductOption[];
  /** Preço a cobrar (considera promoção ativa). */
  effective_price: number;
  /** Preço "de" a exibir riscado, quando houver. */
  list_price: number | null;
  promo_label: string | null;
  /** false quando indisponível ou estoque zerado com controle ativo. */
  in_stock: boolean;
};

export type CatalogCategory = Category & { products: CatalogProduct[] };

export type Promotion = {
  id: string;
  product_id: string;
  label: string | null;
  promo_price: number;
  starts_at: string;
  ends_at: string | null;
  is_active: boolean;
};

export type Neighborhood = {
  id: string;
  name: string;
  delivery_fee: number;
  min_order: number;
  eta_minutes: number;
  is_active: boolean;
  sort_order: number;
};

export type Courier = {
  id: string;
  name: string;
  phone: string | null;
  vehicle: string | null;
  is_active: boolean;
};

export type Coupon = {
  id: string;
  code: string;
  kind: CouponKind;
  value: number;
  min_order: number;
  max_uses: number | null;
  uses: number;
  starts_at: string;
  expires_at: string | null;
  is_active: boolean;
};

export type Review = {
  id: string;
  customer_name: string;
  rating: number;
  comment: string | null;
  product_id: string | null;
  is_approved: boolean;
  created_at: string;
};

export type SpecialOrder = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  kind: string;
  quantity: number | null;
  desired_date: string | null;
  budget: number | null;
  description: string | null;
  status: SpecialOrderStatus;
  internal_notes: string | null;
  created_at: string;
};

export type Staff = {
  id: string;
  username: string;
  name: string;
  role: StaffRole;
  status: StaffStatus;
  created_at: string;
  approved_at: string | null;
  last_login_at: string | null;
};

export type StockMovement = {
  id: string;
  product_id: string;
  delta: number;
  reason: string;
  note: string | null;
  staff_name: string | null;
  created_at: string;
};

export type OrderItemOption = {
  option: string;
  item: string;
  price_delta: number;
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string | null;
  name_snapshot: string;
  unit_price: number;
  quantity: number;
  line_total: number;
  options: OrderItemOption[];
  notes: string | null;
};

export type StatusHistoryEntry = { status: OrderStatus; at: string; by: string };

export type Order = {
  id: string;
  code: string;
  channel: OrderChannel;
  status: OrderStatus;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string;
  fulfillment: FulfillmentKind;
  neighborhood_id: string | null;
  neighborhood_name: string | null;
  address_street: string | null;
  address_number: string | null;
  address_complement: string | null;
  address_reference: string | null;
  payment_method: PaymentMethod;
  change_for: number | null;
  coupon_code: string | null;
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total: number;
  notes: string | null;
  courier_id: string | null;
  status_history: StatusHistoryEntry[];
  created_at: string;
  updated_at: string;
};

export type OrderWithItems = Order & { items: OrderItem[] };

export type Customer = {
  id: string;
  name: string;
  phone: string;
  notes: string | null;
  orders_count: number;
  total_spent: number;
  last_order_at: string | null;
  created_at: string;
};

/** Item do carrinho no cliente (persistido em localStorage). */
export type CartItem = {
  /** Chave estável: produto + combinação de complementos. */
  key: string;
  product_id: string;
  name: string;
  image_url: string | null;
  unit_price: number;
  base_price: number;
  quantity: number;
  options: OrderItemOption[];
  notes: string | null;
};
