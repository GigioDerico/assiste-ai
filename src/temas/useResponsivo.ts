import { useWindowDimensions } from 'react-native';

/** Largura mínima (em dp/px) para ativar o layout desktop com barra lateral. */
export const BREAKPOINT_DESKTOP = 760;

/** Largura mínima (em dp/px) para ativar o layout de tela larga com duas colunas. */
export const BREAKPOINT_TELA_LARGA = 1080;

/** Informações de largura e breakpoints responsivos da janela atual. */
export interface EstadoResponsivo {
  largura: number;
  altura: number;
  ehDesktop: boolean;
  ehTelaLarga: boolean;
}

/** Retorna as dimensões atuais da janela e flags de breakpoint para web e mobile. */
export function useResponsivo(): EstadoResponsivo {
  const { width, height } = useWindowDimensions();

  return {
    largura: width,
    altura: height,
    ehDesktop: width > BREAKPOINT_DESKTOP,
    ehTelaLarga: width > BREAKPOINT_TELA_LARGA,
  };
}
