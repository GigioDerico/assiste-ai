import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTema } from '../temas/ThemeProvider';

const CAMINHO_ESTRELA =
  'm12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17l-5.4 2.8 1.1-6.1-4.5-4.3 6.1-.8z';
const NOTAS_DETALHE = [1, 2, 3, 4, 5] as const;

export interface ValoresDetalhesAvaliacao {
  scoreStory: number | null;
  scoreActing: number | null;
  scoreAudiovisual: number | null;
}

interface ConfigCategoriaDetalhe {
  chave: keyof ValoresDetalhesAvaliacao;
  titulo: string;
  descricao: string;
}

const CATEGORIAS_DETALHE: readonly ConfigCategoriaDetalhe[] = [
  {
    chave: 'scoreStory',
    titulo: 'Enredo',
    descricao: 'história e roteiro',
  },
  {
    chave: 'scoreActing',
    titulo: 'Atuação',
    descricao: 'elenco e personagens',
  },
  {
    chave: 'scoreAudiovisual',
    titulo: 'Imagem e som',
    descricao: 'fotografia e música',
  },
];

export interface DetalhesAvaliacaoEditorProps {
  valores: ValoresDetalhesAvaliacao;
  aoMudar: (chave: keyof ValoresDetalhesAvaliacao, valor: number | null) => void;
  desabilitado?: boolean;
}

/** Seletor opcional das 3 categorias de 1 a 5 estrelas; tocar na estrela ativa limpa a categoria. */
export function DetalhesAvaliacaoEditor({
  valores,
  aoMudar,
  desabilitado = false,
}: DetalhesAvaliacaoEditorProps) {
  const { tema } = useTema();

  return (
    <View style={estilos.blocoEditor}>
      <View style={estilos.cabecalhoEditor}>
        <Text
          style={[
            estilos.tituloEditor,
            { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
          ]}
        >
          Detalhes (opcional)
        </Text>
        <Text
          style={[
            estilos.ajudaEditor,
            { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
          ]}
        >
          Dê estrelas só ao que quiser. Toque de novo na mesma estrela para limpar.
        </Text>
      </View>

      <View style={estilos.listaCategorias}>
        {CATEGORIAS_DETALHE.map((cat) => {
          const atual = valores[cat.chave];

          return (
            <View key={cat.chave} style={estilos.linhaCategoria}>
              <View style={estilos.infoCategoria}>
                <Text
                  style={[
                    estilos.nomeCategoria,
                    { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                  ]}
                >
                  {cat.titulo}
                </Text>
                <Text
                  style={[
                    estilos.descCategoria,
                    { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                  ]}
                >
                  {cat.descricao}
                </Text>
              </View>

              <View style={estilos.grupoEstrelas}>
                {NOTAS_DETALHE.map((n) => {
                  const preenchida = atual !== null && n <= atual;
                  return (
                    <Pressable
                      key={n}
                      accessibilityRole="button"
                      accessibilityLabel={`${cat.titulo}: ${n} de 5`}
                      accessibilityState={{
                        selected: preenchida,
                        disabled: desabilitado,
                      }}
                      disabled={desabilitado}
                      onPress={() => aoMudar(cat.chave, atual === n ? null : n)}
                      style={({ pressed }) => [
                        estilos.botaoEstrelaPequena,
                        pressed && estilos.pressionado,
                      ]}
                    >
                      <Svg width={20} height={20} viewBox="0 0 24 24">
                        <Path
                          d={CAMINHO_ESTRELA}
                          fill={preenchida ? tema.cor.estrela : 'none'}
                          stroke={preenchida ? tema.cor.estrela : tema.cor.texto}
                          strokeWidth={1.8}
                          strokeLinejoin="round"
                        />
                      </Svg>
                    </Pressable>
                  );
                })}
              </View>

              <Text
                style={[
                  estilos.rotuloValor,
                  {
                    color: atual !== null ? tema.cor.texto : tema.cor.textoSuave,
                    fontFamily: atual !== null ? tema.fonte.textoSemi : tema.fonte.texto,
                    fontVariant: ['tabular-nums'],
                  },
                ]}
              >
                {atual !== null ? `${atual}/5` : 'sem nota'}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** Exibição compacta em estrelas pequenas dos detalhes preenchidos dentro do ingresso do título. */
export function DetalhesAvaliacaoResumo({
  scoreStory,
  scoreActing,
  scoreAudiovisual,
}: {
  scoreStory?: number | null;
  scoreActing?: number | null;
  scoreAudiovisual?: number | null;
}) {
  const { tema } = useTema();

  const preenchidos = [
    { chave: 'Enredo', valor: scoreStory ?? null },
    { chave: 'Atuação', valor: scoreActing ?? null },
    { chave: 'Imagem e som', valor: scoreAudiovisual ?? null },
  ].filter(
    (item): item is { chave: string; valor: number } =>
      typeof item.valor === 'number' && item.valor >= 1 && item.valor <= 5,
  );

  if (preenchidos.length === 0) {
    return null;
  }

  return (
    <View testID="resumo-detalhes-avaliacao" style={estilos.resumoLinha}>
      {preenchidos.map((item) => (
        <View key={item.chave} style={estilos.resumoItem}>
          <Text
            style={[
              estilos.resumoRotulo,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.textoSemi },
            ]}
          >
            {item.chave}
          </Text>
          <View
            accessible
            accessibilityLabel={`${item.chave}: ${item.valor} de 5`}
            style={estilos.resumoEstrelas}
          >
            {NOTAS_DETALHE.map((n) => {
              const preenchida = n <= item.valor;
              return (
                <Svg key={n} width={13} height={13} viewBox="0 0 24 24">
                  <Path
                    d={CAMINHO_ESTRELA}
                    fill={preenchida ? tema.cor.estrela : 'none'}
                    stroke={preenchida ? tema.cor.estrela : tema.cor.textoSuave}
                    strokeWidth={1.8}
                    strokeLinejoin="round"
                  />
                </Svg>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  blocoEditor: {
    gap: 10,
  },
  cabecalhoEditor: {
    gap: 2,
  },
  tituloEditor: {
    fontSize: 15,
    fontWeight: '700',
  },
  ajudaEditor: {
    fontSize: 13,
    lineHeight: 18,
  },
  listaCategorias: {
    gap: 10,
  },
  linhaCategoria: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  infoCategoria: {
    width: 140,
    minWidth: 120,
    gap: 1,
  },
  nomeCategoria: {
    fontSize: 14,
    fontWeight: '600',
  },
  descCategoria: {
    fontSize: 12,
  },
  grupoEstrelas: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  botaoEstrelaPequena: {
    width: 30,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rotuloValor: {
    fontSize: 12,
    minWidth: 58,
  },
  resumoLinha: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 14,
  },
  resumoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  resumoRotulo: {
    fontSize: 12,
    fontWeight: '600',
  },
  resumoEstrelas: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 1,
  },
  pressionado: {
    opacity: 0.75,
  },
});
