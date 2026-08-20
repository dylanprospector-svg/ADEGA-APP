-- ===========================================================================
--  ADEGA "SEM NOME" — schema completo (Supabase / Postgres)
--  Rode este arquivo inteiro no SQL Editor do Supabase.
--  É idempotente: pode rodar de novo sem quebrar.
-- ===========================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------
do $$ begin
  create type fulfillment_kind as enum ('delivery', 'pickup');
exception when duplicate_object then null; end $$;

do $$ begin
  create type order_status as enum (
    'novo', 'aceito', 'preparando', 'pronto', 'em_rota', 'entregue', 'cancelado'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type order_channel as enum ('web', 'pdv');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_method as enum ('pix', 'cartao_entrega', 'dinheiro');
exception when duplicate_object then null; end $$;

do $$ begin
  create type coupon_kind as enum ('percent', 'fixed');
exception when duplicate_object then null; end $$;

do $$ begin
  -- owner  : dono, acesso total + gestão de equipe
  -- manager: gerente, acesso total operacional
  -- stock  : repositor, SOMENTE estoque e disponibilidade
  create type staff_role as enum ('owner', 'manager', 'stock');
exception when duplicate_object then null; end $$;

do $$ begin
  create type staff_status as enum ('pending', 'active', 'disabled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type option_kind as enum ('single', 'multi');
exception when duplicate_object then null; end $$;

do $$ begin
  create type special_order_status as enum ('novo', 'em_contato', 'orcado', 'fechado', 'perdido');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Trigger utilitário: updated_at
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ===========================================================================
-- SETTINGS — a única linha que define nome, logo, cores e contatos da loja.
-- Trocar o nome "SEM NOME" depois = editar esta linha pelo painel.
-- ===========================================================================
create table if not exists public.settings (
  id                  smallint primary key default 1 check (id = 1),
  store_name          text not null default 'SEM NOME',
  store_tagline       text not null default 'Adega, vinhos e destilados',
  logo_url            text,
  -- Imagem ou video de capa da home, enviado pelo painel.
  hero_media_url      text,
  -- Identidade visual: alterada pelo painel, aplicada como CSS variables.
  color_base          text not null default '#141216',
  color_surface       text not null default '#1E1B21',
  color_accent        text not null default '#FF4D6D',
  color_wine          text not null default '#7A1E33',
  color_text          text not null default '#F2EEF2',
  -- Contato / integrações
  whatsapp_number     text not null default '5500000000000',
  instagram_handle    text,
  pix_key             text,
  pix_holder          text,
  address_line        text,
  -- Operação
  default_delivery_fee numeric(10,2) not null default 8.00,
  min_order_value      numeric(10,2) not null default 30.00,
  pickup_enabled       boolean not null default true,
  delivery_enabled     boolean not null default true,
  -- Horário: manual (is_open_manual) ou automático pela tabela de horários
  hours_mode          text not null default 'auto' check (hours_mode in ('auto','manual')),
  is_open_manual      boolean not null default true,
  -- opening_hours: [{ weekday:0..6, open:"18:00", close:"23:30", closed:false }]
  opening_hours       jsonb not null default '[]'::jsonb,
  closed_message      text not null default 'Estamos fechados neste momento. Confira nossos horários de funcionamento.',
  -- Liga/desliga de recursos
  coupons_enabled     boolean not null default true,
  reviews_enabled     boolean not null default true,
  special_orders_enabled boolean not null default true,
  age_gate_enabled    boolean not null default true,
  -- Banner promocional do topo
  banner_enabled      boolean not null default false,
  banner_text         text,
  banner_coupon       text,
  -- Legal
  responsible_notice  text not null default 'Venda proibida para menores de 18 anos. Aprecie com moderação.',
  updated_at          timestamptz not null default now()
);

insert into public.settings (id) values (1) on conflict (id) do nothing;

-- Instalacoes anteriores a esta coluna.
alter table public.settings add column if not exists hero_media_url text;

drop trigger if exists settings_touch on public.settings;
create trigger settings_touch before update on public.settings
  for each row execute function public.touch_updated_at();

-- ===========================================================================
-- CATÁLOGO
-- ===========================================================================
create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  description text,
  -- nome do ícone lucide-react (ex: 'Wine', 'Beer', 'Martini')
  icon        text,
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.products (
  id                 uuid primary key default gen_random_uuid(),
  category_id        uuid references public.categories(id) on delete set null,
  name               text not null,
  slug               text not null unique,
  description        text,
  -- ficha técnica da bebida
  origin             text,          -- país / região
  grape              text,          -- uva ou tipo (IPA, Single Malt...)
  abv                numeric(4,1),  -- teor alcoólico %
  volume_ml          integer,
  pairing            text,          -- harmonização
  price              numeric(10,2) not null check (price >= 0),
  compare_at_price   numeric(10,2) check (compare_at_price >= 0), -- preço "de"
  cost               numeric(10,2) check (cost >= 0),
  image_url          text,
  is_available       boolean not null default true,
  track_stock        boolean not null default true,
  stock              integer not null default 0,
  min_stock          integer not null default 3,
  is_featured        boolean not null default false,
  sort_order         integer not null default 0,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index if not exists products_category_idx on public.products(category_id);
create index if not exists products_available_idx on public.products(is_available);

drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

-- Complementos / variações (ex: "Embalagem presente", "Gravação de rótulo")
create table if not exists public.product_options (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products(id) on delete cascade,
  name        text not null,
  kind        option_kind not null default 'single',
  is_required boolean not null default false,
  max_select  integer not null default 1,
  sort_order  integer not null default 0
);
create index if not exists product_options_product_idx on public.product_options(product_id);

create table if not exists public.product_option_items (
  id           uuid primary key default gen_random_uuid(),
  option_id    uuid not null references public.product_options(id) on delete cascade,
  name         text not null,
  price_delta  numeric(10,2) not null default 0,
  is_available boolean not null default true,
  sort_order   integer not null default 0
);
create index if not exists option_items_option_idx on public.product_option_items(option_id);

-- Promoções com preço "de/por" e janela de validade
create table if not exists public.promotions (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products(id) on delete cascade,
  label       text,
  promo_price numeric(10,2) not null check (promo_price >= 0),
  starts_at   timestamptz not null default now(),
  ends_at     timestamptz,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
create index if not exists promotions_product_idx on public.promotions(product_id);

-- Histórico de reposição de estoque
create table if not exists public.stock_movements (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  delta      integer not null,
  reason     text not null default 'ajuste', -- reposicao | venda | perda | ajuste
  note       text,
  staff_name text,
  created_at timestamptz not null default now()
);
create index if not exists stock_movements_product_idx on public.stock_movements(product_id, created_at desc);

-- ===========================================================================
-- ENTREGA
-- ===========================================================================
create table if not exists public.neighborhoods (
  id           uuid primary key default gen_random_uuid(),
  name         text not null unique,
  delivery_fee numeric(10,2) not null default 0,
  min_order    numeric(10,2) not null default 0,
  eta_minutes  integer not null default 45,
  is_active    boolean not null default true,
  sort_order   integer not null default 0
);

create table if not exists public.couriers (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  phone      text,
  vehicle    text,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

-- ===========================================================================
-- CUPONS
-- ===========================================================================
create table if not exists public.coupons (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique,
  kind       coupon_kind not null default 'percent',
  value      numeric(10,2) not null check (value > 0),
  min_order  numeric(10,2) not null default 0,
  max_uses   integer,
  uses       integer not null default 0,
  starts_at  timestamptz not null default now(),
  expires_at timestamptz,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

-- ===========================================================================
-- CLIENTES E PEDIDOS
-- ===========================================================================
create table if not exists public.customers (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  phone       text not null unique,
  notes       text,
  orders_count integer not null default 0,
  total_spent numeric(12,2) not null default 0,
  last_order_at timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists customers_phone_idx on public.customers(phone);

create table if not exists public.orders (
  id              uuid primary key default gen_random_uuid(),
  code            text not null unique,           -- código curto de acompanhamento
  channel         order_channel not null default 'web',
  status          order_status not null default 'novo',
  customer_id     uuid references public.customers(id) on delete set null,
  customer_name   text not null,
  customer_phone  text not null,
  fulfillment     fulfillment_kind not null default 'delivery',
  neighborhood_id uuid references public.neighborhoods(id) on delete set null,
  address_street  text,
  address_number  text,
  address_complement text,
  address_reference text,
  neighborhood_name text,
  payment_method  payment_method not null default 'pix',
  change_for      numeric(10,2),                  -- troco para (dinheiro)
  coupon_code     text,
  subtotal        numeric(10,2) not null default 0,
  delivery_fee    numeric(10,2) not null default 0,
  discount        numeric(10,2) not null default 0,
  total           numeric(10,2) not null default 0,
  notes           text,
  courier_id      uuid references public.couriers(id) on delete set null,
  -- [{ status, at, by }]
  status_history  jsonb not null default '[]'::jsonb,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists orders_created_idx on public.orders(created_at desc);
create index if not exists orders_status_idx on public.orders(status);
create index if not exists orders_phone_idx on public.orders(customer_phone);

drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

create table if not exists public.order_items (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references public.orders(id) on delete cascade,
  product_id    uuid references public.products(id) on delete set null,
  name_snapshot text not null,
  unit_price    numeric(10,2) not null,
  quantity      integer not null check (quantity > 0),
  line_total    numeric(10,2) not null,
  -- [{ option, item, price_delta }]
  options       jsonb not null default '[]'::jsonb,
  notes         text
);
create index if not exists order_items_order_idx on public.order_items(order_id);

-- ===========================================================================
-- AVALIAÇÕES
-- ===========================================================================
create table if not exists public.reviews (
  id            uuid primary key default gen_random_uuid(),
  customer_name text not null,
  rating        smallint not null check (rating between 1 and 5),
  comment       text,
  product_id    uuid references public.products(id) on delete set null,
  is_approved   boolean not null default false,
  created_at    timestamptz not null default now()
);
create index if not exists reviews_approved_idx on public.reviews(is_approved, created_at desc);

-- ===========================================================================
-- ENCOMENDAS ESPECIAIS (kits para eventos / atacado)
-- ===========================================================================
create table if not exists public.special_orders (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  phone        text not null,
  email        text,
  kind         text not null default 'evento',  -- evento | atacado | presente
  quantity     integer,
  desired_date date,
  budget       numeric(10,2),
  description  text,
  status       special_order_status not null default 'novo',
  internal_notes text,
  created_at   timestamptz not null default now()
);
create index if not exists special_orders_status_idx on public.special_orders(status, created_at desc);

-- ===========================================================================
-- EQUIPE (autenticação do painel)
-- ===========================================================================
create table if not exists public.staff (
  id            uuid primary key default gen_random_uuid(),
  username      text not null unique,
  name          text not null,
  password_hash text not null,
  role          staff_role not null default 'stock',
  status        staff_status not null default 'pending',
  created_at    timestamptz not null default now(),
  approved_at   timestamptz,
  last_login_at timestamptz
);

-- ===========================================================================
-- AUDITORIA DO ASSISTENTE DE IA
-- Toda ação que a IA executa no sistema fica registrada aqui.
-- ===========================================================================
create table if not exists public.ai_actions (
  id         uuid primary key default gen_random_uuid(),
  actor      text not null,            -- quem estava logado
  tool       text not null,            -- nome da ação executada
  arguments  jsonb not null default '{}'::jsonb,
  result     jsonb,
  confirmed  boolean not null default false,
  succeeded  boolean not null default false,
  error      text,
  created_at timestamptz not null default now()
);
create index if not exists ai_actions_created_idx on public.ai_actions(created_at desc);

-- ===========================================================================
-- ROW LEVEL SECURITY
-- Regra geral: o público (anon) só lê o que faz sentido ser vitrine.
-- Escrita pública é permitida apenas em avaliações e encomendas especiais,
-- e ambas entram como "pendente" para moderação.
-- O painel administrativo NÃO usa a chave anon: ele passa pela service role
-- no servidor, atrás do nosso próprio login. Service role ignora RLS.
-- ===========================================================================
alter table public.settings             enable row level security;
alter table public.categories           enable row level security;
alter table public.products             enable row level security;
alter table public.product_options      enable row level security;
alter table public.product_option_items enable row level security;
alter table public.promotions           enable row level security;
alter table public.stock_movements      enable row level security;
alter table public.neighborhoods        enable row level security;
alter table public.couriers             enable row level security;
alter table public.coupons              enable row level security;
alter table public.customers            enable row level security;
alter table public.orders               enable row level security;
alter table public.order_items          enable row level security;
alter table public.reviews              enable row level security;
alter table public.special_orders       enable row level security;
alter table public.staff                enable row level security;
alter table public.ai_actions           enable row level security;

-- ---- Leitura pública (vitrine) --------------------------------------------
drop policy if exists settings_public_read on public.settings;
create policy settings_public_read on public.settings
  for select to anon, authenticated using (true);

drop policy if exists categories_public_read on public.categories;
create policy categories_public_read on public.categories
  for select to anon, authenticated using (is_active);

-- Produtos indisponíveis/esgotados continuam visíveis (aparecem como
-- "esgotado" no cardápio); quem controla a vitrine é is_available.
drop policy if exists products_public_read on public.products;
create policy products_public_read on public.products
  for select to anon, authenticated using (true);

drop policy if exists product_options_public_read on public.product_options;
create policy product_options_public_read on public.product_options
  for select to anon, authenticated using (true);

drop policy if exists option_items_public_read on public.product_option_items;
create policy option_items_public_read on public.product_option_items
  for select to anon, authenticated using (true);

drop policy if exists promotions_public_read on public.promotions;
create policy promotions_public_read on public.promotions
  for select to anon, authenticated using (
    is_active and starts_at <= now() and (ends_at is null or ends_at >= now())
  );

drop policy if exists neighborhoods_public_read on public.neighborhoods;
create policy neighborhoods_public_read on public.neighborhoods
  for select to anon, authenticated using (is_active);

drop policy if exists reviews_public_read on public.reviews;
create policy reviews_public_read on public.reviews
  for select to anon, authenticated using (is_approved);

-- ---- Escrita pública controlada -------------------------------------------
-- Avaliação entra sempre pendente de aprovação.
drop policy if exists reviews_public_insert on public.reviews;
create policy reviews_public_insert on public.reviews
  for insert to anon, authenticated with check (is_approved = false);

-- Encomenda especial entra sempre como 'novo' e sem notas internas.
drop policy if exists special_orders_public_insert on public.special_orders;
create policy special_orders_public_insert on public.special_orders
  for insert to anon, authenticated with check (status = 'novo' and internal_notes is null);

-- ---- Sem política = sem acesso público ------------------------------------
-- coupons, customers, orders, order_items, couriers, stock_movements, staff e
-- ai_actions ficam sem policy para anon de propósito: cupom é validado no
-- servidor, pedido é criado e consultado no servidor pelo código de
-- acompanhamento, e dados de equipe/custos nunca saem do painel.

-- ===========================================================================
-- Bucket de imagens de produto (leitura pública, escrita só service role)
-- ===========================================================================
insert into storage.buckets (id, name, public)
values ('produtos', 'produtos', true)
on conflict (id) do nothing;

drop policy if exists produtos_public_read on storage.objects;
create policy produtos_public_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'produtos');

-- ===========================================================================
-- SEED — categorias, bairros, produtos de exemplo e horários
-- ===========================================================================
insert into public.categories (name, slug, icon, sort_order) values
  ('Vinhos Tintos',    'vinhos-tintos',    'Wine',       10),
  ('Vinhos Brancos',   'vinhos-brancos',   'Wine',       20),
  ('Rosés',            'roses',            'Wine',       30),
  ('Espumantes',       'espumantes',       'GlassWater', 40),
  ('Cervejas Especiais','cervejas-especiais','Beer',      50),
  ('Destilados',       'destilados',       'Martini',    60),
  ('Combos e Kits',    'combos-e-kits',    'Gift',       70)
on conflict (slug) do nothing;

insert into public.neighborhoods (name, delivery_fee, min_order, eta_minutes, sort_order) values
  ('Centro',        7.00,  30.00, 35, 10),
  ('Jardim Europa', 9.00,  40.00, 45, 20),
  ('Vila Nova',    12.00,  50.00, 55, 30),
  ('Alto da Serra',15.00,  60.00, 70, 40)
on conflict (name) do nothing;

update public.settings set opening_hours = '[
  {"weekday":0,"open":"17:00","close":"22:00","closed":false},
  {"weekday":1,"open":"10:00","close":"22:00","closed":true},
  {"weekday":2,"open":"10:00","close":"22:00","closed":false},
  {"weekday":3,"open":"10:00","close":"22:00","closed":false},
  {"weekday":4,"open":"10:00","close":"23:00","closed":false},
  {"weekday":5,"open":"10:00","close":"23:59","closed":false},
  {"weekday":6,"open":"10:00","close":"23:59","closed":false}
]'::jsonb
where id = 1 and opening_hours = '[]'::jsonb;

-- Produtos de exemplo (só na primeira execução)
insert into public.products
  (category_id, name, slug, description, origin, grape, abv, volume_ml, pairing, price, compare_at_price, cost, stock, is_featured)
select c.id, v.name, v.slug, v.description, v.origin, v.grape, v.abv, v.volume_ml, v.pairing,
       v.price, v.compare_at_price, v.cost, v.stock, v.is_featured
from (values
  ('vinhos-tintos', 'Malbec Reserva', 'malbec-reserva',
   'Tinto de corpo médio para pleno, com notas de ameixa madura, baunilha e um final levemente especiado. Doze meses em barrica de carvalho francês.',
   'Mendoza, Argentina', 'Malbec', 14.0, 750, 'Carnes vermelhas grelhadas, cordeiro, queijos curados.',
   129.90, 159.90, 68.00, 24, true),
  ('vinhos-tintos', 'Cabernet Sauvignon Gran Terroir', 'cabernet-gran-terroir',
   'Estrutura firme e taninos elegantes. Cassis, pimenta preta e cedro. Guarda de até oito anos.',
   'Valle del Maipo, Chile', 'Cabernet Sauvignon', 13.5, 750, 'Costela assada, risoto de funghi, parmesão.',
   98.00, null, 52.00, 30, true),
  ('vinhos-brancos', 'Chardonnay Barrica', 'chardonnay-barrica',
   'Branco untuoso com passagem por madeira. Pêssego, manteiga e amêndoas torradas.',
   'Casablanca, Chile', 'Chardonnay', 13.0, 750, 'Peixes de carne firme, massas com molho branco, aves.',
   87.50, 104.00, 44.00, 18, false),
  ('vinhos-brancos', 'Sauvignon Blanc Costeiro', 'sauvignon-blanc-costeiro',
   'Vibrante e mineral. Maracujá, limão siciliano e capim-limão. Acidez marcante.',
   'Marlborough, Nova Zelândia', 'Sauvignon Blanc', 12.5, 750, 'Ostras, ceviche, saladas cítricas.',
   112.00, null, 61.00, 12, false),
  ('roses', 'Rosé de Provence', 'rose-de-provence',
   'Rosé pálido, seco e delicado. Morango branco, pêssego e final salino.',
   'Provence, França', 'Grenache / Cinsault', 12.5, 750, 'Entradas leves, frutos do mar, cozinha mediterrânea.',
   146.00, null, 79.00, 9, true),
  ('espumantes', 'Champagne Brut Tradição', 'champagne-brut-tradicao',
   'Método tradicional, perlage fina e persistente. Brioche, maçã verde e avelã.',
   'Champagne, França', 'Chardonnay / Pinot Noir', 12.0, 750, 'Aperitivo, frutos do mar, brindes.',
   389.00, 449.00, 230.00, 6, true),
  ('espumantes', 'Prosecco Extra Dry', 'prosecco-extra-dry',
   'Leve, floral e frutado. Pera, maçã e flor de acácia. Borbulha delicada.',
   'Veneto, Itália', 'Glera', 11.0, 750, 'Aperitivos, frituras leves, sobremesas de fruta.',
   79.90, 94.00, 41.00, 36, false),
  ('cervejas-especiais', 'India Pale Ale Artesanal', 'ipa-artesanal',
   'IPA de amargor equilibrado, aroma cítrico e resinoso. Lúpulos americanos.',
   'Brasil', 'IPA', 6.2, 473, 'Hambúrguer, comida apimentada, queijos azuis.',
   24.90, null, 11.50, 48, false),
  ('cervejas-especiais', 'Stout Imperial Barrel Aged', 'stout-imperial-barrel-aged',
   'Escura, densa e envolvente. Café, chocolate amargo e baunilha da barrica de bourbon.',
   'Brasil', 'Imperial Stout', 10.5, 500, 'Sobremesas de chocolate, charutos, queijos intensos.',
   64.00, 78.00, 33.00, 10, true),
  ('destilados', 'Single Malt 12 Anos', 'single-malt-12-anos',
   'Maltado único, doze anos em carvalho. Mel, maçã assada e leve toque defumado.',
   'Speyside, Escócia', 'Single Malt Whisky', 40.0, 700, 'Puro, com pedra de gelo ou charuto.',
   349.00, 399.00, 205.00, 8, true),
  ('destilados', 'Gin London Dry Botânico', 'gin-london-dry-botanico',
   'Onze botânicos, junípero em primeiro plano, final cítrico e seco.',
   'Inglaterra', 'London Dry Gin', 47.0, 750, 'Gin tônica, Negroni, Martini.',
   169.00, null, 92.00, 15, false),
  ('destilados', 'Cachaça Envelhecida em Amburana', 'cachaca-amburana',
   'Três anos em amburana. Canela, baunilha e madeira doce.',
   'Minas Gerais, Brasil', 'Cachaça', 40.0, 700, 'Pura, em drinques autorais ou caipirinha nobre.',
   118.00, 139.00, 62.00, 20, false),
  ('combos-e-kits', 'Kit Degustação Tintos', 'kit-degustacao-tintos',
   'Três tintos selecionados pela casa, com fichas de degustação e sugestões de harmonização.',
   'Seleção da casa', 'Tintos variados', null, 2250, 'Jantar entre amigos, presente corporativo.',
   289.00, 349.00, 168.00, 7, true),
  ('combos-e-kits', 'Kit Gin Tônica Completo', 'kit-gin-tonica',
   'Gin London Dry, duas tônicas premium e mix de botânicos desidratados.',
   'Seleção da casa', 'Gin', null, 1500, 'Happy hour em casa, presente.',
   239.00, null, 132.00, 11, false)
) as v(cat_slug, name, slug, description, origin, grape, abv, volume_ml, pairing, price, compare_at_price, cost, stock, is_featured)
join public.categories c on c.slug = v.cat_slug
on conflict (slug) do nothing;

-- Complementos de exemplo nos kits e no champagne
do $$
declare
  p record;
  opt_id uuid;
begin
  for p in
    select id from public.products
    where slug in ('kit-degustacao-tintos','kit-gin-tonica','champagne-brut-tradicao','single-malt-12-anos')
  loop
    if not exists (select 1 from public.product_options where product_id = p.id) then
      insert into public.product_options (product_id, name, kind, is_required, sort_order)
      values (p.id, 'Embalagem', 'single', true, 10)
      returning id into opt_id;

      insert into public.product_option_items (option_id, name, price_delta, sort_order) values
        (opt_id, 'Sem caixa presente', 0, 10),
        (opt_id, 'Caixa presente com laço', 18.00, 20),
        (opt_id, 'Caixa de madeira personalizada', 49.00, 30);

      insert into public.product_options (product_id, name, kind, is_required, max_select, sort_order)
      values (p.id, 'Personalização', 'multi', false, 2, 20)
      returning id into opt_id;

      insert into public.product_option_items (option_id, name, price_delta, sort_order) values
        (opt_id, 'Gravação de rótulo para evento', 35.00, 10),
        (opt_id, 'Cartão manuscrito com mensagem', 9.00, 20);
    end if;
  end loop;
end $$;

insert into public.coupons (code, kind, value, min_order, expires_at) values
  ('PRIMEIRATACA', 'percent', 10, 100.00, now() + interval '90 days'),
  ('FRETEZERO',    'fixed',   12, 150.00, now() + interval '60 days')
on conflict (code) do nothing;

insert into public.couriers (name, phone, vehicle) values
  ('Entregador 1', '', 'Moto'),
  ('Entregador 2', '', 'Carro')
on conflict do nothing;

insert into public.reviews (customer_name, rating, comment, is_approved) values
  ('Marina A.', 5, 'Seleção impecável e entrega rápida. O Malbec Reserva superou a expectativa.', true),
  ('Rodrigo P.', 5, 'Atendimento atencioso, souberam indicar exatamente o que eu procurava para o jantar.', true),
  ('Camila S.', 4, 'Kit de degustação muito bem montado, embalagem cuidadosa. Voltarei a comprar.', true)
on conflict do nothing;
