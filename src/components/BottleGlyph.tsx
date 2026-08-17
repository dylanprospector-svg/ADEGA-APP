/**
 * Ilustração de garrafa em SVG, usada quando o produto não tem foto.
 * Substitui o placeholder cinza por algo que combina com a marca — e evita
 * qualquer emoji na interface.
 */
export function BottleGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 96 200"
      role="img"
      aria-label="Garrafa"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* gargalo */}
      <path d="M40 10h16v34c0 6 4 9 8 14 5 6 8 13 8 22v96a10 10 0 0 1-10 10H34a10 10 0 0 1-10-10V80c0-9 3-16 8-22 4-5 8-8 8-14V10Z" />
      {/* lacre */}
      <path d="M38 18h20" />
      <path d="M38 26h20" />
      {/* rótulo */}
      <rect x="27" y="108" width="42" height="46" rx="1.5" />
      <path d="M35 122h26" opacity="0.55" />
      <path d="M35 132h20" opacity="0.4" />
      <path d="M35 141h14" opacity="0.3" />
    </svg>
  );
}
