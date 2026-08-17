import { ArrowRight, BookOpen, PackageCheck, ScrollText, Star, Truck } from 'lucide-react';
import Link from 'next/link';
import { Hero } from '@/components/Hero';
import { ProductGrid } from '@/components/ProductGrid';
import { Reveal } from '@/components/Reveal';
import { ReviewForm } from '@/components/ReviewForm';
import { Card, EmptyState, SectionHeading, buttonClass, cn } from '@/components/ui';
import { getFeatured } from '@/lib/catalog';
import { formatDate } from '@/lib/format';
import { getHeroAsset } from '@/lib/hero-asset';
import { storeStatus } from '@/lib/hours';
import { stagger } from '@/lib/motion';
import { getApprovedReviews } from '@/lib/reviews';
import { getSettings } from '@/lib/settings';

const PILLARS = [
  {
    icon: BookOpen,
    title: 'Curadoria com critério',
    description:
      'Cada rótulo entra na prateleira depois de ser provado. Nada de catálogo genérico: você encontra origem, uva, teor alcoólico e sugestão de harmonização em todos os produtos.',
  },
  {
    icon: Truck,
    title: 'Entrega no mesmo dia',
    description:
      'Taxa definida por bairro, sem surpresa no fechamento. Você acompanha o andamento do pedido por um link próprio, do aceite até a entrega.',
  },
  {
    icon: PackageCheck,
    title: 'Presentes e eventos',
    description:
      'Embalagem presente, gravação de rótulo e fechamento de caixas para casamentos, confraternizações e compras no atacado.',
  },
] as const;

export default async function LandingPage() {
  const [settings, featured, reviewData] = await Promise.all([
    getSettings(),
    getFeatured(6),
    getApprovedReviews(6),
  ]);

  const status = storeStatus(settings);
  const heroAsset = getHeroAsset();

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

      {/* --- Pilares -------------------------------------------------------- */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <Reveal>
          <SectionHeading
            eyebrow="Por que comprar aqui"
            title="Uma adega, não uma prateleira de conveniência"
            description="Trabalhamos com produtores que conhecemos e explicamos o que estamos vendendo. Se você não sabe o que escolher, a gente escolhe com você."
          />
        </Reveal>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {PILLARS.map((pillar, index) => (
            <Reveal key={pillar.title} delay={stagger(index, 110)}>
              <Card className="h-full p-7">
                <pillar.icon size={22} strokeWidth={1.25} className="text-accent" />
                <h3 className="mt-5 font-display text-xl leading-snug">{pillar.title}</h3>
                <div className="rule-gold mt-4 w-14" />
                <p className="mt-4 text-sm leading-relaxed text-muted">{pillar.description}</p>
              </Card>
            </Reveal>
          ))}
        </div>
      </section>

      {/* --- Destaques ------------------------------------------------------ */}
      {featured.length > 0 ? (
        <section className="border-y border-hairline bg-surface/35">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
            <Reveal>
              <div className="flex flex-wrap items-end justify-between gap-6">
                <SectionHeading
                  align="left"
                  eyebrow="Seleção da casa"
                  title="Rótulos em destaque"
                  description="O que estamos recomendando esta semana, com preço e disponibilidade atualizados em tempo real."
                />
                <Link href="/cardapio" className={buttonClass('outline', 'md', 'shrink-0')}>
                  Cardápio completo
                  <ArrowRight size={15} strokeWidth={1.75} />
                </Link>
              </div>
            </Reveal>

            <ProductGrid products={featured} className="mt-14" />
          </div>
        </section>
      ) : null}

      {/* --- Encomendas especiais ------------------------------------------- */}
      {settings.special_orders_enabled ? (
        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
          <Reveal>
            <Card className="relative overflow-hidden border-accent/22 p-8 sm:p-12">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-accent/8 blur-3xl"
              />
              <div className="relative grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-center">
                <div>
                  <p className="eyebrow">Eventos e atacado</p>
                  <h2 className="mt-4 font-display text-3xl leading-tight text-balance sm:text-4xl">
                    Fechamento de caixas e kits sob encomenda
                  </h2>
                  <div className="rule-gold mt-6 w-24" />
                  <p className="mt-6 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
                    Casamento, confraternização de empresa, presente corporativo ou reposição de
                    carta de vinhos. Você informa quantidade, data e perfil desejado; a equipe
                    monta a proposta, confirma disponibilidade e retorna com o orçamento. Sem
                    pagamento antecipado.
                  </p>

                  <ul className="mt-7 grid gap-2.5 text-sm text-ink/80 sm:grid-cols-2">
                    {[
                      'Quantidades a partir de uma caixa fechada',
                      'Gravação de rótulo personalizada',
                      'Condições especiais no atacado',
                      'Entrega programada para a data do evento',
                    ].map((line) => (
                      <li key={line} className="flex items-start gap-2.5">
                        <ScrollText
                          size={14}
                          strokeWidth={1.5}
                          className="mt-0.5 shrink-0 text-accent/70"
                        />
                        {line}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="lg:justify-self-end">
                  <Link
                    href="/encomendas"
                    className={buttonClass('primary', 'lg', 'w-full lg:w-auto')}
                  >
                    Solicitar orçamento
                    <ArrowRight size={17} strokeWidth={1.75} />
                  </Link>
                </div>
              </div>
            </Card>
          </Reveal>
        </section>
      ) : null}

      {/* --- Avaliações ----------------------------------------------------- */}
      {settings.reviews_enabled ? (
        <section id="avaliacoes" className="scroll-mt-32 border-t border-hairline bg-surface/35">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
            <Reveal>
              <SectionHeading
                eyebrow="Quem já comprou"
                title="Avaliações de clientes"
                description={
                  reviewData.total > 0
                    ? `Média de ${reviewData.average.toString().replace('.', ',')} de 5 em ${reviewData.total} ${
                        reviewData.total === 1 ? 'avaliação' : 'avaliações'
                      } publicadas.`
                    : 'Ainda não há avaliações publicadas. Seja o primeiro a comentar.'
                }
              />
            </Reveal>

            <div className="mt-14 grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-start">
              <div>
                {reviewData.reviews.length === 0 ? (
                  <EmptyState
                    icon={<Star size={28} strokeWidth={1.25} />}
                    title="Nenhuma avaliação publicada"
                    description="As avaliações aparecem aqui depois de conferidas pela equipe."
                  />
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2">
                    {reviewData.reviews.map((review, index) => (
                      <Reveal key={review.id} delay={stagger(index, 80)}>
                        <Card className="flex h-full flex-col p-6">
                          <div
                            className="flex items-center gap-0.5"
                            aria-label={`${review.rating} de 5`}
                          >
                            {[1, 2, 3, 4, 5].map((value) => (
                              <Star
                                key={value}
                                size={14}
                                strokeWidth={1.25}
                                className={cn(
                                  value <= review.rating
                                    ? 'fill-accent text-accent'
                                    : 'text-ink/20',
                                )}
                              />
                            ))}
                          </div>

                          {review.comment ? (
                            <p className="mt-4 flex-1 font-display text-lg leading-relaxed text-ink/90 italic">
                              “{review.comment}”
                            </p>
                          ) : (
                            <p className="mt-4 flex-1 text-sm text-muted-soft">
                              Avaliação sem comentário.
                            </p>
                          )}

                          <footer className="mt-5 border-t border-hairline pt-4">
                            <p className="text-sm text-ink/85">{review.customer_name}</p>
                            <p className="mt-0.5 text-xs text-muted-soft">
                              {formatDate(review.created_at)}
                            </p>
                          </footer>
                        </Card>
                      </Reveal>
                    ))}
                  </div>
                )}
              </div>

              <Reveal delay={120}>
                <ReviewForm />
              </Reveal>
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
