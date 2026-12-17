import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Botao } from '../../src/componentes/Botao';
import { Poster } from '../../src/componentes/Poster';
import { useToggleQueroAssistir } from '../../src/dados/consultas/avaliacoes';
import {
  useAssistidos,
  useQueroAssistir,
} from '../../src/dados/consultas/listas';
import { formatarDataCurtaPtBr } from '../../src/dominio/avaliacoes';
import type {
  ItemListaAssistido,
  ItemQueroAssistir,
} from '../../src/dominio/listas';
import { formatarNotaDecimal } from '../../src/dominio/notas';
import { useTema } from '../../src/temas/ThemeProvider';
import { useResponsivo } from '../../src/temas/useResponsivo';

type AbaLista = 'assistidos' | 'quero_assistir';

function rotaTitulo(mediaType: 'movie' | 'tv', tmdbId: number): string {
  return mediaType === 'tv' ? `/titulo/serie/${tmdbId}` : `/titulo/filme/${tmdbId}`;
}

function agruparEmLinhas<T>(itens: readonly T[], colunas: number): T[][] {
  const linhas: T[][] = [];
  for (let i = 0; i < itens.length; i += colunas) {
    linhas.push(itens.slice(i, i + colunas));
  }
  return linhas;
}

function formatarSubtituloAssistido(item: ItemListaAssistido): string {
  const tipo = item.mediaType === 'tv' ? 'Série' : 'Filme';
  const data = formatarDataCurtaPtBr(item.watchedOn);
  return `${tipo} · ${data}`;
}

function formatarSubtituloQueroAssistir(item: ItemQueroAssistir): string {
  const partes: string[] = [item.mediaType === 'tv' ? 'Série' : 'Filme'];
  if (item.year) {
    partes.push(String(item.year));
  }
  if (item.mediaType === 'tv' && item.seasonCount && item.seasonCount > 0) {
    partes.push(
      item.seasonCount === 1
        ? '1 temporada'
        : `${item.seasonCount} temporadas`,
    );
  }
  return partes.join(' · ');
}

/** Tela 6 · Minhas listas: Assistidos e Quero assistir (L1–L4). */
export default function ListasScreen() {
  const { tema } = useTema();
  const { largura, ehDesktop, ehTelaLarga } = useResponsivo();
  const router = useRouter();
  const [abaAtiva, setAbaAtiva] = useState<AbaLista>('assistidos');

  const assistidos = useAssistidos();
  const queroAssistir = useQueroAssistir();
  const toggleQueroAssistir = useToggleQueroAssistir();

  const colunas = ehTelaLarga ? 5 : ehDesktop ? 4 : largura > 480 ? 3 : 2;
  const gapGrade = ehDesktop ? 20 : 12;

  const textoResumo = useMemo(() => {
    if (abaAtiva === 'assistidos') {
      if (assistidos.total === 0) {
        return 'Nenhum título assistido ainda';
      }
      const rotuloQtd =
        assistidos.total === 1 ? '1 título' : `${assistidos.total} títulos`;
      if (assistidos.mediaNotas !== null) {
        return `${rotuloQtd} · média das suas notas ${formatarNotaDecimal(assistidos.mediaNotas)} · mais recentes primeiro`;
      }
      return `${rotuloQtd} · mais recentes primeiro`;
    }

    const rotuloWant =
      queroAssistir.total === 1 ? '1 título' : `${queroAssistir.total} títulos`;
    return `${rotuloWant} · os incluídos por último primeiro`;
  }, [abaAtiva, assistidos.mediaNotas, assistidos.total, queroAssistir.total]);

  function renderizarGradeAssistidos() {
    if (assistidos.isLoading) {
      return (
        <View style={estilos.estadoCentral}>
          <ActivityIndicator size="small" color={tema.cor.destaque} />
          <Text
            style={[
              estilos.mensagemSuave,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            Carregando assistidos...
          </Text>
        </View>
      );
    }

    if (assistidos.isError) {
      return (
        <View style={estilos.estadoCentral}>
          <Text
            style={[
              estilos.mensagemSuave,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            Não foi possível carregar seus títulos assistidos.
          </Text>
          <Botao
            titulo="Tentar novamente"
            variante="secundario"
            onPress={() => {
              void assistidos.refetch();
            }}
          />
        </View>
      );
    }

    if (assistidos.itens.length === 0) {
      return (
        <Text
          style={[
            estilos.textoVazio,
            { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
          ]}
        >
          Você ainda não marcou nenhum título como assistido.
        </Text>
      );
    }

    const linhas = agruparEmLinhas(assistidos.itens, colunas);

    return (
      <View style={[estilos.grade, { gap: gapGrade }]}>
        {linhas.map((linha, indiceLinha) => {
          const espacosVazios = colunas - linha.length;

          return (
            <View
              key={`assistidos-linha-${indiceLinha}`}
              style={[estilos.gradeLinha, { gap: gapGrade }]}
            >
              {linha.map((item) => {
                const subtitulo = formatarSubtituloAssistido(item);

                return (
                  <Pressable
                    key={`${item.mediaType}-${item.tmdbId}`}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.title}. ${subtitulo}. Nota ${item.rotuloNota}`}
                    onPress={() => router.push(rotaTitulo(item.mediaType, item.tmdbId))}
                    style={({ pressed }) => [
                      estilos.gradeItem,
                      pressed && estilos.pressionado,
                    ]}
                  >
                    <View style={estilos.posterWrapper}>
                      <Poster
                        caminho={item.posterPath}
                        largura={180}
                        altura={270}
                        preencher
                        textoAlternativo={`Capa de ${item.title}`}
                      />
                      <View
                        style={[
                          estilos.badgeNota,
                          {
                            backgroundColor: tema.cor.destaqueSuave,
                            borderRadius: tema.raio.botao,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            estilos.badgeNotaTexto,
                            {
                              color: tema.cor.sobreDestaqueSuave,
                              fontFamily: tema.fonte.textoNegrito,
                              fontVariant: ['tabular-nums'],
                            },
                          ]}
                        >
                          {item.rotuloNota}
                        </Text>
                      </View>
                    </View>
                    <Text
                      numberOfLines={2}
                      style={[
                        estilos.cardTitulo,
                        { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
                      ]}
                    >
                      {item.title}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        estilos.cardSubtitulo,
                        {
                          color: tema.cor.textoSuave,
                          fontFamily: tema.fonte.texto,
                          fontVariant: ['tabular-nums'],
                        },
                      ]}
                    >
                      {subtitulo}
                    </Text>
                  </Pressable>
                );
              })}
              {Array.from({ length: espacosVazios }, (_, idx) => (
                <View key={`vazio-a-${idx}`} style={estilos.gradeItem} />
              ))}
            </View>
          );
        })}
      </View>
    );
  }

  function renderizarGradeQueroAssistir() {
    if (queroAssistir.isLoading) {
      return (
        <View style={estilos.estadoCentral}>
          <ActivityIndicator size="small" color={tema.cor.destaque} />
          <Text
            style={[
              estilos.mensagemSuave,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            Carregando Quero assistir...
          </Text>
        </View>
      );
    }

    if (queroAssistir.isError) {
      return (
        <View style={estilos.estadoCentral}>
          <Text
            style={[
              estilos.mensagemSuave,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            Não foi possível carregar sua lista Quero assistir.
          </Text>
          <Botao
            titulo="Tentar novamente"
            variante="secundario"
            onPress={() => {
              void queroAssistir.refetch();
            }}
          />
        </View>
      );
    }

    if (queroAssistir.itens.length === 0) {
      return (
        <Text
          style={[
            estilos.textoVazio,
            { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
          ]}
        >
          Sua lista está vazia. Use Incluir na lista na página de um título.
        </Text>
      );
    }

    const linhas = agruparEmLinhas(queroAssistir.itens, colunas);

    return (
      <View style={[estilos.grade, { gap: gapGrade }]}>
        {linhas.map((linha, indiceLinha) => {
          const espacosVazios = colunas - linha.length;

          return (
            <View
              key={`quero-linha-${indiceLinha}`}
              style={[estilos.gradeLinha, { gap: gapGrade }]}
            >
              {linha.map((item) => {
                const subtitulo = formatarSubtituloQueroAssistir(item);

                return (
                  <View
                    key={`${item.mediaType}-${item.tmdbId}`}
                    style={estilos.gradeItem}
                  >
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${item.title}. ${subtitulo}. Abrir página`}
                      onPress={() => router.push(rotaTitulo(item.mediaType, item.tmdbId))}
                      style={({ pressed }) => [
                        estilos.cardClicavel,
                        pressed && estilos.pressionado,
                      ]}
                    >
                      <Poster
                        caminho={item.posterPath}
                        largura={180}
                        altura={270}
                        preencher
                        textoAlternativo={`Capa de ${item.title}`}
                      />
                      <Text
                        numberOfLines={2}
                        style={[
                          estilos.cardTitulo,
                          {
                            color: tema.cor.texto,
                            fontFamily: tema.fonte.textoNegrito,
                          },
                        ]}
                      >
                        {item.title}
                      </Text>
                      <Text
                        numberOfLines={2}
                        style={[
                          estilos.cardSubtitulo,
                          {
                            color: tema.cor.textoSuave,
                            fontFamily: tema.fonte.texto,
                            fontVariant: ['tabular-nums'],
                          },
                        ]}
                      >
                        {subtitulo}
                      </Text>
                    </Pressable>

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Tirar ${item.title} da lista`}
                      onPress={() => {
                        void toggleQueroAssistir.mutateAsync({
                          mediaType: item.mediaType,
                          tmdbId: item.tmdbId,
                          naListaAtual: true,
                        });
                      }}
                      disabled={toggleQueroAssistir.isPending}
                      style={({ pressed }) => [
                        estilos.botaoRemover,
                        {
                          backgroundColor: tema.cor.superficie,
                          borderColor: tema.cor.borda,
                          borderRadius: tema.raio.botao,
                        },
                        pressed && estilos.pressionado,
                      ]}
                    >
                      <Text
                        style={[
                          estilos.botaoRemoverTexto,
                          { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                        ]}
                      >
                        Tirar da lista
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
              {Array.from({ length: espacosVazios }, (_, idx) => (
                <View key={`vazio-q-${idx}`} style={estilos.gradeItem} />
              ))}
            </View>
          );
        })}
      </View>
    );
  }

  return (
    <SafeAreaView
      edges={['top']}
      style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={estilos.conteudoScroll}
      >
        <View
          style={[
            estilos.container,
            {
              paddingHorizontal: ehDesktop ? 48 : 16,
              paddingTop: ehDesktop ? 36 : 20,
              gap: ehDesktop ? 24 : 16,
            },
          ]}
        >
          <Text
            style={[
              estilos.titulo,
              {
                fontSize: ehDesktop ? 40 : 30,
                color: tema.cor.texto,
                fontFamily: tema.fonte.titulo,
                fontWeight: tema.fonte.tituloPeso,
                textTransform: tema.fonte.tituloTransform,
                letterSpacing: tema.fonte.tituloEspacamento,
              },
            ]}
          >
            Minhas listas
          </Text>

          <View style={estilos.barraControles}>
            <View
              accessibilityRole="tablist"
              accessibilityLabel="Listas"
              style={[
                estilos.tablist,
                {
                  backgroundColor: tema.cor.superficie,
                  borderColor: tema.cor.borda,
                  borderRadius: tema.raio.botao,
                },
              ]}
            >
              {(
                [
                  {
                    id: 'assistidos' as const,
                    rotulo: `Assistidos (${assistidos.total})`,
                  },
                  {
                    id: 'quero_assistir' as const,
                    rotulo: `Quero assistir (${queroAssistir.total})`,
                  },
                ] as const
              ).map((aba) => {
                const selecionada = abaAtiva === aba.id;

                return (
                  <Pressable
                    key={aba.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: selecionada }}
                    onPress={() => setAbaAtiva(aba.id)}
                    style={({ pressed }) => [
                      estilos.tabItem,
                      {
                        borderRadius: tema.raio.botao,
                        backgroundColor: selecionada
                          ? tema.cor.destaque
                          : 'transparent',
                      },
                      pressed && estilos.pressionado,
                    ]}
                  >
                    <Text
                      style={[
                        estilos.tabTexto,
                        {
                          color: selecionada
                            ? tema.cor.sobreDestaque
                            : tema.cor.texto,
                          fontFamily: tema.fonte.textoSemi,
                          fontVariant: ['tabular-nums'],
                        },
                      ]}
                    >
                      {aba.rotulo}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text
              style={[
                estilos.resumo,
                {
                  color: tema.cor.textoSuave,
                  fontFamily: tema.fonte.texto,
                  fontVariant: ['tabular-nums'],
                },
              ]}
            >
              {textoResumo}
            </Text>
          </View>

          {abaAtiva === 'assistidos'
            ? renderizarGradeAssistidos()
            : renderizarGradeQueroAssistir()}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: {
    flex: 1,
  },
  conteudoScroll: {
    paddingBottom: 56,
  },
  container: {
    width: '100%',
    maxWidth: 1160,
    alignSelf: 'center',
  },
  titulo: {
    fontSize: 30,
  },
  barraControles: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14,
  },
  tablist: {
    flexDirection: 'row',
    padding: 4,
    borderWidth: 1,
    width: 460,
    maxWidth: '100%',
    gap: 6,
  },
  tabItem: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  tabTexto: {
    fontSize: 15,
  },
  resumo: {
    fontSize: 15,
  },
  grade: {
    width: '100%',
  },
  gradeLinha: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  gradeItem: {
    flex: 1,
    minWidth: 0,
    gap: 8,
  },
  cardClicavel: {
    minHeight: 44,
    gap: 8,
  },
  posterWrapper: {
    position: 'relative',
  },
  badgeNota: {
    position: 'absolute',
    top: 8,
    right: 8,
    minWidth: 36,
    height: 36,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeNotaTexto: {
    fontSize: 14,
  },
  cardTitulo: {
    fontSize: 15,
    lineHeight: 20,
  },
  cardSubtitulo: {
    fontSize: 13,
    lineHeight: 18,
  },
  botaoRemover: {
    minHeight: 44,
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoRemoverTexto: {
    fontSize: 14,
  },
  pressionado: {
    opacity: 0.85,
  },
  estadoCentral: {
    paddingVertical: 28,
    alignItems: 'center',
    gap: 12,
  },
  mensagemSuave: {
    fontSize: 15,
    textAlign: 'center',
  },
  textoVazio: {
    fontSize: 16,
    lineHeight: 24,
  },
});
