'use client';

import { Bell, BellRing, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { money } from '@/lib/format';
import { cn } from '@/components/ui';

const SOUND_KEY = 'adega:admin-sound:v1';
const POLL_MS = 20000;

type Latest = { code: string; customer_name: string; total: number } | null;

/**
 * Alerta de pedido novo.
 *
 * O toque é sintetizado com a Web Audio API — duas notas curtas, sem arquivo de
 * áudio para carregar. Navegadores só permitem áudio depois de uma interação,
 * por isso o som começa desligado e é o clique no sino que libera o contexto.
 */
export function NewOrderAlert({ initialCount }: { initialCount: number }) {
  const router = useRouter();
  const [soundOn, setSoundOn] = useState(false);
  const [banner, setBanner] = useState<Latest>(null);

  const audioRef = useRef<AudioContext | null>(null);
  const knownCount = useRef(initialCount);

  useEffect(() => {
    try {
      setSoundOn(window.localStorage.getItem(SOUND_KEY) === 'true');
    } catch {
      setSoundOn(false);
    }
  }, []);

  const chime = useCallback(() => {
    const context = audioRef.current;
    if (!context) return;

    // Duas notas ascendentes, envelope curto: audível sem ser estridente.
    const now = context.currentTime;
    for (const [index, frequency] of [880, 1318.5].entries()) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();

      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;

      const start = now + index * 0.16;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.22, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);

      oscillator.connect(gain).connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.45);
    }
  }, []);

  // Consulta periódica: dispara som e faixa quando a contagem sobe.
  useEffect(() => {
    let cancelled = false;

    async function poll() {
      try {
        const response = await fetch('/api/admin/novos-pedidos', { cache: 'no-store' });
        if (!response.ok) return;

        const data = (await response.json()) as { count: number; latest: Latest };
        if (cancelled) return;

        if (data.count > knownCount.current) {
          if (soundOn) chime();
          setBanner(data.latest);
          // Atualiza as listas do painel sem recarregar a página.
          router.refresh();
        }
        knownCount.current = data.count;
      } catch {
        // Falha de rede: tenta de novo no próximo ciclo.
      }
    }

    const timer = window.setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [soundOn, chime, router]);

  function toggleSound() {
    const next = !soundOn;
    setSoundOn(next);

    try {
      window.localStorage.setItem(SOUND_KEY, String(next));
    } catch {
      // Sem persistência, vale só para esta sessão.
    }

    if (next) {
      // O clique é o gesto que autoriza o áudio no navegador.
      audioRef.current ??= new AudioContext();
      void audioRef.current.resume();
      chime();
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={toggleSound}
        title={soundOn ? 'Alerta sonoro ativado' : 'Ativar alerta sonoro de pedido novo'}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-card border px-2.5 py-1.5 text-xs transition-colors',
          soundOn
            ? 'border-accent/50 text-accent'
            : 'border-hairline text-ink/55 hover:text-ink',
        )}
      >
        {soundOn ? (
          <BellRing size={13} strokeWidth={1.75} />
        ) : (
          <Bell size={13} strokeWidth={1.75} />
        )}
        {soundOn ? 'Som ativo' : 'Som desligado'}
      </button>

      {banner ? (
        <div className="fixed inset-x-4 bottom-4 z-100 mx-auto max-w-sm rounded-card border border-accent/50 bg-surface p-4 shadow-2xl shadow-black/60 sm:right-6 sm:left-auto">
          <div className="flex items-start gap-3">
            <BellRing size={17} strokeWidth={1.5} className="mt-0.5 shrink-0 text-accent" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-ink">Pedido novo · {banner.code}</p>
              <p className="mt-0.5 truncate text-xs text-muted">
                {banner.customer_name} · {money(banner.total)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              aria-label="Fechar aviso"
              className="rounded-card p-1 text-ink/45 transition-colors hover:text-ink"
            >
              <X size={14} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
