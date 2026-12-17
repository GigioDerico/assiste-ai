import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTema } from '../temas/ThemeProvider';
import { useResponsivo } from '../temas/useResponsivo';

const NOTAS_DISPONIVEIS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
const CAMINHO_ESTRELA =
  'm12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17l-5.4 2.8 1.1-6.1-4.5-4.3 6.1-.8z';

/** Propriedades aceitas pelo seletor de estrelas `Estrelas`. */
export interface EstrelasProps {
  valor: number | null;
  aoSelecionar: (nota: number) => void;
  desabilitado?: boolean;
}

/** Linha única com 10 estrelas clicáveis para nota inteira de 1 a 10 (N1). */
export function Estrelas({
  valor,
  aoSelecionar,
  desabilitado = false,
}: EstrelasProps) {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();
  const tamanhoIcone = ehDesktop ? 34 : 26;

  return (
    <View
      testID="linha-estrelas"
      accessibilityLabel="Escolha de 1 a 10"
      style={estilos.linha}
    >
      {NOTAS_DISPONIVEIS.map((nota) => {
        const selecionada = valor !== null && nota <= valor;

        return (
          <Pressable
            key={nota}
            accessibilityRole="button"
            accessibilityLabel={`Nota ${nota}`}
            accessibilityState={{ selected: selecionada, disabled: desabilitado }}
            disabled={desabilitado}
            onPress={() => aoSelecionar(nota)}
            style={({ pressed }) => [
              estilos.botaoEstrela,
              pressed && estilos.pressionado,
            ]}
          >
            <Svg width={tamanhoIcone} height={tamanhoIcone} viewBox="0 0 24 24">
              <Path
                d={CAMINHO_ESTRELA}
                fill={selecionada ? tema.cor.estrela : 'none'}
                stroke={tema.cor.estrela}
                strokeWidth={1.8}
                strokeLinejoin="round"
              />
            </Svg>
          </Pressable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  botaoEstrela: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressionado: {
    opacity: 0.75,
  },
});
