'use client';

import { useEffect, useRef, type ElementType, type ReactNode } from 'react';

/**
 * Variantes de entrada. A transição de cada uma está em globals.css,
 * selecionada pelo valor de data-reveal.
 *
 * up    — sobe (padrão, o mais discreto)
 * left  — entra pela esquerda
 * right — entra pela direita
 * pop   — cresce passando um pouco do tamanho final
  * blur  — materializa saindo do desfoque
 */
export type RevealVariant = 'up' | 'left' | 'right' | 'pop' | 'blur';

/**
 * Scroll reveal.
 *
 * Um único IntersectionObserver serve toda a página — com dezenas de produtos
 * no cardápio, um observer por card seria desperdício.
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
    { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
  );

  return sharedObserver;
}

export function Reveal({
  children,
  /** Atraso escalonado, em ms. Use stagger(index) para listas. */
  delay = 0,
  variant = 'up',
  className,
  as: Tag = 'div',
  id,
}: {
  children: ReactNode;
  delay?: number;
  variant?: RevealVariant;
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
      data-reveal={variant}
      data-revealed="false"
      style={delay ? ({ '--reveal-delay': `${delay}ms` } as React.CSSProperties) : undefined}
      className={className}
    >
      {children}
    </Tag>
  );
}
