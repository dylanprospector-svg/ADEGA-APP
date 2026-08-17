import type { CatalogCategory, CatalogProduct } from './types';

/**
 * Catálogo de demonstração.
 *
 * Usado APENAS enquanto o Supabase não está configurado, para que o site abra
 * navegável no primeiro `npm run dev`. Depois de rodar supabase/schema.sql, o
 * catálogo real do banco substitui isto automaticamente.
 */
const now = new Date(0).toISOString();

function product(input: {
  slug: string;
  name: string;
  description: string;
  origin: string;
  grape: string;
  abv: number | null;
  volume: number;
  pairing: string;
  price: number;
  from?: number;
  stock?: number;
  featured?: boolean;
}): CatalogProduct {
  const promo = input.from != null;
  return {
    id: `demo-${input.slug}`,
    category_id: null,
    name: input.name,
    slug: input.slug,
    description: input.description,
    origin: input.origin,
    grape: input.grape,
    abv: input.abv,
    volume_ml: input.volume,
    pairing: input.pairing,
    price: input.price,
    compare_at_price: input.from ?? null,
    cost: null,
    image_url: null,
    is_available: true,
    track_stock: true,
    stock: input.stock ?? 12,
    min_stock: 3,
    is_featured: input.featured ?? false,
    sort_order: 0,
    created_at: now,
    updated_at: now,
    options: [],
    effective_price: input.price,
    list_price: promo ? (input.from as number) : null,
    promo_label: promo ? 'Oferta' : null,
    in_stock: (input.stock ?? 12) > 0,
  };
}

function category(
  slug: string,
  name: string,
  icon: string,
  order: number,
  products: CatalogProduct[],
): CatalogCategory {
  return {
    id: `demo-cat-${slug}`,
    name,
    slug,
    description: null,
    icon,
    sort_order: order,
    is_active: true,
    products: products.map((p) => ({ ...p, category_id: `demo-cat-${slug}` })),
  };
}

export const DEMO_CATALOG: CatalogCategory[] = [
  category('vinhos-tintos', 'Vinhos Tintos', 'Wine', 10, [
    product({
      slug: 'malbec-reserva',
      name: 'Malbec Reserva',
      description:
        'Tinto de corpo médio para pleno, com notas de ameixa madura, baunilha e um final levemente especiado. Doze meses em barrica de carvalho francês.',
      origin: 'Mendoza, Argentina',
      grape: 'Malbec',
      abv: 14,
      volume: 750,
      pairing: 'Carnes vermelhas grelhadas, cordeiro, queijos curados.',
      price: 129.9,
      from: 159.9,
      stock: 24,
      featured: true,
    }),
    product({
      slug: 'cabernet-gran-terroir',
      name: 'Cabernet Sauvignon Gran Terroir',
      description:
        'Estrutura firme e taninos elegantes. Cassis, pimenta preta e cedro. Guarda de até oito anos.',
      origin: 'Valle del Maipo, Chile',
      grape: 'Cabernet Sauvignon',
      abv: 13.5,
      volume: 750,
      pairing: 'Costela assada, risoto de funghi, parmesão.',
      price: 98,
      stock: 30,
      featured: true,
    }),
  ]),
  category('vinhos-brancos', 'Vinhos Brancos', 'Wine', 20, [
    product({
      slug: 'chardonnay-barrica',
      name: 'Chardonnay Barrica',
      description:
        'Branco untuoso com passagem por madeira. Pêssego, manteiga e amêndoas torradas.',
      origin: 'Casablanca, Chile',
      grape: 'Chardonnay',
      abv: 13,
      volume: 750,
      pairing: 'Peixes de carne firme, massas com molho branco, aves.',
      price: 87.5,
      from: 104,
      stock: 18,
    }),
    product({
      slug: 'sauvignon-blanc-costeiro',
      name: 'Sauvignon Blanc Costeiro',
      description:
        'Vibrante e mineral. Maracujá, limão siciliano e capim-limão. Acidez marcante.',
      origin: 'Marlborough, Nova Zelândia',
      grape: 'Sauvignon Blanc',
      abv: 12.5,
      volume: 750,
      pairing: 'Ostras, ceviche, saladas cítricas.',
      price: 112,
      stock: 12,
    }),
  ]),
  category('espumantes', 'Espumantes', 'GlassWater', 40, [
    product({
      slug: 'champagne-brut-tradicao',
      name: 'Champagne Brut Tradição',
      description:
        'Método tradicional, perlage fina e persistente. Brioche, maçã verde e avelã.',
      origin: 'Champagne, França',
      grape: 'Chardonnay / Pinot Noir',
      abv: 12,
      volume: 750,
      pairing: 'Aperitivo, frutos do mar, brindes.',
      price: 389,
      from: 449,
      stock: 6,
      featured: true,
    }),
    product({
      slug: 'prosecco-extra-dry',
      name: 'Prosecco Extra Dry',
      description: 'Leve, floral e frutado. Pera, maçã e flor de acácia. Borbulha delicada.',
      origin: 'Veneto, Itália',
      grape: 'Glera',
      abv: 11,
      volume: 750,
      pairing: 'Aperitivos, frituras leves, sobremesas de fruta.',
      price: 79.9,
      stock: 36,
    }),
  ]),
  category('cervejas-especiais', 'Cervejas Especiais', 'Beer', 50, [
    product({
      slug: 'ipa-artesanal',
      name: 'India Pale Ale Artesanal',
      description: 'IPA de amargor equilibrado, aroma cítrico e resinoso. Lúpulos americanos.',
      origin: 'Brasil',
      grape: 'IPA',
      abv: 6.2,
      volume: 473,
      pairing: 'Hambúrguer, comida apimentada, queijos azuis.',
      price: 24.9,
      stock: 48,
    }),
    product({
      slug: 'stout-imperial-barrel-aged',
      name: 'Stout Imperial Barrel Aged',
      description:
        'Escura, densa e envolvente. Café, chocolate amargo e baunilha da barrica de bourbon.',
      origin: 'Brasil',
      grape: 'Imperial Stout',
      abv: 10.5,
      volume: 500,
      pairing: 'Sobremesas de chocolate, charutos, queijos intensos.',
      price: 64,
      from: 78,
      stock: 0,
      featured: true,
    }),
  ]),
  category('destilados', 'Destilados', 'Martini', 60, [
    product({
      slug: 'single-malt-12-anos',
      name: 'Single Malt 12 Anos',
      description:
        'Maltado único, doze anos em carvalho. Mel, maçã assada e leve toque defumado.',
      origin: 'Speyside, Escócia',
      grape: 'Single Malt Whisky',
      abv: 40,
      volume: 700,
      pairing: 'Puro, com pedra de gelo ou charuto.',
      price: 349,
      from: 399,
      stock: 8,
      featured: true,
    }),
    product({
      slug: 'gin-london-dry-botanico',
      name: 'Gin London Dry Botânico',
      description: 'Onze botânicos, junípero em primeiro plano, final cítrico e seco.',
      origin: 'Inglaterra',
      grape: 'London Dry Gin',
      abv: 47,
      volume: 750,
      pairing: 'Gin tônica, Negroni, Martini.',
      price: 169,
      stock: 15,
    }),
  ]),
  category('combos-e-kits', 'Combos e Kits', 'Gift', 70, [
    product({
      slug: 'kit-degustacao-tintos',
      name: 'Kit Degustação Tintos',
      description:
        'Três tintos selecionados pela casa, com fichas de degustação e sugestões de harmonização.',
      origin: 'Seleção da casa',
      grape: 'Tintos variados',
      abv: null,
      volume: 2250,
      pairing: 'Jantar entre amigos, presente corporativo.',
      price: 289,
      from: 349,
      stock: 7,
      featured: true,
    }),
  ]),
];
