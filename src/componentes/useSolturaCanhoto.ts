import { useLayoutEffect, useState } from 'react';
import { Animated, Platform } from 'react-native';

import type { EstadoIngresso } from '../dominio/listas';
import { usePreferenciaReduzirMovimento } from '../temas/useReduzirMovimento';

export interface DeslocamentoCanhoto {
  x: number;
  y: number;
  graus: number;
}

/** Transform do canhoto solto do ingresso. Só anima em `visto_animando`. */
export function useSolturaCanhoto(
  estado: EstadoIngresso,
  { x, y, graus }: DeslocamentoCanhoto,
) {
  const reduzir = usePreferenciaReduzirMovimento();
  const animar = estado === 'visto_animando';
  const [progresso] = useState(() => new Animated.Value(animar ? 0 : 1));

  // Layout effect: volta ao início antes da pintura, junto com o carimbo.
  useLayoutEffect(() => {
    if (!animar || reduzir) {
      progresso.setValue(1);
      return undefined;
    }
    progresso.setValue(0);
    if (reduzir === null) {
      return undefined;
    }
    const animacao = Animated.timing(progresso, {
      toValue: 1,
      duration: 350,
      useNativeDriver: Platform.OS !== 'web',
    });
    animacao.start();

    return () => animacao.stop();
  }, [animar, reduzir, progresso]);

  return {
    transform: [
      { translateX: progresso.interpolate({ inputRange: [0, 1], outputRange: [0, x] }) },
      { translateY: progresso.interpolate({ inputRange: [0, 1], outputRange: [0, y] }) },
      {
        rotate: progresso.interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', `${graus}deg`],
        }),
      },
    ],
  };
}
