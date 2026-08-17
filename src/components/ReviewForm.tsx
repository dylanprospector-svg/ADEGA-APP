'use client';

import { Star } from 'lucide-react';
import { useState, useTransition } from 'react';
import { submitReview } from '@/app/(site)/actions';
import { Button, Field, Input, Notice, Textarea, cn } from './ui';

export function ReviewForm() {
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    formData.set('rating', String(rating));

    startTransition(async () => {
      const result = await submitReview(formData);
      if (result.ok) {
        setFeedback({ ok: true, message: result.message });
        form.reset();
        setRating(0);
      } else {
        setFeedback({ ok: false, message: result.error });
      }
    });
  }

  const shown = hovered || rating;

  return (
    <form onSubmit={handleSubmit} className="surface-panel rounded-card p-6 sm:p-7">
      <h3 className="font-display text-xl">Deixe sua avaliação</h3>
      <p className="mt-1.5 text-sm text-muted">
        Sua opinião passa por conferência da equipe antes de aparecer no site.
      </p>

      <div className="mt-6">
        <span className="mb-2 block text-xs font-medium tracking-wide text-ink/70 uppercase">
          Nota <span className="text-accent">*</span>
        </span>
        <div
          className="flex items-center gap-1"
          role="radiogroup"
          aria-label="Nota de 1 a 5"
          onMouseLeave={() => setHovered(0)}
        >
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={rating === value}
              aria-label={`${value} ${value === 1 ? 'estrela' : 'estrelas'}`}
              onClick={() => setRating(value)}
              onMouseEnter={() => setHovered(value)}
              className="rounded-card p-1 transition-transform hover:scale-110"
            >
              <Star
                size={24}
                strokeWidth={1.25}
                className={cn(
                  'transition-colors',
                  value <= shown ? 'fill-accent text-accent' : 'text-ink/25',
                )}
              />
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid gap-4">
        <Field label="Seu nome" required>
          <Input name="customer_name" required maxLength={80} placeholder="Como quer ser identificado" />
        </Field>

        <Field label="Comentário" hint="Opcional, até 600 caracteres.">
          <Textarea
            name="comment"
            maxLength={600}
            placeholder="Conte sobre o atendimento, a seleção de rótulos ou a entrega."
          />
        </Field>
      </div>

      {feedback ? (
        <Notice tone={feedback.ok ? 'positive' : 'danger'} className="mt-5">
          {feedback.message}
        </Notice>
      ) : null}

      <Button type="submit" size="lg" className="mt-5 w-full" disabled={pending || rating === 0}>
        {pending ? 'Enviando...' : 'Enviar avaliação'}
      </Button>
    </form>
  );
}
