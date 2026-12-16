import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { useTema } from '../temas/ThemeProvider';
import type { Tema } from '../temas/tokens';

/** Tamanhos pré-definidos para a marca vetorial do Assiste Aí. */
export type TamanhoLogo = 'pequeno' | 'medio' | 'grande';

/** Variantes visuais suportadas pelo componente `Logo`. */
export type VarianteLogo = 'padrao' | 'icone';

/** Propriedades do componente `Logo`. */
export interface LogoProps {
  tamanho?: TamanhoLogo;
  comTexto?: boolean;
  variante?: VarianteLogo;
}

interface DimensoesLogo {
  largura: number;
  altura: number;
  tamanhoFonte: number;
  espacamentoTexto: number;
  raioIcone: number;
  preenchimentoIcone: number;
}

const DIMENSOES_POR_TAMANHO: Record<TamanhoLogo, DimensoesLogo> = {
  pequeno: {
    largura: 64,
    altura: 50,
    tamanhoFonte: 18,
    espacamentoTexto: 8,
    raioIcone: 16,
    preenchimentoIcone: 8,
  },
  medio: {
    largura: 96,
    altura: 75,
    tamanhoFonte: 24,
    espacamentoTexto: 10,
    raioIcone: 24,
    preenchimentoIcone: 12,
  },
  grande: {
    largura: 150,
    altura: 118,
    tamanhoFonte: 36,
    espacamentoTexto: 14,
    raioIcone: 28,
    preenchimentoIcone: 16,
  },
};

const LABEL_ACESSIBILIDADE = 'Logo do Assiste Aí: três pessoas no sofá com pipoca e play';
const COR_CONTORNO_ICONE = '#F4F7FB';

function resolverCoresLogo(tema: Tema, ehIcone: boolean) {
  const { logo } = tema.extras;
  const branco = tema.cor.sobreDestaque;

  if (ehIcone) {
    return {
      sofa: logo.sofa,
      sofaBrilho: logo.sofaBrilho,
      traco: logo.fundoIcone,
      contorno: COR_CONTORNO_ICONE,
      separador: COR_CONTORNO_ICONE,
      sorriso: COR_CONTORNO_ICONE,
      brilho: logo.sofa,
      listra: logo.listra,
      pipoca: branco,
      anel: branco,
      textoAssiste: branco,
      textoAi: logo.textoAi,
    };
  }

  return {
    sofa: logo.sofa,
    sofaBrilho: logo.sofaBrilho,
    traco: logo.traco,
    contorno: logo.traco,
    separador: tema.cor.fundo,
    sorriso: tema.cor.fundo,
    brilho: logo.brilho,
    listra: logo.listra,
    pipoca: logo.pipoca,
    anel: branco,
    textoAssiste: tema.cor.texto,
    textoAi: logo.textoAi,
  };
}

/** Marca vetorial oficial do Assiste Aí (três pessoas no sofá com pipoca e botão play). */
export function Logo({
  tamanho = 'medio',
  comTexto = false,
  variante = 'padrao',
}: LogoProps) {
  const { tema } = useTema();
  const ehIcone = variante === 'icone';
  const dimensoes = DIMENSOES_POR_TAMANHO[tamanho];
  const cores = useMemo(() => resolverCoresLogo(tema, ehIcone), [tema, ehIcone]);

  return (
    <View
      testID="logo-container"
      style={[
        estilos.container,
        comTexto && { gap: dimensoes.espacamentoTexto },
        ehIcone && {
          backgroundColor: tema.extras.logo.fundoIcone,
          borderRadius: dimensoes.raioIcone,
          padding: dimensoes.preenchimentoIcone,
        },
      ]}
    >
      <Svg
        width={dimensoes.largura}
        height={dimensoes.altura}
        viewBox="0 0 120 94"
        accessibilityRole="image"
        accessibilityLabel={LABEL_ACESSIBILIDADE}
      >
        <Path
          d="M88 1Q89.2 6.8 95 8Q89.2 9.2 88 15Q86.8 9.2 81 8Q86.8 6.8 88 1Z"
          fill={cores.brilho}
        />
        <Path
          d="M103 14Q103.8 17.2 107 18Q103.8 18.8 103 22Q102.2 18.8 99 18Q102.2 17.2 103 14Z"
          fill={cores.brilho}
        />

        <Rect
          x={14}
          y={36}
          width={92}
          height={30}
          rx={10}
          fill={cores.sofa}
          stroke={cores.contorno}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        <Rect
          x={20}
          y={60}
          width={80}
          height={14}
          rx={5}
          fill={cores.sofaBrilho}
          stroke={cores.contorno}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        <Rect
          x={12}
          y={70}
          width={96}
          height={14}
          rx={5}
          fill={cores.sofa}
          stroke={cores.contorno}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        <Rect
          x={3}
          y={47}
          width={21}
          height={35}
          rx={10}
          fill={cores.sofa}
          stroke={cores.contorno}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        <Rect
          x={96}
          y={47}
          width={21}
          height={35}
          rx={10}
          fill={cores.sofa}
          stroke={cores.contorno}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        <Rect x={18} y={83} width={7} height={9} rx={2} fill={cores.contorno} />
        <Rect x={95} y={83} width={7} height={9} rx={2} fill={cores.contorno} />

        <Path
          d="M25 45Q25 38 32 38L40 38Q47 38 47 45L45 64L27 64Z"
          fill={cores.traco}
          stroke={cores.separador}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        <Path
          d="M49 38Q49 32 56 32L64 32Q71 32 71 38L69 62L51 62Z"
          fill={cores.traco}
          stroke={cores.separador}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        <Path
          d="M73 45Q73 38 80 38L88 38Q95 38 95 45L93 64L75 64Z"
          fill={cores.traco}
          stroke={cores.separador}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />

        <Path
          d="M31 62L29 81M41 62L43 81M79 62L77 81M89 62L91 81"
          stroke={cores.separador}
          strokeWidth={8.5}
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M31 62L29 81M41 62L43 81M79 62L77 81M89 62L91 81"
          stroke={cores.traco}
          strokeWidth={4.5}
          strokeLinecap="round"
          fill="none"
        />

        <Path
          d="M53 37Q43 33 31 40M67 37Q77 33 89 40"
          stroke={cores.separador}
          strokeWidth={8}
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M53 37Q43 33 31 40M67 37Q77 33 89 40"
          stroke={cores.traco}
          strokeWidth={4}
          strokeLinecap="round"
          fill="none"
        />

        <Circle
          cx={36}
          cy={27}
          r={9}
          fill={cores.traco}
          stroke={cores.separador}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        <Circle
          cx={60}
          cy={20}
          r={10}
          fill={cores.traco}
          stroke={cores.separador}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        <Circle
          cx={84}
          cy={27}
          r={9}
          fill={cores.traco}
          stroke={cores.separador}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />

        <Path
          d="M31 28.5Q36 35.5 41 28.5Z M54 21.5Q60 29 66 21.5Z M79 28.5Q84 35.5 89 28.5Z"
          fill={cores.sorriso}
        />

        <Circle
          cx={54.5}
          cy={42.5}
          r={3.4}
          fill={cores.pipoca}
          stroke={cores.contorno}
          strokeWidth={1.4}
        />
        <Circle
          cx={65.5}
          cy={42.5}
          r={3.4}
          fill={cores.pipoca}
          stroke={cores.contorno}
          strokeWidth={1.4}
        />
        <Circle
          cx={58}
          cy={40}
          r={3.4}
          fill={cores.pipoca}
          stroke={cores.contorno}
          strokeWidth={1.4}
        />
        <Circle
          cx={62.5}
          cy={39.5}
          r={3.4}
          fill={cores.pipoca}
          stroke={cores.contorno}
          strokeWidth={1.4}
        />

        <Path
          d="M52.5 44L67.5 44L65.5 60L54.5 60Z"
          fill={cores.pipoca}
          stroke={cores.contorno}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
        <Path
          d="M57.4 45L58 59M62.6 45L62 59"
          stroke={cores.listra}
          strokeWidth={2.4}
          fill="none"
        />

        <Circle cx={60} cy={69} r={14} fill={cores.anel} opacity={0.22} />
        <Circle
          cx={60}
          cy={69}
          r={10}
          fill={cores.sofa}
          stroke={cores.anel}
          strokeWidth={3}
        />
        <Path d="M57 64L66 69L57 74Z" fill={cores.anel} />
      </Svg>

      {comTexto ? (
        <Text
          style={[
            estilos.marcaTexto,
            {
              color: cores.textoAssiste,
              fontFamily: tema.fonte.titulo,
              fontWeight: tema.fonte.tituloPeso,
              fontSize: dimensoes.tamanhoFonte,
              lineHeight: dimensoes.tamanhoFonte,
              letterSpacing: tema.fonte.tituloEspacamento,
            },
          ]}
        >
          ASSISTE <Text style={{ color: cores.textoAi }}>AÍ</Text>
        </Text>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  marcaTexto: {
    textAlign: 'center',
  },
});
