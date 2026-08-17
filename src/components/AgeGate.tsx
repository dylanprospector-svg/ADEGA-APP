'use client';

import { ShieldCheck, Ban } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from './ui';

const STORAGE_KEY = 'adega:age-confirmed:v1';

type Phase = 'checking' | 'asking' | 'granted' | 'denied';

/**
 * Verificação de idade 18+.
 *
 * Enquanto o navegador não responde se já houve confirmação, uma cortina opaca
 * cobre a página inteira: é o que garante que nenhum produto aparece antes da
 * resposta, nem por um quadro. Confirmado, guarda em localStorage e não
 * pergunta de novo.
 */
export function AgeGate({
  storeName,
  responsibleNotice,
}: {
  storeName: string;
  responsibleNotice: string;
}) {
  const [phase, setPhase] = useState<Phase>('checking');

  useEffect(() => {
    let confirmed = false;
    try {
      confirmed = window.localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      // localStorage bloqueado (modo privado/permissões): pergunta de novo.
      confirmed = false;
    }
    setPhase(confirmed ? 'granted' : 'asking');
  }, []);

  useEffect(() => {
    const blocking = phase === 'checking' || phase === 'asking' || phase === 'denied';
    if (!blocking) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [phase]);

  if (phase === 'granted') return null;

  function confirm() {
    try {
      window.localStorage.setItem(STORAGE_KEY, 'true');
    } catch {
      // Sem persistência, a sessão continua liberada mesmo assim.
    }
    setPhase('granted');
  }

  return (
    <div
      className="fixed inset-0 z-200 flex items-center justify-center bg-base px-5 py-10"
      role={phase === 'asking' ? 'dialog' : undefined}
      aria-modal={phase === 'asking' ? true : undefined}
      aria-labelledby="age-gate-title"
    >
      {/* Brilho quente ao fundo — a cortina não é uma tela morta. */}
      <div
        aria-hidden="true"
        className="animate-pour pointer-events-none absolute top-1/2 left-1/2 size-[38rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/9 blur-[110px]"
      />

      {phase === 'checking' ? (
        <p className="relative font-display text-2xl tracking-[0.3em] text-accent/70 uppercase">
          {storeName}
        </p>
      ) : null}

      {phase === 'asking' ? (
        <div className="surface-panel relative w-full max-w-lg rounded-card border-accent/22 p-7 text-center shadow-2xl shadow-black/60 sm:p-9">
          <p className="eyebrow">{storeName}</p>

          <div className="mx-auto mt-6 flex size-14 items-center justify-center rounded-full border border-accent/35 text-accent">
            <ShieldCheck size={24} strokeWidth={1.25} />
          </div>

          <h2 id="age-gate-title" className="mt-6 font-display text-3xl leading-tight text-balance">
            Você tem 18 anos ou mais?
          </h2>

          <div className="rule-gold mx-auto mt-6 w-20" />

          <p className="mt-6 text-sm leading-relaxed text-muted">
            Este site comercializa bebidas alcoólicas. Para continuar, confirme que você é
            maior de idade.
          </p>

          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
            <Button size="lg" className="flex-1" onClick={confirm}>
              Sim, tenho 18 anos ou mais
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="flex-1"
              onClick={() => setPhase('denied')}
            >
              Não
            </Button>
          </div>

          <p className="mt-7 border-t border-hairline pt-5 text-xs leading-relaxed text-muted-soft">
            {responsibleNotice} Não vendemos álcool para menores de idade. A entrega está
            sujeita à apresentação de documento de identificação com foto.
          </p>
        </div>
      ) : null}

      {phase === 'denied' ? (
        <div className="surface-panel relative w-full max-w-lg rounded-card border-wine/45 p-7 text-center sm:p-9">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full border border-wine/60 text-ink/70">
            <Ban size={24} strokeWidth={1.25} />
          </div>

          <h2 className="mt-6 font-display text-2xl leading-tight text-balance">
            Acesso restrito a maiores de 18 anos
          </h2>

          <p className="mt-5 text-sm leading-relaxed text-muted">
            A venda de bebidas alcoólicas para menores de 18 anos é proibida por lei.
            Agradecemos a sua honestidade.
          </p>

          <button
            type="button"
            onClick={() => setPhase('asking')}
            className="mt-7 text-xs tracking-wide text-accent/70 underline underline-offset-4 transition-colors hover:text-accent"
          >
            Responder novamente
          </button>
        </div>
      ) : null}
    </div>
  );
}
