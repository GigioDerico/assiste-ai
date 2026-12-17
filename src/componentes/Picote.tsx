import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import { useTema } from '../temas/ThemeProvider';

export interface PicoteProps {
  /** Cor usada nos recortes semicirculares externos para simular o fundo atrás do ingresso. */
  corFundoCorte?: string;
  /** Tamanho do recorte semicircular nas extremidades (padrão 20 px, raio 10 px). */
  tamanhoCorte?: number;
}

/** Linha picotada horizontal com recortes laterais em meia-lua de ingresso. */
export function PicoteHorizontal({
  corFundoCorte,
  tamanhoCorte = 20,
}: PicoteProps) {
  const { tema } = useTema();
  const corCorte = corFundoCorte ?? tema.cor.fundo;
  const raio = tamanhoCorte / 2;

  return (
    <View style={[estilos.horizontal, { height: tamanhoCorte }]} pointerEvents="none">
      <View
        style={[
          estilos.linhaHorizontal,
          {
            top: Math.max(0, (tamanhoCorte - 2) / 2),
            left: raio + 2,
            right: raio + 2,
          },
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
            left: -raio,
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
            right: -raio,
            top: 0,
          },
        ]}
      />
    </View>
  );
}

/** Linha picotada vertical com recortes superior e inferior em meia-lua de ingresso. */
export function PicoteVertical({
  corFundoCorte,
  tamanhoCorte = 20,
}: PicoteProps) {
  const { tema } = useTema();
  const corCorte = corFundoCorte ?? tema.cor.fundo;
  const raio = tamanhoCorte / 2;

  return (
    <View style={[estilos.vertical, { width: tamanhoCorte }]} pointerEvents="none">
      <View
        style={[
          estilos.linhaVertical,
          {
            left: Math.max(0, (tamanhoCorte - 2) / 2),
            top: raio + 2,
            bottom: raio + 2,
          },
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
            top: -raio,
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
            bottom: -raio,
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
    zIndex: 2,
  },
  linhaHorizontal: {
    position: 'absolute',
    height: 2,
    overflow: 'hidden',
  },
  vertical: {
    alignSelf: 'stretch',
    position: 'relative',
    zIndex: 2,
  },
  linhaVertical: {
    position: 'absolute',
    width: 2,
    overflow: 'hidden',
  },
  recorte: {
    position: 'absolute',
    borderWidth: 1,
    zIndex: 3,
  },
});
