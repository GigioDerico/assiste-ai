import React, { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { useTema } from '../temas/ThemeProvider';
import { usePreferenciaReduzirMovimento } from '../temas/useReduzirMovimento';

const LARGURA = 132;
const ALTURA = 96;
/** Uma fala de cada lado. */
const DURACAO_CICLO_MS = 4000;

/** Balão em destaque entre os instantes dados do ciclo; no resto, recua. */
function estiloFala(ciclo: Animated.Value, instantes: number[], valores: number[]) {
  const entre = (menor: number, maior: number) =>
    ciclo.interpolate({
      inputRange: instantes,
      outputRange: valores.map((v) => menor + (maior - menor) * v),
    });
  return {
    opacity: entre(0.35, 1),
    transform: [{ translateY: entre(3, 0) }, { scale: entre(0.88, 1) }],
  };
}

/** Desenho decorativo de duas pessoas conversando, com balões que se alternam. */
export function PessoasConversando() {
  const { tema } = useTema();
  const reduzir = usePreferenciaReduzirMovimento();
  const [ciclo] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduzir !== false) {
      return undefined;
    }
    ciclo.setValue(0);
    const animacao = Animated.loop(
      Animated.timing(ciclo, {
        toValue: 1,
        duration: DURACAO_CICLO_MS,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      }),
    );
    animacao.start();
    return () => animacao.stop();
  }, [ciclo, reduzir]);

  const parado = reduzir !== false;
  const { cor } = tema;

  return (
    <View
      testID="pessoas-conversando"
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[
        estilos.cena,
        { backgroundColor: cor.rebaixada, borderRadius: tema.raio.pequeno },
      ]}
    >
      <Svg width={LARGURA} height={ALTURA} viewBox="0 0 132 96">
        <Circle cx={36} cy={59} r={11} fill={cor.textoSuave} fillOpacity={0.55} />
        <Path
          d="M14 96v-4a18 18 0 0 1 18-18h8a18 18 0 0 1 18 18v4z"
          fill={cor.textoSuave}
          fillOpacity={0.55}
        />
        <Circle cx={96} cy={59} r={11} fill={cor.destaque} />
        <Path
          d="M74 96v-4a18 18 0 0 1 18-18h8a18 18 0 0 1 18 18v4z"
          fill={cor.destaque}
        />
      </Svg>

      <Animated.View
        testID="balao-esquerda"
        style={[
          estilos.balao,
          estilos.esquerda,
          parado
            ? estilos.parado
            : estiloFala(ciclo, [0, 0.42, 0.5, 0.92, 1], [1, 1, 0, 0, 1]),
        ]}
      >
        <Svg width={48} height={36} viewBox="0 0 48 36">
          <Path
            d="M10 2h28a8 8 0 0 1 8 8v8a8 8 0 0 1-8 8H26l-8 7v-7h-8a8 8 0 0 1-8-8v-8a8 8 0 0 1 8-8z"
            fill={cor.superficie}
            stroke={cor.destaqueTexto}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          {[15, 24, 33].map((x) => (
            <Circle key={x} cx={x} cy={14} r={2.5} fill={cor.destaqueTexto} />
          ))}
        </Svg>
      </Animated.View>

      <Animated.View
        testID="balao-direita"
        style={[
          estilos.balao,
          estilos.direita,
          parado
            ? estilos.parado
            : estiloFala(ciclo, [0, 0.42, 0.5, 0.92, 1], [0, 0, 1, 1, 0]),
        ]}
      >
        <Svg width={48} height={36} viewBox="0 0 48 36">
          <Path
            d="M10 2h28a8 8 0 0 1 8 8v8a8 8 0 0 1-8 8h-8v7l-8-7H10a8 8 0 0 1-8-8v-8a8 8 0 0 1 8-8z"
            fill={cor.destaque}
          />
          <Path
            d="M13 11h22M13 18h14"
            stroke={cor.sobreDestaque}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        </Svg>
      </Animated.View>
    </View>
  );
}

const estilos = StyleSheet.create({
  cena: { width: LARGURA, height: ALTURA, overflow: 'hidden' },
  balao: { position: 'absolute', top: 8 },
  esquerda: { left: 14 },
  direita: { right: 14 },
  parado: { opacity: 1 },
});
