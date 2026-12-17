import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import { useTema } from '../temas/ThemeProvider';

export interface PicoteProps {
  /** Cor usada nos recortes semicirculares externos para simular o fundo atrás do ingresso. */
  corFundoCorte?: string;
  /** Tamanho do recorte semicircular nas extremidades (padrão 16 px). */
  tamanhoCorte?: number;
}

/** Linha picotada horizontal com recortes laterais de ingresso/bilhete. */
export function PicoteHorizontal({
  corFundoCorte,
  tamanhoCorte = 16,
}: PicoteProps) {
  const { tema } = useTema();
  const corCorte = corFundoCorte ?? tema.cor.fundo;
  const raio = tamanhoCorte / 2;

  return (
    <View style={[estilos.horizontal, { height: tamanhoCorte }]} pointerEvents="none">
      <View
        style={[
          estilos.linhaHorizontal,
          { top: Math.max(0, (tamanhoCorte - 2) / 2) },
        ]}
      >
        <Svg width={1200} height={2}>
          <Line
            x1="0"
            y1="1"
            x2="1200"
            y2="1"
            stroke={tema.cor.borda}
            strokeWidth={2}
            strokeDasharray="6 5"
          />
        </Svg>
      </View>
      <View
        style={[
          estilos.recorte,
          {
            width: tamanhoCorte,
            height: tamanhoCorte,
            borderRadius: raio,
            backgroundColor: corCorte,
            borderColor: tema.cor.borda,
            left: -raio - 1,
            top: 0,
          },
        ]}
      />
      <View
        style={[
          estilos.recorte,
          {
            width: tamanhoCorte,
            height: tamanhoCorte,
            borderRadius: raio,
            backgroundColor: corCorte,
            borderColor: tema.cor.borda,
            right: -raio - 1,
            top: 0,
          },
        ]}
      />
    </View>
  );
}

/** Linha picotada vertical com recortes superior e inferior de ingresso/bilhete. */
export function PicoteVertical({
  corFundoCorte,
  tamanhoCorte = 16,
}: PicoteProps) {
  const { tema } = useTema();
  const corCorte = corFundoCorte ?? tema.cor.fundo;
  const raio = tamanhoCorte / 2;

  return (
    <View style={[estilos.vertical, { width: tamanhoCorte }]} pointerEvents="none">
      <View
        style={[
          estilos.linhaVertical,
          { left: Math.max(0, (tamanhoCorte - 2) / 2) },
        ]}
      >
        <Svg width={2} height={400}>
          <Line
            x1="1"
            y1="0"
            x2="1"
            y2="400"
            stroke={tema.cor.borda}
            strokeWidth={2}
            strokeDasharray="5 5"
          />
        </Svg>
      </View>
      <View
        style={[
          estilos.recorte,
          {
            width: tamanhoCorte,
            height: tamanhoCorte,
            borderRadius: raio,
            backgroundColor: corCorte,
            borderColor: tema.cor.borda,
            top: -raio - 1,
            left: 0,
          },
        ]}
      />
      <View
        style={[
          estilos.recorte,
          {
            width: tamanhoCorte,
            height: tamanhoCorte,
            borderRadius: raio,
            backgroundColor: corCorte,
            borderColor: tema.cor.borda,
            bottom: -raio - 1,
            left: 0,
          },
        ]}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  horizontal: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
    zIndex: 2,
  },
  linhaHorizontal: {
    position: 'absolute',
    left: 10,
    right: 10,
    height: 2,
    overflow: 'hidden',
  },
  vertical: {
    alignSelf: 'stretch',
    position: 'relative',
    overflow: 'hidden',
    zIndex: 2,
  },
  linhaVertical: {
    position: 'absolute',
    top: 8,
    bottom: 8,
    width: 2,
    overflow: 'hidden',
  },
  recorte: {
    position: 'absolute',
    borderWidth: 1,
  },
});
