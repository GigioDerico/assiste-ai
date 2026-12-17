import { useWindowDimensions } from 'react-native';

/** Largura mínima (em dp/px) considerada faixa de tablet (usa menu inferior igual ao mobile). */
export const BREAKPOINT_TABLET = 768;

/** Largura mínima (em dp/px) acima da qual o layout exibe a barra lateral fixa no desktop. */
export const BREAKPOINT_DESKTOP = 960;

/** Largura mínima (em dp/px) para ativar o layout de tela larga com duas colunas. */
export const BREAKPOINT_TELA_LARGA = 1080;

/** Informações de largura e breakpoints responsivos da janela atual. */
export interface EstadoResponsivo {
  largura: number;
  altura: number;
  ehTablet?: boolean;
  ehDesktop: boolean;
  ehTelaLarga: boolean;
}

/** Retorna as dimensões atuais da janela e flags de breakpoint para mobile, tablet e desktop. */
export function useResponsivo(): EstadoResponsivo {
  const { width, height } = useWindowDimensions();

  return {
    largura: width,
    altura: height,
    ehTablet: width >= BREAKPOINT_TABLET && width <= BREAKPOINT_DESKTOP,
    ehDesktop: width > BREAKPOINT_DESKTOP,
    ehTelaLarga: width > BREAKPOINT_TELA_LARGA,
  };
}
