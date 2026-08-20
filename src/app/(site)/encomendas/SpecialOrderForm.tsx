'use client';

import { Building2, Check, Gift, PartyPopper } from 'lucide-react';
import { useState, useTransition } from 'react';
import { Button, Card, Field, Input, Notice, Select, Textarea, cn } from '@/components/ui';
import { formatPhone } from '@/lib/format';
import { submitSpecialOrder } from '../actions';

const KINDS = [
  {
    value: 'evento',
    label: 'Evento',
    icon: PartyPopper,
    hint: 'Casamento, aniversário, confraternização',
  },
  {
    value: 'atacado',
    label: 'Atacado',
    icon: Building2,
    hint: 'Restaurante, bar, revenda',
  },
  {
    value: 'presente',
    label: 'Presente corporativo',
    icon: Gift,
    hint: 'Kits personalizados para clientes e equipe',
  },
] as const;

export function SpecialOrderForm() {
  const [kind, setKind] = useState<string>('evento');
  const [phone, setPhone] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    formData.set('kind', kind);
    formData.set('phone', phone);

    startTransition(async () => {
      const result = await submitSpecialOrder(formData);
      if (result.ok) {
        setFeedback({ ok: true, message: result.message });
        form.reset();
        setPhone('');
      } else {
        setFeedback({ ok: false, message: result.error });
      }
    });
  }

  if (feedback?.ok) {
    return (
      <Card className="p-8 text-center sm:p-10">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full border border-accent/40 text-accent">
          <Check size={26} strokeWidth={1.5} />
        </div>
        <h2 className="mt-6 font-display text-3xl leading-tight">Solicitação registrada</h2>
        <div className="rule-accent mx-auto mt-5 w-20" />
        <p className="mt-6 text-sm leading-relaxed text-muted">{feedback.message}</p>
        <Button variant="outline" className="mt-7" onClick={() => setFeedback(null)}>
          Enviar outra solicitação
        </Button>
      </Card>
    );
  }

  return (
    <Card className="p-6 sm:p-8">
      <form onSubmit={handleSubmit}>
        <fieldset>
          <legend className="mb-3 text-xs font-medium tracking-wide text-ink/70 uppercase">
            Tipo de encomenda <span className="text-accent">*</span>
          </legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {KINDS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setKind(option.value)}
                className={cn(
                  'rounded-card border p-4 text-left transition-colors',
                  kind === option.value
                    ? 'border-accent/60 bg-accent/10'
                    : 'border-hairline hover:border-accent/30',
                )}
              >
                <option.icon size={18} strokeWidth={1.5} className="text-accent" />
                <span className="mt-3 block text-sm font-medium">{option.label}</span>
                <span className="mt-0.5 block text-xs leading-snug text-muted">{option.hint}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field label="Nome ou empresa" required>
            <Input name="name" required minLength={2} maxLength={120} autoComplete="name" />
          </Field>

          <Field label="Telefone com DDD" required>
            <Input
              value={phone}
              onChange={(event) => setPhone(formatPhone(event.target.value))}
              required
              inputMode="tel"
              autoComplete="tel"
              placeholder="(00) 00000-0000"
            />
          </Field>

          <Field label="E-mail" hint="Opcional, para envio da proposta por escrito.">
            <Input name="email" type="email" maxLength={140} autoComplete="email" />
          </Field>

          <Field label="Quantidade estimada" hint="Garrafas, caixas ou kits.">
            <Input name="quantity" type="number" min={1} max={100000} placeholder="Ex.: 60" />
          </Field>

          <Field label="Data desejada" hint="Data do evento ou da entrega.">
            <Input name="desired_date" type="date" />
          </Field>

          <Field label="Faixa de orçamento" hint="Opcional. Ajuda a montar a seleção.">
            <Select name="budget_range" defaultValue="">
              <option value="">Prefiro não informar</option>
              <option value="ate-1000">Até R$ 1.000</option>
              <option value="1000-3000">R$ 1.000 a R$ 3.000</option>
              <option value="3000-8000">R$ 3.000 a R$ 8.000</option>
              <option value="acima-8000">Acima de R$ 8.000</option>
            </Select>
          </Field>
        </div>

        <Field
          label="O que você precisa"
          required
          hint="Perfil dos rótulos, número de convidados, necessidade de embalagem presente ou gravação de rótulo."
          className="mt-4"
        >
          <Textarea
            name="description"
            required
            minLength={10}
            maxLength={2000}
            className="min-h-32"
            placeholder="Ex.: 60 garrafas para casamento em novembro, metade tinto e metade espumante, com gravação de rótulo e entrega no local na véspera."
          />
        </Field>

        {feedback && !feedback.ok ? (
          <Notice tone="danger" className="mt-5">
            {feedback.message}
          </Notice>
        ) : null}

        <Button type="submit" size="lg" className="mt-6 w-full" disabled={pending}>
          {pending ? 'Enviando...' : 'Solicitar orçamento'}
        </Button>

        <p className="mt-4 text-xs leading-relaxed text-muted-soft">
          Não há cobrança nesta etapa. A equipe confere disponibilidade, monta a proposta e entra
          em contato pelo telefone informado para confirmar itens, prazo e forma de pagamento.
        </p>
      </form>
    </Card>
  );
}
