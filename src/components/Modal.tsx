'use client';

import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { cn } from './ui';

/**
 * Diálogo modal. `dismissible = false` bloqueia Esc, clique fora e botão de
 * fechar — é o modo usado pela verificação de idade, que não pode ser burlada.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  dismissible = true,
  size = 'md',
  labelledBy,
}: {
  open: boolean;
  onClose?: () => void;
  title?: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  dismissible?: boolean;
  size?: 'sm' | 'md' | 'lg';
  labelledBy?: string;
}) {
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && dismissible) onClose?.();
    }
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, dismissible, onClose]);

  if (!open) return null;

  const widths = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' } as const;

  return (
    <div
      className="fixed inset-0 z-100 flex items-end justify-center overflow-y-auto p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : title}
    >
      <div
        className="fixed inset-0 bg-ink/45 backdrop-blur-sm"
        onClick={dismissible ? onClose : undefined}
        aria-hidden="true"
      />

      <div
        className={cn(
          'relative z-10 my-auto w-full rounded-t-[1.75rem] bg-surface shadow-lift sm:rounded-[1.75rem]',
          widths[size],
        )}
      >
        {/* Alça de arraste: sinaliza no celular que a folha sobe do rodapé. */}
        <span
          aria-hidden="true"
          className="mx-auto mt-3 block h-1.5 w-11 rounded-pill bg-ink/15 sm:hidden"
        />

        {title ? (
          <header className="flex items-start justify-between gap-4 border-b border-hairline px-6 py-5">
            <div className="min-w-0">
              <h2 className="font-display text-2xl leading-snug text-ink">{title}</h2>
              {description ? (
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{description}</p>
              ) : null}
            </div>
            {dismissible ? (
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar"
                className="-mr-1 -mt-1 rounded-pill p-2.5 text-ink/50 transition-all duration-300 hover:bg-ink/8 hover:text-ink active:scale-90"
              >
                <X size={19} strokeWidth={2.25} />
              </button>
            ) : null}
          </header>
        ) : null}

        <div className="px-6 py-6">{children}</div>

        {footer ? (
          <footer className="border-t border-hairline px-6 py-5">{footer}</footer>
        ) : null}
      </div>
    </div>
  );
}
