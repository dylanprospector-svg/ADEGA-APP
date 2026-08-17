'use client';

import { useEffect, useRef, type ElementType, type ReactNode } from 'react';

/**
 * Scroll reveal.
 *
 * O elemento entra com fade + leve deslocamento vertical quando cruza a
 * viewport. Um único IntersectionObserver serve toda a página — com dezenas de
 * produtos no cardápio, um observer por card seria desperdício.
 * A transição em si está em globals.css ([data-reveal]).
 */
let sharedObserver: IntersectionObserver | null = null;

function getObserver(): IntersectionObserver | null {
  if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return null;

  sharedObserver ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        el.dataset.revealed = 'true';
        sharedObserver?.unobserve(el);
      }
    },
    // Dispara um pouco antes do elemento estar totalmente visível: a animação
    // termina quando o olho chega nele, em vez de começar depois.
    { rootMargin: '0px 0px -6% 0px', threshold: 0.06 },
  );

  return sharedObserver;
}

export function Reveal({
  children,
  /** Atraso escalonado, em ms. Passe o índice do item * 60. */
  delay = 0,
  className,
  as: Tag = 'div',
  id,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: ElementType;
  id?: string;
}) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = getObserver();
    if (!observer) {
      // Sem suporte a IntersectionObserver, mostra tudo de imediato.
      el.dataset.revealed = 'true';
      return;
    }

    observer.observe(el);
    return () => observer.unobserve(el);
  }, []);

  return (
    <Tag
      ref={ref}
      id={id}
      data-reveal=""
      data-revealed="false"
      style={delay ? ({ '--reveal-delay': `${delay}ms` } as React.CSSProperties) : undefined}
      className={className}
    >
      {children}
    </Tag>
  );
}
