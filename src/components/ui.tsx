import type { ComponentProps, ReactNode } from 'react';

export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

/* ------------------------------------------------------------------------- */
/* Botões                                                                     */
/* ------------------------------------------------------------------------- */

type ButtonVariant = 'primary' | 'outline' | 'ghost' | 'wine' | 'danger' | 'soft';
type ButtonSize = 'sm' | 'md' | 'lg';

const BUTTON_BASE =
  'inline-flex items-center justify-center gap-2 rounded-pill font-semibold transition-all duration-300 ease-[var(--ease-out-back)] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0 select-none';

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-accent text-surface shadow-glow hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0',
  outline:
    'border-2 border-accent/35 text-accent hover:border-accent hover:bg-accent/8 hover:-translate-y-0.5',
  soft: 'bg-accent/12 text-accent hover:bg-accent/20 hover:-translate-y-0.5',
  ghost: 'text-ink/70 hover:bg-ink/6 hover:text-ink',
  wine: 'bg-wine text-surface hover:-translate-y-0.5 hover:brightness-115',
  danger: 'border-2 border-red-500/40 text-red-600 hover:border-red-500/70 hover:bg-red-500/10 dark:text-red-300',
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-xs',
  md: 'h-11 px-5 text-sm',
  lg: 'h-13 px-7 text-base',
};

export function buttonClass(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  extra?: string,
): string {
  return cn(BUTTON_BASE, BUTTON_VARIANTS[variant], BUTTON_SIZES[size], extra);
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: ComponentProps<'button'> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button className={buttonClass(variant, size, className)} {...props} />;
}

/* ------------------------------------------------------------------------- */
/* Formulários                                                                */
/* ------------------------------------------------------------------------- */

const CONTROL =
  'w-full rounded-soft bg-field border-2 border-hairline px-4 py-3 text-sm text-ink placeholder:text-ink/30 transition-all duration-300 focus:border-accent/60 focus:bg-surface focus:outline-none disabled:opacity-50';

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(CONTROL, className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return <textarea className={cn(CONTROL, 'min-h-24 resize-y', className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select className={cn(CONTROL, 'cursor-pointer appearance-none pr-9', className)} {...props} />;
}

export function Field({
  label,
  hint,
  error,
  required,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-2 flex items-baseline gap-1.5 text-xs font-bold tracking-wide text-ink/75 uppercase">
        {label}
        {required ? <span className="text-accent">*</span> : null}
      </span>
      {children}
      {hint && !error ? <span className="mt-1.5 block text-xs text-muted-soft">{hint}</span> : null}
      {error ? <span className="mt-1.5 block text-xs font-medium text-red-600">{error}</span> : null}
    </label>
  );
}

export function Checkbox({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      type="checkbox"
      className={cn(
        'size-5 shrink-0 cursor-pointer appearance-none rounded-md border-2 border-accent/35 bg-surface transition-all duration-200',
        'checked:border-accent checked:bg-accent',
        'checked:after:block checked:after:h-full checked:after:w-full checked:after:bg-white',
        'checked:after:[mask:url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'black\' stroke-width=\'3.5\' stroke-linecap=\'round\' stroke-linejoin=\'round\'><polyline points=\'20 6 9 17 4 12\'/></svg>")_center/72%_no-repeat]',
        className,
      )}
      {...props}
    />
  );
}

/** Interruptor liga/desliga usado nas configurações do painel. */
export function Toggle({
  name,
  defaultChecked,
  label,
  hint,
}: {
  name: string;
  defaultChecked?: boolean;
  label: string;
  hint?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-soft px-2 py-2.5 transition-colors hover:bg-ink/4">
      <Checkbox name={name} defaultChecked={defaultChecked} className="mt-0.5" />
      <span>
        <span className="block text-sm font-medium text-ink">{label}</span>
        {hint ? <span className="block text-xs text-muted-soft">{hint}</span> : null}
      </span>
    </label>
  );
}

/* ------------------------------------------------------------------------- */
/* Superfícies e sinalização                                                  */
/* ------------------------------------------------------------------------- */

export function Card({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('surface-panel rounded-card', className)} {...props} />;
}

type Tone = 'accent' | 'wine' | 'neutral' | 'positive' | 'warning' | 'danger';

const TONES: Record<Tone, string> = {
  accent: 'bg-accent/12 text-accent',
  wine: 'bg-wine/12 text-wine',
  neutral: 'bg-ink/8 text-ink/70',
  positive: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  warning: 'bg-amber-500/18 text-amber-700 dark:text-amber-300',
  danger: 'bg-red-500/15 text-red-700 dark:text-red-300',
};

export function Badge({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-pill px-3 py-1 text-[0.6875rem] font-bold tracking-wide uppercase',
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Notice({
  tone = 'neutral',
  icon,
  children,
  className,
}: {
  tone?: Tone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn('flex items-start gap-3 rounded-card px-4 py-3.5 text-sm', TONES[tone], className)}
    >
      {icon ? <span className="mt-0.5 shrink-0">{icon}</span> : null}
      <div className="min-w-0 flex-1 leading-relaxed">{children}</div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-card border-2 border-dashed border-hairline bg-surface/60 px-6 py-16 text-center">
      {icon ? (
        <span className="flex size-16 items-center justify-center rounded-full bg-accent/10 text-accent">
          {icon}
        </span>
      ) : null}
      <h3 className="mt-1 font-display text-2xl text-ink">{title}</h3>
      {description ? (
        <p className="max-w-md text-sm leading-relaxed text-muted">{description}</p>
      ) : null}
      {action}
    </div>
  );
}

/** Cabeçalho de seção do site público. */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'center',
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: 'center' | 'left';
}) {
  return (
    <header className={cn('max-w-2xl', align === 'center' && 'mx-auto text-center')}>
      {eyebrow ? <p className="eyebrow-pill mb-5">{eyebrow}</p> : null}
      <h2 className="font-display text-4xl leading-[1.08] text-balance sm:text-5xl">{title}</h2>
      {description ? (
        <p className="mt-5 text-base leading-relaxed text-muted">{description}</p>
      ) : null}
    </header>
  );
}

/** Cabeçalho de página do painel. */
export function PageHeading({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-3xl leading-tight sm:text-4xl">{title}</h1>
        {description ? <p className="mt-1.5 text-sm text-muted">{description}</p> : null}
      </div>
      {/* No celular as ações ganham a linha inteira, em vez de espremer o título. */}
      {actions ? (
        <div className="flex flex-wrap items-center gap-2 max-sm:[&>*]:flex-1">{actions}</div>
      ) : null}
    </header>
  );
}
