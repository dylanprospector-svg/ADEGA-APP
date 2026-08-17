'use client';

import { useState, useTransition } from 'react';
import type { ActionResult } from '@/app/admin/(painel)/actions';
import { Notice, buttonClass, cn } from '@/components/ui';

/**
 * Botão que dispara uma server action, com confirmação opcional e estado de
 * espera. Usado nas ações pontuais do painel: excluir, aprovar, avançar status.
 */
export function ActionButton({
  action,
  children,
  confirm,
  variant = 'ghost',
  size = 'sm',
  className,
  title,
  disabled,
  onDone,
}: {
  action: () => Promise<ActionResult>;
  children: React.ReactNode;
  /** Texto do window.confirm. Sem isto, executa direto. */
  confirm?: string;
  variant?: 'primary' | 'outline' | 'ghost' | 'wine' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  title?: string;
  disabled?: boolean;
  onDone?: (result: ActionResult) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run() {
    if (confirm && !window.confirm(confirm)) return;
    setError(null);

    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error);
      onDone?.(result);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={run}
        title={title}
        disabled={pending || disabled}
        className={buttonClass(variant, size, cn(className, pending && 'opacity-60'))}
      >
        {children}
      </button>

      {error ? (
        <Notice tone="danger" className="mt-2 w-full">
          {error}
        </Notice>
      ) : null}
    </>
  );
}
