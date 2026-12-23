import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet } from 'react-native';
import Svg, { Circle, Defs, G, Mask, Path, Rect, Text } from 'react-native-svg';

import { useTema } from '../temas/ThemeProvider';
import { usePreferenciaReduzirMovimento } from '../temas/useReduzirMovimento';

export interface CarimboVistoProps {
  /** Lado do quadrado ocupado pelo carimbo, em px. */
  tamanho: number;
  /** Carimba com animação, uma vez. */
  animar?: boolean;
  /** Chamado quando a entrada termina (na hora, se a pessoa reduz movimento). */
  onFimAnimacao?: () => void;
}

/** Falhas de tinta do desenho de referência, em `[cx, cy, r]`. */
const FALHAS: [number, number, number][] = [
  [53, 73.9, 1.4],
  [91.3, 75.3, 1.1],
  [91.2, 71.9, 0.6],
  [49.5, 64.7, 0.7],
  [16.1, 82.5, 0.8],
  [66.6, 98.8, 1.8],
  [35.4, 47, 1.9],
  [108.8, 74.7, 1],
  [68.6, 70.9, 1],
  [66.9, 44.4, 1.4],
  [42.9, 39.6, 1.3],
  [70.1, 64.2, 0.9],
  [47.6, 33.4, 1],
  [33.7, 44.3, 1],
  [71.8, 18.7, 0.9],
  [29.4, 44.6, 1.7],
  [57.1, 37.8, 1.9],
  [81.3, 79.5, 1.6],
  [78.7, 86.5, 0.7],
  [37.3, 19.7, 1.3],
  [76.8, 43.3, 1.5],
  [29.3, 39.3, 1.2],
  [89.6, 13.4, 1.2],
  [54.3, 50.5, 1.5],
  [25.3, 14, 1.7],
  [54.1, 86.6, 1.5],
  [90.8, 64.4, 0.8],
  [68.1, 67.3, 1.6],
  [74, 74.8, 1.1],
  [68.3, 51.3, 1.2],
  [10.3, 44.1, 1.7],
  [74.4, 43.5, 1.1],
  [27, 100.5, 1.8],
  [69.8, 73.7, 0.9],
  [65.9, 115.7, 1.9],
  [12.6, 30.3, 1.6],
  [116, 61.4, 1.8],
  [21.9, 101, 2],
  [113.6, 43.7, 2.2],
  [4.3, 54.6, 2.1],
  [35, 9.9, 1.3],
  [105.2, 27, 2.3],
  [99.5, 20.3, 2.3],
  [16.3, 95, 1.8],
];

/** Carimbo gasto "VISTO" de título assistido. Não recebe toque. */
export function CarimboVisto({
  tamanho,
  animar = false,
  onFimAnimacao,
}: CarimboVistoProps) {
  const { tema } = useTema();
  const reduzir = usePreferenciaReduzirMovimento();
  const idMascara = `carimbo-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  const [progresso] = useState(() => new Animated.Value(animar ? 0 : 1));
  const jaAnimouRef = useRef(false);
  const onFimRef = useRef(onFimAnimacao);

  // Também layout effect, e antes do de baixo: ele pode chamar o callback na hora.
  useLayoutEffect(() => {
    onFimRef.current = onFimAnimacao;
  });

  // Layout effect: volta ao início antes da pintura, sem piscar o carimbo já no lugar.
  useLayoutEffect(() => {
    if (!animar) {
      jaAnimouRef.current = false;
      progresso.setValue(1);
      return undefined;
    }
    if (reduzir === null || jaAnimouRef.current) {
      return undefined;
    }

    const encerrar = () => {
      jaAnimouRef.current = true;
      onFimRef.current?.();
    };

    if (reduzir) {
      progresso.setValue(1);
      encerrar();
      return undefined;
    }

    progresso.setValue(0);
    const animacao = Animated.timing(progresso, {
      toValue: 1,
      duration: 350,
      useNativeDriver: Platform.OS !== 'web',
    });
    animacao.start(({ finished }) => {
      if (finished) {
        encerrar();
      }
    });

    return () => animacao.stop();
  }, [animar, reduzir, progresso]);

  // Até saber a preferência, um carimbo que vai animar fica invisível.
  const aguardando = animar && reduzir === null;

  return (
    <Animated.View
      testID="carimbo-visto"
      accessible
      accessibilityRole="image"
      accessibilityLabel="Visto"
      pointerEvents="none"
      style={[
        aguardando ? estilos.invisivel : null,
        {
          width: tamanho,
          height: tamanho,
          transform: [
            {
              rotate: progresso.interpolate({
                inputRange: [0, 1],
                outputRange: ['-30deg', '-14deg'],
              }),
            },
            {
              scale: progresso.interpolate({ inputRange: [0, 1], outputRange: [1.8, 1] }),
            },
          ],
        },
      ]}
    >
      <Svg width={tamanho} height={tamanho} viewBox="0 0 120 120">
        <Defs>
          {/* Máscara de luminância: branco mostra a tinta, preto falha. Não são cores do tema. */}
          <Mask
            id={idMascara}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="120"
            height="120"
          >
            <Rect width="120" height="120" fill="#fff" />
            {FALHAS.map(([cx, cy, r]) => (
              <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill="#000" />
            ))}
          </Mask>
        </Defs>
        <G mask={`url(#${idMascara})`} fill="none" stroke={tema.cor.destaqueTexto}>
          <Circle
            cx={60}
            cy={60}
            r={55}
            fill={tema.cor.cartao}
            fillOpacity={0.6}
            strokeWidth={6}
          />
          <Circle cx={60} cy={60} r={44} strokeWidth={2.5} />
          <Path
            d="M42 36s7.6-10 18-10 18 10 18 10-7.6 10-18 10-18-10-18-10z"
            strokeWidth={4}
            strokeLinejoin="round"
          />
          <Circle cx={60} cy={36} r={4.6} fill={tema.cor.destaqueTexto} stroke="none" />
          <Rect
            x={14}
            y={52}
            width={92}
            height={30}
            rx={4}
            fill={tema.cor.destaqueTexto}
            stroke="none"
          />
          <Text
            x={60}
            y={75}
            textAnchor="middle"
            stroke="none"
            fill={tema.cor.cartao}
            fontFamily={tema.fonte.titulo}
            fontWeight={tema.fonte.tituloPeso}
            fontSize={23}
            letterSpacing={2}
          >
            VISTO
          </Text>
          <Path d="M48 95h24" strokeWidth={3.5} strokeLinecap="round" />
        </G>
      </Svg>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  invisivel: { opacity: 0 },
});
