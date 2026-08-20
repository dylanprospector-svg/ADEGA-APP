'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from './ui';

/** Respeita a preferência do sistema por menos movimento. */
function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Só vale a pena reagir ao cursor em ponteiro fino (mouse). */
function hasFinePointer(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

/* ------------------------------------------------------------------------- */
/* Botão magnético                                                            */
/* ------------------------------------------------------------------------- */

/**
 * O elemento é puxado na direção do cursor quando ele se aproxima.
 * Dá a sensação de que o botão "quer" ser clicado.
 */
export function Magnetic({
  children,
  strength = 0.3,
  className,
}: {
  children: ReactNode;
  strength?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !hasFinePointer()) return;

    let frame = 0;

    function onMove(event: PointerEvent) {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const node = ref.current;
        if (!node) return;
        const rect = node.getBoundingClientRect();
        const dx = event.clientX - (rect.left + rect.width / 2);
        const dy = event.clientY - (rect.top + rect.height / 2);
        node.style.setProperty('--magnet-x', `${dx * strength}px`);
        node.style.setProperty('--magnet-y', `${dy * strength}px`);
      });
    }

    function onLeave() {
      const node = ref.current;
      if (!node) return;
      node.style.setProperty('--magnet-x', '0px');
      node.style.setProperty('--magnet-y', '0px');
    }

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);

    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [strength]);

  return (
    <span ref={ref} className={cn('magnetic inline-flex', className)}>
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------------- */
/* Barra de progresso de leitura                                              */
/* ------------------------------------------------------------------------- */

/** Filete no topo que acompanha a rolagem da página. */
export function ScrollProgress() {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let frame = 0;

    function update() {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const el = ref.current;
        if (!el) return;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = max > 0 ? Math.min(1, window.scrollY / max) : 0;
        el.style.setProperty('--scroll-progress', String(ratio));
      });
    }

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);

    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-100 h-1 bg-transparent"
    >
      <div ref={ref} className="scroll-progress h-full w-full rounded-r-pill bg-accent" />
    </div>
  );
}

/* ------------------------------------------------------------------------- */
/* Contador que sobe                                                          */
/* ------------------------------------------------------------------------- */

/**
 * Número que conta até o valor final quando entra na tela.
 *
 * A formatação é controlada por `decimals` em vez de uma função: este é um
 * componente de cliente e páginas de servidor não podem passar funções pela
 * fronteira.
 */
export function CountUp({
  to,
  duration = 1400,
  decimals = 0,
  className,
}: {
  to: number;
  duration?: number;
  decimals?: number;
  className?: string;
}) {
  const [value, setValue] = useState(0);
  const ref = useRef<HTMLSpanElement | null>(null);
  const started = useRef(false);

  const run = useCallback(() => {
    if (started.current) return;
    started.current = true;

    if (prefersReducedMotion()) {
      setValue(to);
      return;
    }

    const start = performance.now();
    function step(now: number) {
      const t = Math.min(1, (now - start) / duration);
      // Desaceleração forte no fim: o número assenta em vez de parar seco.
      setValue(to * (1 - Math.pow(1 - t, 4)));
      if (t < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }, [to, duration]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) {
      run();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          run();
          observer.disconnect();
        }
      },
      { threshold: 0.4 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [run]);

  return (
    <span ref={ref} className={className}>
      {value.toFixed(decimals).replace('.', ',')}
    </span>
  );
}

/* ------------------------------------------------------------------------- */
/* Letreiro contínuo                                                          */
/* ------------------------------------------------------------------------- */

/**
 * Faixa de texto que desliza sem fim. O conteúdo é duplicado para o laço não
 * ter emenda visível; a cópia fica escondida de leitores de tela.
 */
export function Marquee({
  items,
  duration = 38,
  className,
}: {
  items: string[];
  duration?: number;
  className?: string;
}) {
  const sequence = (
    <div className="flex shrink-0 items-center">
      {items.map((item, index) => (
        <span key={`${item}-${index}`} className="flex items-center">
          <span className="px-6 text-sm font-bold tracking-wide whitespace-nowrap">{item}</span>
          <span aria-hidden="true" className="size-1.5 rounded-full bg-accent/50" />
        </span>
      ))}
    </div>
  );

  return (
    <div className={cn('marquee overflow-hidden', className)}>
      <div
        className="marquee-track"
        style={{ '--marquee-duration': `${duration}s` } as React.CSSProperties}
      >
        {sequence}
        <span aria-hidden="true" className="contents">
          {sequence}
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------- */
/* Título com entrada por linha                                               */
/* ------------------------------------------------------------------------- */

/**
 * Cada linha sobe por trás de uma máscara, uma depois da outra.
 * Use uma <LineMask> por linha do título.
 */
export function LineMask({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <span className={cn('line-mask', className)}>
      <span style={{ '--line-delay': `${delay}ms` } as React.CSSProperties}>{children}</span>
    </span>
  );
}
