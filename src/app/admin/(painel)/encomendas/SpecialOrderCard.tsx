'use client';

import { CalendarDays, Package, Phone, Save } from 'lucide-react';
import { useState, useTransition } from 'react';
import { updateSpecialOrder } from '@/app/admin/(painel)/actions';
import { Badge, Button, Card, Field, Notice, Select, Textarea } from '@/components/ui';
import { SPECIAL_ORDER_STATUS_LABELS } from '@/lib/brand';
import { formatDate, formatDateTime, formatPhone, money } from '@/lib/format';
import type { SpecialOrder } from '@/lib/types';

const KIND_LABELS: Record<string, string> = {
  evento: 'Evento',
  atacado: 'Atacado',
  presente: 'Presente corporativo',
};

const TONE: Record<string, 'accent' | 'neutral' | 'positive' | 'warning' | 'danger'> = {
  novo: 'accent',
  em_contato: 'warning',
  orcado: 'neutral',
  fechado: 'positive',
  perdido: 'danger',
};

export function SpecialOrderCard({ order }: { order: SpecialOrder }) {
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const whatsapp = order.phone.replace(/\D/g, '');

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const result = await updateSpecialOrder(formData);
      setFeedback(
        result.ok
          ? { ok: true, message: result.message ?? 'Atualizado.' }
          : { ok: false, message: result.error },
      );
    });
  }

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-ink/90">{order.name}</p>
          <p className="text-xs text-muted-soft">
            Recebida em {formatDateTime(order.created_at)}
          </p>
        </div>
        <Badge tone={TONE[order.status] ?? 'neutral'}>
          {SPECIAL_ORDER_STATUS_LABELS[order.status] ?? order.status}
        </Badge>
      </div>

      <dl className="mt-4 grid gap-2.5 text-sm sm:grid-cols-2">
        <div className="flex items-center gap-2">
          <Phone size={13} strokeWidth={1.5} className="shrink-0 text-accent/70" />
          {whatsapp.length >= 10 ? (
            <a
              href={`https://wa.me/${whatsapp.length > 11 ? whatsapp : `55${whatsapp}`}`}
              target="_blank"
              rel="noreferrer"
              className="text-muted transition-colors hover:text-accent"
            >
              {formatPhone(order.phone)}
            </a>
          ) : (
            <span className="text-muted">{formatPhone(order.phone)}</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Package size={13} strokeWidth={1.5} className="shrink-0 text-accent/70" />
          <span className="text-muted">
            {KIND_LABELS[order.kind] ?? order.kind}
            {order.quantity ? ` · ${order.quantity} un.` : ''}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <CalendarDays size={13} strokeWidth={1.5} className="shrink-0 text-accent/70" />
          <span className="text-muted">
            {order.desired_date ? formatDate(order.desired_date) : 'Sem data definida'}
          </span>
        </div>

        {order.budget != null ? (
          <div className="flex items-center gap-2">
            <span className="text-muted">Faixa a partir de {money(order.budget)}</span>
          </div>
        ) : null}
      </dl>

      {order.email ? (
        <p className="mt-2 text-xs text-muted-soft">{order.email}</p>
      ) : null}

      {order.description ? (
        <p className="mt-4 border-l-2 border-accent/30 pl-3 text-sm leading-relaxed whitespace-pre-line text-muted">
          {order.description}
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-5 border-t border-hairline pt-5">
        <input type="hidden" name="id" value={order.id} />

        <div className="grid gap-4 sm:grid-cols-[minmax(0,12rem)_1fr] sm:items-start">
          <Field label="Situação">
            <Select name="status" defaultValue={order.status}>
              {Object.entries(SPECIAL_ORDER_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Anotações internas" hint="Nunca aparecem para o cliente.">
            <Textarea
              name="internal_notes"
              defaultValue={order.internal_notes ?? ''}
              maxLength={1200}
              className="min-h-20"
              placeholder="Rótulos propostos, prazo do importador, valor negociado."
            />
          </Field>
        </div>

        {feedback ? (
          <Notice tone={feedback.ok ? 'positive' : 'danger'} className="mt-4">
            {feedback.message}
          </Notice>
        ) : null}

        <Button type="submit" variant="outline" size="sm" className="mt-4" disabled={pending}>
          <Save size={13} strokeWidth={1.75} />
          {pending ? 'Salvando...' : 'Salvar'}
        </Button>
      </form>
    </Card>
  );
}
