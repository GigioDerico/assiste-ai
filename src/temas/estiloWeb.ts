import { Platform, type ViewStyle } from 'react-native';

import type { Tema } from './tokens';

/** Retorna estilo CSS de sombra fiel ao token `--sh` do protótipo no ambiente web. */
export function estiloSombraWeb(sombraCss: string): ViewStyle | undefined {
  if (Platform.OS !== 'web') {
    return undefined;
  }

  return {
    boxShadow: sombraCss,
  } as unknown as ViewStyle;
}

/** Retorna estilo web para cards com transição suave, sombra de repouso/hover e movimento vertical no hover. */
export function estiloHoverCardWeb(
  tema: Tema,
  emHover: boolean,
  deslocamentoY: number = -4,
): ViewStyle | undefined {
  if (Platform.OS !== 'web') {
    return undefined;
  }

  return {
    cursor: 'pointer',
    transitionProperty: 'transform, box-shadow, border-color',
    transitionDuration: '150ms',
    transitionTimingFunction: 'ease',
    boxShadow: emHover ? tema.extras.sombraCss : tema.extras.sombraRepousoCss,
    transform: [{ translateY: emHover ? deslocamentoY : 0 }],
  } as unknown as ViewStyle;
}

/** Retorna o gradiente sutil de textura (ex.: scanlines do tema Suspense e terror) no ambiente web. */
export function estiloTexturaWeb(texturaFundoCss?: string): ViewStyle | undefined {
  if (Platform.OS !== 'web' || !texturaFundoCss) {
    return undefined;
  }

  return {
    backgroundImage: texturaFundoCss,
  } as unknown as ViewStyle;
}
