/**
 * Decide se uma cor de fundo é escura, pela luminância relativa da WCAG.
 *
 * Serve para o site se adaptar sozinho quando a paleta muda no painel: o
 * layout marca <html data-theme="dark"> e o CSS ajusta bordas, sombras, chips
 * de status e o color-scheme nativo. Sem isso, trocar o fundo para escuro
 * deixaria campos e barras de rolagem do navegador brancos.
 */
export function isDarkColor(hex: string): boolean {
  const value = hex.trim().replace('#', '');
  if (value.length !== 6) return false;

  const channel = (start: number): number => {
    const srgb = Number.parseInt(value.slice(start, start + 2), 16) / 255;
    if (!Number.isFinite(srgb)) return 0;
    // Linearização sRGB, exigida pela fórmula de luminância.
    return srgb <= 0.04045 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  };

  const luminance = 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
  return luminance < 0.18;
}
