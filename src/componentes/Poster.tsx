import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { useTema } from '../temas/ThemeProvider';

const BASE_URL_POSTER_TMDB = 'https://image.tmdb.org/t/p/w342';

/** Propriedades aceitas pelo componente `Poster`. */
export interface PosterProps {
  caminho?: string | null;
  largura: number;
  altura: number;
  circular?: boolean;
  preencher?: boolean;
  raio?: number;
  textoAlternativo: string;
}

/** Exibe pôster ou foto do TMDB com fallback vetorial estilizado pelo tema. */
export function Poster({
  caminho,
  largura,
  altura,
  circular = false,
  preencher = false,
  raio: raioProp,
  textoAlternativo,
}: PosterProps) {
  const { tema } = useTema();
  const raio =
    raioProp !== undefined
      ? raioProp
      : circular
        ? preencher
          ? 999
          : Math.min(largura, altura) / 2
        : tema.raio.pequeno;
  const tamanhoIcone = Math.max(20, Math.round(Math.min(largura, altura) * 0.36));
  const estiloDimensoes = preencher
    ? { width: '100%' as const, aspectRatio: circular ? 1 : 2 / 3 }
    : { width: largura, height: altura };

  if (caminho) {
    return (
      <Image
        source={{ uri: `${BASE_URL_POSTER_TMDB}${caminho}` }}
        contentFit="cover"
        accessibilityLabel={textoAlternativo}
        style={[
          estilos.imagem,
          estiloDimensoes,
          {
            borderRadius: raio,
            backgroundColor: tema.cor.rebaixada,
          },
        ]}
      />
    );
  }

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={textoAlternativo}
      style={[
        estilos.placeholder,
        estiloDimensoes,
        {
          borderRadius: raio,
          backgroundColor: tema.cor.rebaixada,
          borderColor: tema.cor.borda,
        },
      ]}
    >
      <Svg width={tamanhoIcone} height={tamanhoIcone} viewBox="0 0 24 24" fill="none">
        {circular ? (
          <>
            <Circle
              cx={12}
              cy={8.5}
              r={3.5}
              stroke={tema.cor.textoSuave}
              strokeWidth={1.75}
            />
            <Path
              d="M5.5 19.5C6.8 16.2 9.2 14.5 12 14.5C14.8 14.5 17.2 16.2 18.5 19.5"
              stroke={tema.cor.textoSuave}
              strokeWidth={1.75}
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            <Rect
              x={3.5}
              y={4.5}
              width={17}
              height={15}
              rx={2.5}
              stroke={tema.cor.textoSuave}
              strokeWidth={1.75}
            />
            <Circle cx={9} cy={10} r={1.5} fill={tema.cor.textoSuave} />
            <Path
              d="M6 17L10.5 12.5L13.5 15.5L16 13L18.5 17"
              stroke={tema.cor.textoSuave}
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}
      </Svg>
    </View>
  );
}

const estilos = StyleSheet.create({
  imagem: {
    overflow: 'hidden',
  },
  placeholder: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
