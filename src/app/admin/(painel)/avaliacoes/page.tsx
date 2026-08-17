import { Check, EyeOff, Star, Trash2 } from 'lucide-react';
import { ActionButton } from '@/components/admin/ActionButton';
import { Badge, Card, EmptyState, Notice, PageHeading, cn } from '@/components/ui';
import { formatDateTime } from '@/lib/format';
import { listAllReviews } from '@/lib/admin-data';
import { requireFullAccess } from '@/lib/session';
import { getSettings } from '@/lib/settings';
import { deleteReview, setReviewApproval } from '../actions';

export const dynamic = 'force-dynamic';

export default async function ReviewsPage() {
  await requireFullAccess();

  const [reviews, settings] = await Promise.all([listAllReviews(), getSettings()]);

  const pending = reviews.filter((review) => !review.is_approved);
  const published = reviews.filter((review) => review.is_approved);

  return (
    <>
      <PageHeading
        title="Avaliações"
        description="Toda avaliação enviada pelo site entra pendente. Só aparece no site depois de aprovada aqui."
      />

      {!settings.reviews_enabled ? (
        <Notice tone="warning" className="mb-6">
          A seção de avaliações está desligada no site. As avaliações aprovadas voltam a aparecer
          quando você reativar o recurso em Configurações.
        </Notice>
      ) : null}

      <section className="mb-10">
        <h2 className="mb-4 flex items-center gap-2 font-display text-xl">
          A conferir
          {pending.length > 0 ? <Badge tone="accent">{pending.length}</Badge> : null}
        </h2>

        {pending.length === 0 ? (
          <Card className="p-6 text-sm text-muted">Nenhuma avaliação aguardando conferência.</Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {pending.map((review) => (
              <Card key={review.id} className="border-accent/25 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((value) => (
                        <Star
                          key={value}
                          size={13}
                          strokeWidth={1.25}
                          className={cn(
                            value <= review.rating ? 'fill-accent text-accent' : 'text-ink/20',
                          )}
                        />
                      ))}
                    </div>
                    <p className="mt-2 text-sm text-ink/90">{review.customer_name}</p>
                    <p className="text-xs text-muted-soft">{formatDateTime(review.created_at)}</p>
                  </div>
                </div>

                {review.comment ? (
                  <p className="mt-4 border-l-2 border-accent/30 pl-3 text-sm leading-relaxed text-muted">
                    {review.comment}
                  </p>
                ) : (
                  <p className="mt-4 text-sm text-muted-soft">Sem comentário.</p>
                )}

                <div className="mt-5 flex flex-wrap gap-2">
                  <ActionButton
                    action={() => setReviewApproval(review.id, true)}
                    variant="primary"
                    size="sm"
                  >
                    <Check size={13} strokeWidth={2} />
                    Publicar no site
                  </ActionButton>
                  <ActionButton
                    action={() => deleteReview(review.id)}
                    variant="danger"
                    size="sm"
                    confirm="Excluir esta avaliação? A ação não pode ser desfeita."
                  >
                    <Trash2 size={13} strokeWidth={1.75} />
                    Excluir
                  </ActionButton>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-4 font-display text-xl">Publicadas no site</h2>

        {published.length === 0 ? (
          <EmptyState
            icon={<Star size={28} strokeWidth={1.25} />}
            title="Nenhuma avaliação publicada"
            description="Aprove uma avaliação para que ela apareça na página inicial."
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {published.map((review) => (
              <Card key={review.id} className="p-5">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <Star
                      key={value}
                      size={13}
                      strokeWidth={1.25}
                      className={cn(
                        value <= review.rating ? 'fill-accent text-accent' : 'text-ink/20',
                      )}
                    />
                  ))}
                </div>
                <p className="mt-2 text-sm text-ink/90">{review.customer_name}</p>
                <p className="text-xs text-muted-soft">{formatDateTime(review.created_at)}</p>

                {review.comment ? (
                  <p className="mt-4 text-sm leading-relaxed text-muted">{review.comment}</p>
                ) : null}

                <div className="mt-5 flex flex-wrap gap-2">
                  <ActionButton
                    action={() => setReviewApproval(review.id, false)}
                    variant="outline"
                    size="sm"
                  >
                    <EyeOff size={13} strokeWidth={1.75} />
                    Remover do site
                  </ActionButton>
                  <ActionButton
                    action={() => deleteReview(review.id)}
                    variant="danger"
                    size="sm"
                    confirm="Excluir esta avaliação? A ação não pode ser desfeita."
                  >
                    <Trash2 size={13} strokeWidth={1.75} />
                    Excluir
                  </ActionButton>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
