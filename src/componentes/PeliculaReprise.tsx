import React from 'react';
import { StyleSheet, View } from 'react-native';

export interface PeliculaRepriseProps {
  /** Total de quadros preenchidos (1 por hora no mês; 1 por dia no ano). */
  quadros: number;
  unidade: 'hora' | 'dia';
  corFita: string;
  corQuadro: string;
  compacto?: boolean;
}

const MAX_LINHAS = 4;

/**
 * Faixa de película de cinema usada na cena "Tempo de tela" e no cartão compartilhável.
 * No mês, cada linha tem 12 quadros (1h cada); no ano, 6 quadros (1 dia cada).
 */
export function PeliculaReprise({
  quadros,
  unidade,
  corFita,
  corQuadro,
  compacto = false,
}: PeliculaRepriseProps) {
  const porLinha = unidade === 'dia' ? 6 : 12;
  const totalExibido = Math.max(1, Math.min(quadros, porLinha * MAX_LINHAS));
  const numeroLinhas = Math.min(
    MAX_LINHAS,
    Math.max(1, Math.ceil(totalExibido / porLinha)),
  );
  const alturaQuadro = compacto
    ? unidade === 'dia'
      ? 18
      : 14
    : unidade === 'dia'
      ? 40
      : 26;
  const furos = unidade === 'dia' ? 12 : 16;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={
        unidade === 'dia'
          ? `Película com ${quadros} ${quadros === 1 ? 'quadro de 1 dia' : 'quadros de 1 dia'}`
          : `Película com ${quadros} ${quadros === 1 ? 'quadro de 1 hora' : 'quadros de 1 hora'}`
      }
      style={[estilos.container, compacto && estilos.containerCompacto]}
    >
      {Array.from({ length: numeroLinhas }, (_, indiceLinha) => {
        const inicio = indiceLinha * porLinha;
        return (
          <View
            key={indiceLinha}
            style={[
              estilos.faixa,
              {
                backgroundColor: corFita,
                paddingVertical: compacto ? 8 : 12,
              },
            ]}
          >
            <View style={estilos.furos} pointerEvents="none">
              {Array.from({ length: furos }, (__, j) => (
                <View
                  key={j}
                  style={[
                    estilos.furo,
                    {
                      backgroundColor: corQuadro,
                      height: compacto ? 3 : 4,
                    },
                  ]}
                />
              ))}
            </View>

            <View style={estilos.quadros}>
              {Array.from({ length: porLinha }, (__, col) => {
                const preenchido = inicio + col < totalExibido;
                return (
                  <View
                    key={col}
                    style={[
                      estilos.quadro,
                      {
                        height: alturaQuadro,
                        backgroundColor: corQuadro,
                        opacity: preenchido ? 1 : 0.3,
                      },
                    ]}
                  />
                );
              })}
            </View>

            <View style={estilos.furos} pointerEvents="none">
              {Array.from({ length: furos }, (__, j) => (
                <View
                  key={j}
                  style={[
                    estilos.furo,
                    {
                      backgroundColor: corQuadro,
                      height: compacto ? 3 : 4,
                    },
                  ]}
                />
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  container: {
    width: '100%',
    gap: 8,
  },
  containerCompacto: {
    gap: 6,
  },
  faixa: {
    borderRadius: 4,
    paddingHorizontal: 5,
    gap: 4,
  },
  furos: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
    paddingHorizontal: 2,
  },
  furo: {
    flex: 1,
    borderRadius: 1,
    opacity: 0.75,
  },
  quadros: {
    flexDirection: 'row',
    gap: 4,
  },
  quadro: {
    flex: 1,
    borderRadius: 2,
  },
});
