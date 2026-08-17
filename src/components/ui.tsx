import type { ComponentProps, ReactNode } from 'react';

export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

/* ------------------------------------------------------------------------- */
/* Botões                                                                     */
/* ------------------------------------------------------------------------- */

type ButtonVariant = 'primary' | 'outline' | 'ghost' | 'wine' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

const BUTTON_BASE =
  'inline-flex items-center justify-center gap-2 rounded-card font-medium tracking-wide transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-45 select-none';

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-accent text-base hover:brightness-110 active:brightness-95 shadow-[0_1px_0_0_rgba(255,255,255,0.18)_inset]',
  outline:
    'border border-accent/45 text-accent hover:bg-accent/10 hover:border-accent/70',
  ghost: 'text-ink/75 hover:text-ink hover:bg-ink/6',
  wine: 'bg-wine text-ink hover:brightness-115',
  danger: 'border border-red-500/45 text-red-300 hover:bg-red-500/12',
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-6 text-[0.9375rem]',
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
  'w-full rounded-card bg-black/25 border border-hairline px-3 py-2.5 text-sm text-ink placeholder:text-ink/28 transition-colors focus:border-accent/60 focus:bg-black/35 focus:outline-none disabled:opacity-50';

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(CONTROL, className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return <textarea className={cn(CONTROL, 'min-h-24 resize-y', className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<'select'>) {
  return (
    <select
      className={cn(CONTROL, 'appearance-none bg-surface pr-8', className)}
      {...props}
    />
  );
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
      <span className="mb-1.5 flex items-baseline gap-1.5 text-xs font-medium tracking-wide text-ink/70 uppercase">
        {label}
        {required ? <span className="text-accent">*</span> : null}
      </span>
      {children}
      {hint && !error ? <span className="mt-1 block text-xs text-muted-soft">{hint}</span> : null}
      {error ? <span className="mt-1 block text-xs text-red-300">{error}</span> : null}
    </label>
  );
}

export function Checkbox({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      type="checkbox"
      className={cn(
        'size-4 shrink-0 cursor-pointer appearance-none rounded-[3px] border border-accent/45 bg-black/30 transition-colors',
        'checked:border-accent checked:bg-accent',
        'checked:after:block checked:after:h-full checked:after:w-full checked:after:bg-base',
        'checked:after:[mask:url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'black\' stroke-width=\'3.5\' stroke-linecap=\'round\' stroke-linejoin=\'round\'><polyline points=\'20 6 9 17 4 12\'/></svg>")_center/78%_no-repeat]',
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
    <label className="flex cursor-pointer items-start gap-3 py-2">
      <Checkbox name={name} defaultChecked={defaultChecked} className="mt-0.5" />
      <span>
        <span className="block text-sm text-ink">{label}</span>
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
  accent: 'border-accent/40 bg-accent/12 text-accent',
  wine: 'border-wine/60 bg-wine/25 text-ink',
  neutral: 'border-hairline bg-ink/6 text-ink/70',
  positive: 'border-emerald-500/35 bg-emerald-500/12 text-emerald-300',
  warning: 'border-amber-500/35 bg-amber-500/12 text-amber-300',
  danger: 'border-red-500/35 bg-red-500/12 text-red-300',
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
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[0.6875rem] font-medium tracking-wide uppercase',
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
      className={cn(
        'flex items-start gap-3 rounded-card border px-4 py-3 text-sm',
        TONES[tone],
        className,
      )}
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
    <div className="flex flex-col items-center justify-center gap-3 rounded-card border border-dashed border-hairline px-6 py-14 text-center">
      {icon ? <span className="text-accent/55">{icon}</span> : null}
      <h3 className="font-display text-xl text-ink">{title}</h3>
      {description ? (
        <p className="max-w-md text-sm leading-relaxed text-muted">{description}</p>
      ) : null}
      {action}
    </div>
  );
}

/** Cabeçalho de seção do site público, com filete dourado. */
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
      {eyebrow ? <p className="eyebrow mb-3">{eyebrow}</p> : null}
      <h2 className="font-display text-3xl leading-tight text-balance sm:text-4xl">{title}</h2>
      <div className={cn('rule-gold mt-5 w-24', align === 'center' && 'mx-auto')} />
      {description ? (
        <p className="mt-5 text-sm leading-relaxed text-muted sm:text-base">{description}</p>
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
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl leading-tight sm:text-3xl">{title}</h1>
        {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}
