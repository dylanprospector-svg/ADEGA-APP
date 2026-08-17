'use client';

import { Check, Copy, X } from 'lucide-react';
import { useEffect, useState } from 'react';

const DISMISS_KEY = 'adega:banner-dismissed:v1';

/**
 * Faixa promocional do topo. Liga/desliga e texto vêm das configurações.
 * O cliente pode fechar; a escolha vale até o texto do banner mudar.
 */
export function PromoBanner({ text, coupon }: { text: string; coupon: string | null }) {
  const [hidden, setHidden] = useState(true);
  const [copied, setCopied] = useState(false);

  // A assinatura muda quando a loja edita o banner, e ele reaparece.
  const signature = `${text}|${coupon ?? ''}`;

  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = window.localStorage.getItem(DISMISS_KEY) === signature;
    } catch {
      dismissed = false;
    }
    setHidden(dismissed);
  }, [signature]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  if (hidden) return null;

  function dismiss() {
    try {
      window.localStorage.setItem(DISMISS_KEY, signature);
    } catch {
      // Sem persistência, some apenas nesta visita.
    }
    setHidden(true);
  }

  async function copyCoupon() {
    if (!coupon) return;
    try {
      await navigator.clipboard.writeText(coupon);
      setCopied(true);
    } catch {
      // Sem permissão de área de transferência: o código segue visível na tela.
    }
  }

  return (
    <div className="relative border-b border-accent/22 bg-accent/10">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-1.5 px-10 py-2.5 text-center sm:px-12">
        <p className="text-xs leading-relaxed tracking-wide text-ink/90 sm:text-sm">{text}</p>

        {coupon ? (
          <button
            type="button"
            onClick={copyCoupon}
            className="inline-flex items-center gap-1.5 rounded-card border border-accent/45 px-2 py-0.5 font-mono text-xs tracking-widest text-accent transition-colors hover:bg-accent/15"
            aria-label={`Copiar cupom ${coupon}`}
          >
            {coupon}
            {copied ? (
              <Check size={12} strokeWidth={2} />
            ) : (
              <Copy size={12} strokeWidth={1.5} />
            )}
          </button>
        ) : null}
      </div>

      <button
        type="button"
        onClick={dismiss}
        aria-label="Fechar aviso"
        className="absolute top-1/2 right-2 -translate-y-1/2 rounded-card p-1.5 text-ink/45 transition-colors hover:text-ink"
      >
        <X size={14} strokeWidth={1.5} />
      </button>
    </div>
  );
}
