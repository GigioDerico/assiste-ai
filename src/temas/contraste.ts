function hexParaRgb(hex: string): [number, number, number] {
  const limpo = hex.replace('#', '').trim();
  const expandido =
    limpo.length === 3
      ? limpo
          .split('')
          .map((c) => `${c}${c}`)
          .join('')
      : limpo;
  const valor = Number.parseInt(expandido, 16);
  return [(valor >> 16) & 255, (valor >> 8) & 255, valor & 255];
}

/** Calcula a luminância relativa sRGB (0..1) segundo WCAG 2.1. */
export function luminanciaRelativa(hex: string): number {
  const canais = hexParaRgb(hex).map((canal) => {
    const srgb = canal / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * canais[0] + 0.7152 * canais[1] + 0.0722 * canais[2];
}

/** Calcula a razão de contraste WCAG 2.1 (1..21) entre duas cores hexadecimais. */
export function razaoContraste(corA: string, corB: string): number {
  const l1 = luminanciaRelativa(corA);
  const l2 = luminanciaRelativa(corB);
  const maisClaro = Math.max(l1, l2);
  const maisEscuro = Math.min(l1, l2);
  return (maisClaro + 0.05) / (maisEscuro + 0.05);
}
