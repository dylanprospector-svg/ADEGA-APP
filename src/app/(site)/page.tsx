import {
  ArrowRight,
  Beer,
  Gift,
  GlassWater,
  Grape,
  Martini,
  MessageCircle,
  Package,
  ShoppingBag,
  Star,
  Truck,
  Wine,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { Hero } from '@/components/Hero';
import { CountUp, Marquee } from '@/components/motion';
import { ProductGrid } from '@/components/ProductGrid';
import { Reveal } from '@/components/Reveal';
import { ReviewForm } from '@/components/ReviewForm';
import { Card, EmptyState, SectionHeading, buttonClass, cn } from '@/components/ui';
import { getCatalog, getFeatured } from '@/lib/catalog';
import { formatDate } from '@/lib/format';
import { getHeroAsset, heroAssetFromUrl } from '@/lib/hero-asset';
import { storeStatus } from '@/lib/hours';
import { stagger } from '@/lib/motion';
import { getApprovedReviews } from '@/lib/reviews';
import { getSettings } from '@/lib/settings';

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Wine,
  Beer,
  Martini,
  GlassWater,
  Grape,
  Gift,
  Package,
};

/**
 * Cada categoria ganha um tom próprio nos atalhos, para a grade não ficar
 * monótona. Os fundos usam opacidade em vez de tons fixos, e o texto tem
 * variante escura — assim funcionam com fundo claro ou escuro.
 */
const CATEGORY_TONES = [
  'bg-accent/12 text-accent',
  'bg-wine/15 text-wine dark:text-rose-200',
  'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  'bg-violet-500/15 text-violet-700 dark:text-violet-300',
  'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  'bg-rose-500/15 text-rose-700 dark:text-rose-300',
];

const STEPS = [
  {
    icon: ShoppingBag,
    title: 'Escolha no cardápio',
    description:
      'Cada rótulo traz origem, uva, teor alcoólico e sugestão de harmonização. Se travar na escolha, chame a gente no WhatsApp.',
  },
  {
    icon: MessageCircle,
    title: 'Confirme pelo WhatsApp',
    description:
      'O pedido é montado como mensagem pronta. Você revisa, envia, e a loja confirma o valor final e o prazo.',
  },
  {
    icon: Truck,
    title: 'Receba ou retire',
    description:
      'Entrega no mesmo dia com taxa fixa por bairro, ou retirada no balcão sem custo. Dá para acompanhar o status por um link.',
  },
] as const;

const MARQUEE = [
  'Vinhos tintos',
  'Espumantes',
  'Cervejas especiais',
  'Destilados',
  'Kits para presente',
  'Entrega no mesmo dia',
  'Retirada no balcão',
  'Curadoria da casa',
];

export default async function LandingPage() {
  const [settings, featured, catalog, reviewData] = await Promise.all([
    getSettings(),
    getFeatured(6),
    getCatalog(),
    getApprovedReviews(6),
  ]);

  const status = storeStatus(settings);
  // A capa enviada no painel tem prioridade sobre o arquivo em /public.
  const heroAsset = settings.hero_media_url
    ? heroAssetFromUrl(settings.hero_media_url)
    : getHeroAsset();

  return (
    <>
      <Hero
        storeName={settings.store_name}
        tagline={settings.store_tagline}
        asset={heroAsset}
        statusLabel={status.label}
        isOpen={status.isOpen}
        deliveryFee={settings.default_delivery_fee}
        minOrder={settings.min_order_value}
        addressLine={settings.address_line}
      />

      {/* --- Letreiro ------------------------------------------------------- */}
      <div className="border-y border-hairline bg-surface py-3.5 font-bold text-accent">
        <Marquee items={MARQUEE} duration={42} />
      </div>

      {/* --- Atalhos de categoria ------------------------------------------ */}
      {catalog.length > 0 ? (
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <Reveal variant="up">
            <SectionHeading
              eyebrow="Navegue rápido"
              title="O que você procura hoje?"
              description="Vá direto à prateleira certa. Cada categoria abre no cardápio completo."
            />
          </Reveal>

          <div className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
            {catalog.map((category, index) => {
              const Icon = category.icon ? CATEGORY_ICONS[category.icon] : Wine;
              const tone = CATEGORY_TONES[index % CATEGORY_TONES.length];

              return (
                <Reveal key={category.id} variant="pop" delay={stagger(index, 70)}>
                  <Link
                    href={`/cardapio#categoria-${category.slug}`}
                    className="hover-lift group flex h-full flex-col items-start gap-4 rounded-card bg-surface p-5 shadow-soft"
                  >
                    <span
                      className={cn(
                        'flex size-14 items-center justify-center rounded-2xl transition-transform duration-500 ease-[var(--ease-out-back)] group-hover:scale-110 group-hover:-rotate-6',
                        tone,
                      )}
                    >
                      <Icon size={24} strokeWidth={2} />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-display text-lg leading-tight font-bold text-ink">
                        {category.name}
                      </span>
                      <span className="mt-1 block text-xs font-semibold text-muted-soft">
                        {category.products.length}{' '}
                        {category.products.length === 1 ? 'rótulo' : 'rótulos'}
                      </span>
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* --- Destaques ------------------------------------------------------ */}
      {featured.length > 0 ? (
        <section id="destaques" className="scroll-mt-28 bg-tint py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Reveal variant="up">
              <div className="flex flex-wrap items-end justify-between gap-6">
                <SectionHeading
                  align="left"
                  eyebrow="Seleção da casa"
                  title="Rótulos em destaque"
                  description="O que estamos recomendando esta semana, com preço e estoque atualizados na hora."
                />
                <Link href="/cardapio" className={buttonClass('soft', 'md', 'shrink-0')}>
                  Ver tudo
                  <ArrowRight size={16} strokeWidth={2.5} />
                </Link>
              </div>
            </Reveal>

            <ProductGrid products={featured} className="mt-12" />
          </div>
        </section>
      ) : null}

      {/* --- Como funciona -------------------------------------------------- */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <Reveal variant="up">
          <SectionHeading
            eyebrow="Simples assim"
            title="Como funciona"
            description="Três passos entre escolher a garrafa e abrir ela em casa."
          />
        </Reveal>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <Reveal key={step.title} variant="up" delay={stagger(index, 110)}>
              <Card className="hover-lift group relative h-full overflow-hidden p-7">
                {/* Número grande de fundo, marcando a ordem dos passos. */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-3 right-3 font-display text-8xl leading-none font-bold text-accent/8 transition-transform duration-500 ease-[var(--ease-out-back)] group-hover:scale-110"
                >
                  {index + 1}
                </span>

                <span className="relative flex size-14 items-center justify-center rounded-2xl bg-accent text-surface shadow-glow transition-transform duration-500 ease-[var(--ease-out-back)] group-hover:scale-110 group-hover:-rotate-6">
                  <step.icon size={24} strokeWidth={2.25} />
                </span>

                <h3 className="relative mt-6 font-display text-2xl leading-snug">{step.title}</h3>
                <p className="relative mt-3 text-sm leading-relaxed text-muted">
                  {step.description}
                </p>
              </Card>
            </Reveal>
          ))}
        </div>
      </section>

      {/* --- Encomendas especiais ------------------------------------------- */}
      {settings.special_orders_enabled ? (
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24">
          <Reveal variant="pop">
            <div className="relative overflow-hidden rounded-[2rem] bg-wine px-8 py-12 text-white shadow-lift sm:px-14 sm:py-16">
              <span
                aria-hidden="true"
                className="blob animate-blob top-[-30%] right-[-10%] size-[26rem] bg-accent/50"
              />

              <div className="relative grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:items-center">
                <div>
                  <span className="inline-flex items-center gap-2 rounded-pill bg-white/15 px-4 py-2 text-xs font-bold tracking-wide uppercase">
                    <Gift size={14} strokeWidth={2.5} />
                    Eventos e atacado
                  </span>

                  <h2 className="mt-6 font-display text-4xl leading-[1.06] text-balance sm:text-5xl">
                    Fechamos caixas e kits sob encomenda
                  </h2>

                  <p className="mt-5 max-w-xl text-base leading-relaxed text-white/80">
                    Casamento, confraternização, presente corporativo ou reposição de carta de
                    vinhos. Você diz quantidade e data; a gente monta a proposta e retorna com o
                    orçamento. Sem pagamento antecipado.
                  </p>

                  <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                    {[
                      'A partir de uma caixa fechada',
                      'Gravação de rótulo personalizada',
                      'Condições especiais no atacado',
                      'Entrega programada para o evento',
                    ].map((line, index) => (
                      <Reveal key={line} variant="left" delay={stagger(index, 80)} as="li">
                        <span className="flex items-center gap-2.5 text-sm font-medium text-white/90">
                          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white/20">
                            <ArrowRight size={12} strokeWidth={3} />
                          </span>
                          {line}
                        </span>
                      </Reveal>
                    ))}
                  </ul>
                </div>

                <div className="lg:justify-self-end">
                  <Link
                    href="/encomendas"
                    className="sheen inline-flex h-14 w-full items-center justify-center gap-2 rounded-pill bg-white px-8 text-base font-bold text-wine shadow-lift transition-transform duration-300 ease-[var(--ease-out-back)] hover:scale-105 lg:w-auto"
                  >
                    Solicitar orçamento
                    <ArrowRight size={18} strokeWidth={2.75} />
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      ) : null}

      {/* --- Avaliações ----------------------------------------------------- */}
      {settings.reviews_enabled ? (
        <section id="avaliacoes" className="scroll-mt-28 bg-surface py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Reveal variant="up">
              <SectionHeading eyebrow="Quem já comprou" title="Avaliações de clientes" />
            </Reveal>

            {reviewData.total > 0 ? (
              <Reveal variant="pop" delay={120}>
                <div className="mx-auto mt-10 flex w-fit items-center gap-5 rounded-card bg-tint px-8 py-5">
                  <CountUp
                    to={reviewData.average}
                    decimals={1}
                    className="font-display text-6xl leading-none font-bold text-accent tabular-nums"
                  />
                  <div className="text-left">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((value) => (
                        <Star
                          key={value}
                          size={16}
                          className={cn(
                            value <= Math.round(reviewData.average)
                              ? 'fill-accent text-accent'
                              : 'fill-ink/15 text-ink/15',
                          )}
                        />
                      ))}
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-muted">
                      <CountUp to={reviewData.total} className="tabular-nums" />{' '}
                      {reviewData.total === 1 ? 'avaliação' : 'avaliações'}
                    </p>
                  </div>
                </div>
              </Reveal>
            ) : null}

            <div className="mt-12 grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-start">
              <div>
                {reviewData.reviews.length === 0 ? (
                  <EmptyState
                    icon={<Star size={28} strokeWidth={2} />}
                    title="Nenhuma avaliação publicada"
                    description="As avaliações aparecem aqui depois de conferidas pela equipe."
                  />
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2">
                    {reviewData.reviews.map((review, index) => (
                      <Reveal key={review.id} variant="up" delay={stagger(index, 90)}>
                        <Card className="hover-lift flex h-full flex-col p-6">
                          <div
                            className="flex items-center gap-0.5"
                            aria-label={`${review.rating} de 5`}
                          >
                            {[1, 2, 3, 4, 5].map((value) => (
                              <Star
                                key={value}
                                size={15}
                                className={cn(
                                  value <= review.rating
                                    ? 'fill-accent text-accent'
                                    : 'fill-ink/12 text-ink/12',
                                )}
                              />
                            ))}
                          </div>

                          {review.comment ? (
                            <p className="mt-4 flex-1 text-[0.9375rem] leading-relaxed text-ink/85">
                              {review.comment}
                            </p>
                          ) : (
                            <p className="mt-4 flex-1 text-sm text-muted-soft">
                              Avaliação sem comentário.
                            </p>
                          )}

                          <footer className="mt-5 flex items-center gap-3 border-t border-hairline pt-4">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent/12 font-display text-base font-bold text-accent">
                              {review.customer_name.trim().charAt(0).toUpperCase()}
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-semibold text-ink">
                                {review.customer_name}
                              </span>
                              <span className="block text-xs text-muted-soft">
                                {formatDate(review.created_at)}
                              </span>
                            </span>
                          </footer>
                        </Card>
                      </Reveal>
                    ))}
                  </div>
                )}
              </div>

              <Reveal variant="right" delay={160}>
                <ReviewForm />
              </Reveal>
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
