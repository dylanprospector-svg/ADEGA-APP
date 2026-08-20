'use client';

import { Ban, ShieldCheck } from 'lucide-react';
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
    if (phase === 'granted') return;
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
      className="fixed inset-0 z-200 flex items-center justify-center overflow-y-auto bg-base px-5 py-10"
      role={phase === 'asking' ? 'dialog' : undefined}
      aria-modal={phase === 'asking' ? true : undefined}
      aria-labelledby="age-gate-title"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <span className="blob animate-blob top-[-12%] left-[-6%] size-[30rem] bg-accent/25" />
        <span className="blob animate-blob-slow right-[-8%] bottom-[-18%] size-[26rem] bg-amber-300/35" />
      </div>

      {phase === 'checking' ? (
        <p className="relative font-display text-3xl font-bold text-accent">{storeName}</p>
      ) : null}

      {phase === 'asking' ? (
        <div className="relative w-full max-w-lg rounded-[2rem] bg-surface p-8 text-center shadow-lift sm:p-10">
          <p className="eyebrow-pill">{storeName}</p>

          <div className="mx-auto mt-7 flex size-16 items-center justify-center rounded-full bg-accent text-surface shadow-glow">
            <ShieldCheck size={28} strokeWidth={2.25} />
          </div>

          <h2 id="age-gate-title" className="mt-7 font-display text-4xl leading-[1.08] text-balance">
            Você tem 18 anos ou mais?
          </h2>

          <p className="mt-5 text-base leading-relaxed text-muted">
            Este site comercializa bebidas alcoólicas. Para continuar, confirme que você é maior de
            idade.
          </p>

          <div className="mt-8 flex flex-col gap-2.5 sm:flex-row">
            <Button size="lg" className="sheen flex-1" onClick={confirm}>
              Sim, tenho 18 anos ou mais
            </Button>
            <Button variant="ghost" size="lg" className="flex-1" onClick={() => setPhase('denied')}>
              Não
            </Button>
          </div>

          <p className="mt-8 border-t border-hairline pt-6 text-xs leading-relaxed text-muted-soft">
            {responsibleNotice} Não vendemos álcool para menores de idade. A entrega está sujeita à
            apresentação de documento de identificação com foto.
          </p>
        </div>
      ) : null}

      {phase === 'denied' ? (
        <div className="relative w-full max-w-lg rounded-[2rem] bg-surface p-8 text-center shadow-lift sm:p-10">
          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-wine/12 text-wine">
            <Ban size={28} strokeWidth={2.25} />
          </div>

          <h2 className="mt-7 font-display text-3xl leading-tight text-balance">
            Acesso restrito a maiores de 18 anos
          </h2>

          <p className="mt-5 text-base leading-relaxed text-muted">
            A venda de bebidas alcoólicas para menores de 18 anos é proibida por lei. Agradecemos a
            sua honestidade.
          </p>

          <button
            type="button"
            onClick={() => setPhase('asking')}
            className="mt-8 text-sm font-semibold text-accent underline underline-offset-4 transition-opacity hover:opacity-70"
          >
            Responder novamente
          </button>
        </div>
      ) : null}
    </div>
  );
}
