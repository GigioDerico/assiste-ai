import * as Linking from 'expo-linking';

/** Link preparado no toque para ser aberto depois de uma operação assíncrona. */
export interface LinkPreparado {
  /** Devolve `false` quando não foi possível abrir. */
  abrir: (url: string) => Promise<boolean>;
  cancelar: () => void;
}

/** No app não há bloqueio de pop-up: basta abrir quando o endereço estiver pronto. */
export function prepararLink(): LinkPreparado {
  return {
    abrir: (url) =>
      Linking.openURL(url).then(
        () => true,
        () => false,
      ),
    cancelar: () => undefined,
  };
}
