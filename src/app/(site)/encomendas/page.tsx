import { CalendarClock, Handshake, PenLine, Truck } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Reveal } from '@/components/Reveal';
import { Card } from '@/components/ui';
import { stagger } from '@/lib/motion';
import { getSettings } from '@/lib/settings';
import { SpecialOrderForm } from './SpecialOrderForm';

export const metadata: Metadata = {
  title: 'Encomendas e atacado',
  description:
    'Fechamento de caixas e kits para eventos, presentes corporativos e compras no atacado. Solicite um orçamento sem compromisso.',
};

const STEPS = [
  {
    icon: PenLine,
    title: 'Você descreve o que precisa',
    description:
      'Quantidade, data, perfil dos rótulos e se há necessidade de embalagem presente ou gravação de rótulo.',
  },
  {
    icon: Handshake,
    title: 'A equipe monta a proposta',
    description:
      'Conferimos disponibilidade com os importadores e produtores, e enviamos a seleção com preços fechados.',
  },
  {
    icon: CalendarClock,
    title: 'Você confirma o que ficou melhor',
    description:
      'Ajustes de seleção e quantidade são feitos antes de qualquer pagamento. Nada é cobrado nesta etapa.',
  },
  {
    icon: Truck,
    title: 'Entrega programada',
    description:
      'Combinamos a entrega para a data do evento, com margem de segurança para conferência no local.',
  },
] as const;

export default async function SpecialOrdersPage() {
  const settings = await getSettings();
  if (!settings.special_orders_enabled) notFound();

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-6 sm:pt-14">
      <header className="max-w-2xl">
        <p className="eyebrow-pill">Eventos e atacado</p>
        <h1 className="mt-4 font-display text-4xl leading-tight text-balance sm:text-5xl">
          Encomendas especiais
        </h1>
        <div className="rule-accent mt-6 w-24" />
        <p className="mt-6 text-sm leading-relaxed text-muted sm:text-base">
          Fechamento de caixas e kits para casamentos, confraternizações, presentes corporativos e
          reposição de carta de vinhos. Você sinaliza o interesse; a loja confirma disponibilidade
          e retorna com o orçamento.
        </p>
      </header>

      <div className="mt-14 grid gap-10 lg:grid-cols-[1fr_1.25fr] lg:items-start">
        <div className="space-y-4">
          <h2 className="eyebrow mb-5">Como funciona</h2>
          {STEPS.map((step, index) => (
            <Reveal key={step.title} delay={stagger(index, 90)}>
              <Card className="flex gap-4 p-5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-accent/35 text-accent">
                  <step.icon size={17} strokeWidth={1.4} />
                </span>
                <div>
                  <p className="font-display text-lg leading-snug">{step.title}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.description}</p>
                </div>
              </Card>
            </Reveal>
          ))}
        </div>

        <Reveal delay={100}>
          <SpecialOrderForm />
        </Reveal>
      </div>
    </div>
  );
}
