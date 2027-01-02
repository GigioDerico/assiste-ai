import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ControlesAssistindo } from '../../src/componentes/Assistindo';
import { Botao } from '../../src/componentes/Botao';
import { CarimboVisto } from '../../src/componentes/CarimboVisto';
import { CardPoster } from '../../src/componentes/CardPoster';
import { ColecaoReprises } from '../../src/componentes/ColecaoReprises';
import { FolhaEpisodio } from '../../src/componentes/FolhaEpisodio';
import { IconeLixeira, IconeOlho } from '../../src/componentes/Icones';
import { ModalClassificarRapido } from '../../src/componentes/ModalClassificarRapido';
import { PicoteVertical } from '../../src/componentes/Picote';
import { Poster } from '../../src/componentes/Poster';
import { useAcoesCardTitulo } from '../../src/dados/consultas/acoesCard';
import { useAssistindoAgora } from '../../src/dados/consultas/assistindo';
import { useToggleQueroAssistir } from '../../src/dados/consultas/avaliacoes';
import { useAssistidos, useQueroAssistir } from '../../src/dados/consultas/listas';
import { formatarDataCurtaPtBr } from '../../src/dominio/avaliacoes';
import type { ItemListaAssistido, ItemQueroAssistir } from '../../src/dominio/listas';
import { formatarNotaDecimal } from '../../src/dominio/notas';
import {
  ParteDaApresentacao,
  RolagemDaApresentacao,
} from '../../src/componentes/ParteDaApresentacao';
import { useTema } from '../../src/temas/ThemeProvider';
import { useResponsivo } from '../../src/temas/useResponsivo';

type AbaLista = 'assistidos' | 'assistindo' | 'quero_assistir';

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

function formatarNotaBadgeLista(rotuloNota: string): string {
  if (rotuloNota === 'Sem nota') {
    return '–';
  }
  return rotuloNota.replace(' · nota ', ' · ');
}

function formatarSubtituloQueroAssistir(item: ItemQueroAssistir): string {
  const partes: string[] = [item.mediaType === 'tv' ? 'Série' : 'Filme'];
  if (item.year) {
    partes.push(String(item.year));
  }
  if (item.mediaType === 'tv' && item.seasonCount && item.seasonCount > 0) {
    partes.push(
      item.seasonCount === 1 ? '1 temporada' : `${item.seasonCount} temporadas`,
    );
  }
  return partes.join(' · ');
}

/** Tela 6 · Minhas listas: Assistidos e Quero assistir em estilo ingresso no desktop e mobile. */
export default function ListasScreen() {
  const { tema } = useTema();
  const { largura, ehDesktop, ehTelaLarga } = useResponsivo();
  const router = useRouter();
  const params = useLocalSearchParams<{ reprises?: string | string[] }>();
  const abrirReprises =
    (Array.isArray(params.reprises) ? params.reprises[0] : params.reprises) === '1';
  const [abaAtiva, setAbaAtiva] = useState<AbaLista>('assistidos');

  const assistidos = useAssistidos();
  const queroAssistir = useQueroAssistir();
  const assistindo = useAssistindoAgora();
  const toggleQueroAssistir = useToggleQueroAssistir();
  const acoesCard = useAcoesCardTitulo();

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

    if (abaAtiva === 'assistindo') {
      return assistindo.total === 1 ? '1 título' : `${assistindo.total} títulos`;
    }

    const rotuloWant =
      queroAssistir.total === 1 ? '1 título' : `${queroAssistir.total} títulos`;
    return `${rotuloWant} · os incluídos por último primeiro`;
  }, [
    abaAtiva,
    assistidos.mediaNotas,
    assistidos.total,
    assistindo.total,
    queroAssistir.total,
  ]);

  function renderizarAssistidos() {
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

    if (!ehDesktop) {
      return (
        <View style={estilos.listaIngressosMobile}>
          {assistidos.itens.map((item) => {
            const subtitulo = formatarSubtituloAssistido(item);
            const notaCompacta = formatarNotaBadgeLista(item.rotuloNota);
            const temNota = notaCompacta !== '–';

            return (
              <Pressable
                key={`${item.mediaType}-${item.tmdbId}`}
                accessibilityRole="button"
                // O rótulo da linha substitui o dos filhos: o carimbo é dito aqui.
                accessibilityLabel={`${item.title}. ${subtitulo}. Nota ${item.rotuloNota}. Visto`}
                onPress={() => router.push(rotaTitulo(item.mediaType, item.tmdbId))}
                style={({ pressed }) => [
                  estilos.ingressoMobile,
                  {
                    backgroundColor: tema.cor.cartao,
                    borderColor: tema.cor.borda,
                    borderRadius: tema.raio.cartao,
                    shadowColor: tema.extras.sombraCor,
                  },
                  pressed && estilos.pressionado,
                ]}
              >
                <View style={estilos.ingressoPosterMobile}>
                  {/* Do tamanho do pôster: a coluna cresce com o texto ao lado. */}
                  <View>
                    <Poster
                      caminho={item.posterPath}
                      largura={44}
                      altura={66}
                      raio={8}
                      textoAlternativo={`Capa de ${item.title}`}
                    />
                    <View style={estilos.carimboMobile} pointerEvents="none">
                      <CarimboVisto tamanho={32} />
                    </View>
                  </View>
                </View>

                <PicoteVertical tamanhoCorte={14} />

                <View style={estilos.ingressoCorpoMobile}>
                  <Text
                    numberOfLines={2}
                    style={[
                      estilos.cardTitulo,
                      { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
                    ]}
                  >
                    {item.title}
                  </Text>
                  <View style={estilos.linhaSubtituloOlho}>
                    <IconeOlho cor={tema.cor.destaqueTexto} tamanho={14} />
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
                  </View>
                </View>

                <View
                  style={[
                    estilos.circuloNotaMobile,
                    {
                      backgroundColor: temNota ? tema.cor.destaque : tema.cor.superficie,
                      borderColor: tema.cor.borda,
                      borderWidth: temNota ? 0 : 1,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      estilos.circuloNotaTexto,
                      {
                        color: temNota ? tema.cor.sobreDestaque : tema.cor.textoSuave,
                        fontFamily: tema.fonte.titulo,
                        fontSize: notaCompacta.length > 3 ? 13 : 19,
                        fontVariant: ['tabular-nums'],
                      },
                    ]}
                  >
                    {notaCompacta}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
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
                const notaCompacta = formatarNotaBadgeLista(item.rotuloNota);

                return (
                  <View
                    key={`${item.mediaType}-${item.tmdbId}`}
                    style={estilos.gradeItem}
                  >
                    <CardPoster
                      titulo={item.title}
                      subtitulo={subtitulo}
                      posterPath={item.posterPath}
                      badgeNota={notaCompacta}
                      acoesCard={acoesCard.construirAcoesCard({
                        mediaType: item.mediaType,
                        tmdbId: item.tmdbId,
                        title: item.title,
                        year: item.year,
                        posterPath: item.posterPath,
                      })}
                      accessibilityLabel={`${item.title}. ${subtitulo}. Nota ${item.rotuloNota}`}
                      onPress={() => router.push(rotaTitulo(item.mediaType, item.tmdbId))}
                    />
                  </View>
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

  function renderizarEmExibicao() {
    if (assistindo.isLoading) {
      return (
        <View style={estilos.estadoCentral}>
          <ActivityIndicator size="small" color={tema.cor.destaque} />
        </View>
      );
    }

    const textoSuave = [
      estilos.mensagemSuave,
      { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
    ];

    if (assistindo.isError) {
      return (
        <View style={estilos.estadoCentral}>
          <Text style={textoSuave}>
            Não foi possível carregar o que está em exibição.
          </Text>
          <Botao
            titulo="Tentar novamente"
            variante="secundario"
            onPress={() => {
              void assistindo.refetch();
            }}
          />
        </View>
      );
    }

    if (assistindo.total === 0) {
      return (
        <View style={estilos.estadoCentral}>
          <Text style={textoSuave}>
            Nada em exibição. Marque o que está assistindo pelo ícone do projetor.
          </Text>
        </View>
      );
    }

    return (
      <View style={estilos.listaIngressosMobile}>
        {assistindo.itens.map((item) => (
          <View
            key={`${item.mediaType}-${item.tmdbId}`}
            style={[
              estilos.linhaExibicao,
              {
                backgroundColor: tema.cor.cartao,
                borderColor: tema.cor.borda,
                borderRadius: tema.raio.cartao,
              },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Abrir ${item.title}`}
              onPress={() => router.push(rotaTitulo(item.mediaType, item.tmdbId))}
            >
              <Poster
                caminho={item.posterPath}
                largura={64}
                altura={96}
                textoAlternativo={`Capa de ${item.title}`}
              />
            </Pressable>
            <View style={estilos.infoExibicao}>
              <Text
                numberOfLines={2}
                style={{ color: tema.cor.texto, fontFamily: tema.fonte.titulo }}
              >
                {item.title}
              </Text>
              <ControlesAssistindo item={item} />
            </View>
          </View>
        ))}
      </View>
    );
  }

  function renderizarQueroAssistir() {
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
          Sua lista está vazia. Use Quero assistir na página de um título.
        </Text>
      );
    }

    if (!ehDesktop) {
      return (
        <View style={estilos.listaIngressosMobile}>
          {queroAssistir.itens.map((item) => {
            const subtitulo = formatarSubtituloQueroAssistir(item);

            return (
              <View
                key={`${item.mediaType}-${item.tmdbId}`}
                style={[
                  estilos.ingressoMobile,
                  {
                    backgroundColor: tema.cor.cartao,
                    borderColor: tema.cor.borda,
                    borderRadius: tema.raio.cartao,
                    shadowColor: tema.extras.sombraCor,
                  },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${item.title}. ${subtitulo}. Abrir página`}
                  onPress={() => router.push(rotaTitulo(item.mediaType, item.tmdbId))}
                  style={({ pressed }) => [
                    {
                      flex: 1,
                      minWidth: 0,
                      flexDirection: 'row',
                      alignItems: 'stretch',
                    },
                    pressed && estilos.pressionado,
                  ]}
                >
                  <View style={estilos.ingressoPosterMobile}>
                    <Poster
                      caminho={item.posterPath}
                      largura={44}
                      altura={66}
                      raio={8}
                      textoAlternativo={`Capa de ${item.title}`}
                    />
                  </View>

                  <PicoteVertical tamanhoCorte={14} />

                  <View style={estilos.ingressoCorpoMobile}>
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
                  </View>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Tirar ${item.title} da lista`}
                  onPress={(evento) => {
                    evento?.stopPropagation?.();
                    void toggleQueroAssistir.mutateAsync({
                      mediaType: item.mediaType,
                      tmdbId: item.tmdbId,
                      naListaAtual: true,
                    });
                  }}
                  disabled={toggleQueroAssistir.isPending}
                  style={({ pressed }) => [
                    estilos.botaoLixeira,
                    {
                      backgroundColor: tema.cor.superficie,
                      borderColor: tema.cor.borda,
                    },
                    pressed && estilos.pressionado,
                  ]}
                >
                  <IconeLixeira cor={tema.cor.destaqueTexto} tamanho={18} />
                </Pressable>
              </View>
            );
          })}
        </View>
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
                    <CardPoster
                      titulo={item.title}
                      subtitulo={subtitulo}
                      posterPath={item.posterPath}
                      acoesCard={acoesCard.construirAcoesCard({
                        mediaType: item.mediaType,
                        tmdbId: item.tmdbId,
                        title: item.title,
                        year: item.year,
                        posterPath: item.posterPath,
                      })}
                      accessibilityLabel={`${item.title}. ${subtitulo}. Abrir página`}
                      onPress={() => router.push(rotaTitulo(item.mediaType, item.tmdbId))}
                    />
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
      <RolagemDaApresentacao
        showsVerticalScrollIndicator={false}
        contentContainerStyle={estilos.conteudoScroll}
      >
        <View
          style={[
            estilos.container,
            {
              paddingHorizontal: ehDesktop ? 48 : 20,
              paddingTop: ehDesktop ? 36 : 24,
              gap: ehDesktop ? 24 : 16,
            },
          ]}
        >
          <View style={estilos.cabecalhoPagina}>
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
              Programação
            </Text>
            <Text
              style={[
                estilos.subtituloPagina,
                { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
              ]}
            >
              Suas listas: o que você quer ver e o que já viu.
            </Text>
          </View>

          <ParteDaApresentacao parte="listas">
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
                      rotulo: `Sessões vistas (${assistidos.total})`,
                    },
                    {
                      id: 'assistindo' as const,
                      rotulo: `Em exibição (${assistindo.total})`,
                    },
                    {
                      id: 'quero_assistir' as const,
                      rotulo: `Próximas atrações (${queroAssistir.total})`,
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
                        !ehDesktop && estilos.tabItemCompacto,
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
                            color: selecionada ? tema.cor.sobreDestaque : tema.cor.texto,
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
          </ParteDaApresentacao>

          {abaAtiva === 'assistidos' ? (
            <>
              <ColecaoReprises recolhivel abertoInicial={abrirReprises} />
              {renderizarAssistidos()}
            </>
          ) : null}
          {abaAtiva === 'assistindo' ? renderizarEmExibicao() : null}
          {abaAtiva === 'quero_assistir' ? renderizarQueroAssistir() : null}
        </View>
      </RolagemDaApresentacao>

      <FolhaEpisodio {...acoesCard.folhaEpisodio} />
      <ModalClassificarRapido
        item={acoesCard.itemClassificar}
        seloDado={
          acoesCard.itemClassificar
            ? acoesCard.meusSelos.temSelo(
                acoesCard.itemClassificar.mediaType,
                acoesCard.itemClassificar.tmdbId,
              )
            : false
        }
        aoFechar={acoesCard.fecharClassificar}
      />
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
  cabecalhoPagina: {
    gap: 4,
  },
  subtituloPagina: {
    fontSize: 15,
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
    width: 560,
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
  tabItemCompacto: {
    paddingHorizontal: 4,
  },
  tabTexto: {
    textAlign: 'center',
    fontSize: 14,
  },
  linhaExibicao: {
    flexDirection: 'row',
    gap: 12,
    padding: 10,
    borderWidth: 1,
  },
  infoExibicao: {
    flex: 1,
    gap: 6,
  },
  resumo: {
    fontSize: 15,
  },
  listaIngressosMobile: {
    gap: 12,
  },
  itemQueroMobile: {
    gap: 6,
  },
  ingressoMobile: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 0,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 2,
  },
  ingressoPosterMobile: {
    paddingRight: 2,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  carimboMobile: {
    position: 'absolute',
    right: 0,
    bottom: 0,
  },
  ingressoCorpoMobile: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 6,
    paddingVertical: 10,
    justifyContent: 'center',
    gap: 3,
  },
  linhaSubtituloOlho: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  circuloNotaMobile: {
    minWidth: 48,
    height: 48,
    paddingHorizontal: 8,
    borderRadius: 24,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circuloNotaTexto: {
    fontWeight: '700',
  },
  grade: {
    width: '100%',
  },
  gradeLinha: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  gradeItem: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    gap: 8,
  },
  cardTitulo: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
  cardSubtitulo: {
    fontSize: 13,
    lineHeight: 18,
  },
  botaoLixeira: {
    width: 44,
    height: 44,
    minWidth: 44,
    minHeight: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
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
