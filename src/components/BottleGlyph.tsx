/**
 * Garrafa ilustrada em SVG, usada quando o produto não tem foto.
 * Vidro preenchido na cor da marca, rótulo claro e brilho lateral — combina
 * com o resto do site e evita o retângulo cinza de placeholder.
 */
export function BottleGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 90 240" role="img" aria-label="Garrafa" className={className}>
      <defs>
        <linearGradient id="bottle-glass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="color-mix(in oklab, var(--color-wine) 85%, black)" />
          <stop offset="38%" stopColor="var(--color-wine)" />
          <stop offset="62%" stopColor="var(--color-wine)" />
          <stop offset="100%" stopColor="color-mix(in oklab, var(--color-wine) 85%, black)" />
        </linearGradient>
      </defs>

      <path
        d="M35 8h20v52c0 11 5 16 11 24 7 10 12 22 12 36v104a14 14 0 0 1-14 14H26a14 14 0 0 1-14-14V120c0-14 5-26 12-36 6-8 11-13 11-24V8Z"
        fill="url(#bottle-glass)"
      />
      <rect x="33" y="4" width="24" height="16" rx="5" fill="var(--color-accent)" />

      <rect x="16" y="150" width="58" height="62" rx="8" fill="var(--color-surface)" opacity="0.95" />
      <rect x="26" y="164" width="38" height="4" rx="2" fill="var(--color-accent)" opacity="0.7" />
      <rect x="30" y="176" width="30" height="3" rx="1.5" fill="var(--color-ink)" opacity="0.3" />
      <rect x="34" y="186" width="22" height="3" rx="1.5" fill="var(--color-ink)" opacity="0.2" />

      <path d="M24 40v170" stroke="white" strokeOpacity="0.42" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
