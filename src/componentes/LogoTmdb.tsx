import React from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';

/** Marca vetorial do TMDB para atribuição obrigatória na tela Ajustes (A4). */
export function LogoTmdb() {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Logo TMDB"
    >
      <Svg width={104} height={42} viewBox="0 0 104 42">
        <Defs>
          <LinearGradient id="tmdbGrad" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#90CEA1" />
            <Stop offset="1" stopColor="#01B4E4" />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={104} height={42} rx={8} fill="#0D253F" />
        <SvgText
          x={14}
          y={25}
          fill="url(#tmdbGrad)"
          fontSize={18}
          fontWeight="800"
          letterSpacing={1}
        >
          TMDB
        </SvgText>
        <Rect x={14} y={30} width={76} height={4} rx={2} fill="url(#tmdbGrad)" />
      </Svg>
    </View>
  );
}
