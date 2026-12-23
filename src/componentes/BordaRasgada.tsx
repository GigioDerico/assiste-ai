import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTema } from '../temas/ThemeProvider';

export interface BordaRasgadaProps {
  /** Lado da peça pai que aparece rasgado. */
  lado: 'topo' | 'base' | 'esquerda' | 'direita';
  /** Cor que aparece dentro dos dentes, simulando o fundo atrás do ingresso. */
  corFundo?: string;
}

const PROFUNDIDADE = 7;
const PASSO = 12;
/** Comprimento folgado: o que passa do tamanho da peça fica escondido. */
const COMPRIMENTO = 1200;

/**
 * Zigue-zague que entra `PROFUNDIDADE` px a partir da borda externa. `base` e `direita`
 * são espelhados para os dentes apontarem sempre para dentro da peça.
 */
function tracarDentes(lado: BordaRasgadaProps['lado']) {
  const horizontal = lado === 'topo' || lado === 'base';
  const espelhado = lado === 'base' || lado === 'direita';

  const ponto = (ao: number, fundura: number) => {
    const transversal = espelhado ? PROFUNDIDADE - fundura : fundura;
    return horizontal ? `${ao} ${transversal}` : `${transversal} ${ao}`;
  };

  const pontos: string[] = [];
  for (let i = 0; i * (PASSO / 2) <= COMPRIMENTO; i += 1) {
    pontos.push(ponto(i * (PASSO / 2), i % 2 === 0 ? 0 : PROFUNDIDADE));
  }
  const traco = `M${pontos.join(' L')}`;

  return { traco, area: `${traco} L${ponto(COMPRIMENTO, 0)} Z` };
}

/**
 * Borda de ingresso destacado, sobreposta a um dos lados da peça pai.
 * A pai precisa de borda de 1 px nesse lado e não pode ter `overflow: 'hidden'`.
 */
export function BordaRasgada({ lado, corFundo }: BordaRasgadaProps) {
  const { tema } = useTema();
  const horizontal = lado === 'topo' || lado === 'base';
  const { traco, area } = tracarDentes(lado);

  return (
    <View style={[estilos.faixa, estilos[lado]]} pointerEvents="none">
      <Svg
        width={horizontal ? COMPRIMENTO : PROFUNDIDADE}
        height={horizontal ? PROFUNDIDADE : COMPRIMENTO}
      >
        <Path d={area} fill={corFundo ?? tema.cor.fundo} />
        <Path d={traco} fill="none" stroke={tema.cor.borda} strokeWidth={1} />
      </Svg>
    </View>
  );
}

// O -1 cobre a borda de 1 px da peça pai, que ficaria reta por fora dos dentes.
const estilos = StyleSheet.create({
  faixa: {
    position: 'absolute',
    overflow: 'hidden',
    zIndex: 2,
  },
  topo: { top: -1, left: 0, right: 0, height: PROFUNDIDADE },
  base: { bottom: -1, left: 0, right: 0, height: PROFUNDIDADE },
  esquerda: { left: -1, top: 0, bottom: 0, width: PROFUNDIDADE },
  direita: { right: -1, top: 0, bottom: 0, width: PROFUNDIDADE },
});
