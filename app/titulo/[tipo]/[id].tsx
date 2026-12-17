import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { BlocoTraduzivel } from '../../../src/componentes/BlocoTraduzivel';
import { Botao } from '../../../src/componentes/Botao';
import { Cartao } from '../../../src/componentes/Cartao';
import { FaixaDeNotas } from '../../../src/componentes/FaixaDeNotas';
import { Poster } from '../../../src/componentes/Poster';
import {
  converterTipoRotaParaMedia,
  useNotasExternas,
  useRegistrarVistoPorUltimo,
  useTituloDetalhes,
  useTraduzirTexto,
  type DetalhesTitulo,
} from '../../../src/dados/consultas/titulo';
import {
  formatarAnosSerie,
  formatarDuracao,
  formatarInteiroNota,
} from '../../../src/dominio/notas';
import { useTema } from '../../../src/temas/ThemeProvider';

const BASE_URL_BACKDROP_TMDB = 'https://image.tmdb.org/t/p/w780';
const MAX_RESENHAS_EXIBIDAS = 3;

function normalizarParametro(valor: string | string[] | undefined): string | undefined {
  return Array.isArray(valor) ? valor[0] : valor;
}

function parseTmdbId(valor: string | undefined): number | null {
  if (!valor || !/^\d+$/.test(valor.trim())) {
    return null;
  }
  const parsed = Number.parseInt(valor.trim(), 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function formatarMetadadosTitulo(titulo: DetalhesTitulo): string {
  if (titulo.mediaType === 'movie') {
    const duracao = formatarDuracao(titulo.runtimeMinutes);
    return ['Filme', titulo.year ? String(titulo.year) : '', duracao]
      .filter(Boolean)
      .join(' · ');
  }

  const anosSerie = formatarAnosSerie(titulo.year, titulo.endYear, titulo.seasonCount);
  return ['Série', anosSerie].filter(Boolean).join(' · ');
}

function formatarSubtituloTemporada(year: number | null, episodeCount: number): string {
  const episodios =
    episodeCount > 0
      ? episodeCount === 1
        ? '1 episódio'
        : `${episodeCount} episódios`
      : '';
  return [year ? String(year) : '', episodios].filter(Boolean).join(' · ');
}

function IconeVoltar({ cor }: { cor: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M15 5l-7 7 7 7"
        stroke={cor}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function IconeCheck({ cor }: { cor: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 12.5l4.5 4.5L19 7.5"
        stroke={cor}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function IconeMais({ cor }: { cor: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path d="M12 5v14M5 12h14" stroke={cor} strokeWidth={2.4} strokeLinecap="round" />
    </Svg>
  );
}

function BotaoVoltar({ onPress }: { onPress: () => void }) {
  const { tema } = useTema();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Voltar"
      onPress={onPress}
      style={({ pressed }) => [
        estilos.botaoVoltar,
        {
          backgroundColor: tema.cor.superficie,
          borderColor: tema.cor.borda,
          borderRadius: tema.raio.botao,
        },
        pressed && estilos.pressionado,
      ]}
    >
      <IconeVoltar cor={tema.cor.texto} />
    </Pressable>
  );
}

/** Tela 3 · Página do título: capa, 5 notas, sinopse, elenco, temporadas e resenhas traduzíveis. */
export default function TituloScreen() {
  const { tema } = useTema();
  const router = useRouter();
  const params = useLocalSearchParams<{ tipo?: string; id?: string }>();

  const tipoParam = normalizarParametro(params.tipo);
  const idParam = normalizarParametro(params.id);
  const mediaType = converterTipoRotaParaMedia(tipoParam);
  const tmdbId = parseTmdbId(idParam);
  const parametrosValidos = Boolean(mediaType && tmdbId);

  const tituloQuery = useTituloDetalhes(tipoParam, mediaType ? tmdbId : null);
  const titulo = tituloQuery.data;
  const notasQuery = useNotasExternas(titulo?.imdbId);
  const traduzir = useTraduzirTexto();

  useRegistrarVistoPorUltimo(
    titulo?.mediaType ?? mediaType,
    titulo?.tmdbId ?? tmdbId,
    Boolean(titulo),
  );

  function voltar() {
    if (typeof router.canGoBack === 'function' && router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/');
  }

  const estiloTituloSecao = useMemo(
    () => ({
      color: tema.cor.texto,
      fontFamily: tema.fonte.titulo,
      fontWeight: tema.fonte.tituloPeso,
      textTransform: tema.fonte.tituloTransform,
      letterSpacing: tema.fonte.tituloEspacamento,
    }),
    [tema],
  );

  if (parametrosValidos && (tituloQuery.isLoading || tituloQuery.isPending)) {
    return (
      <SafeAreaView
        edges={['top', 'bottom']}
        style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
      >
        <View style={estilos.containerEstado}>
          <BotaoVoltar onPress={voltar} />
          <View style={estilos.estadoCentral}>
            <ActivityIndicator size="large" color={tema.cor.destaque} />
            <Text
              style={[
                estilos.mensagemSuave,
                { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
              ]}
            >
              Carregando título...
            </Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (!parametrosValidos || tituloQuery.isError || !titulo) {
    return (
      <SafeAreaView
        edges={['top', 'bottom']}
        style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
      >
        <View style={estilos.containerEstado}>
          <BotaoVoltar onPress={voltar} />
          <View style={estilos.estadoCentral}>
            <Text
              style={[
                estilos.mensagemErro,
                { color: tema.cor.texto, fontFamily: tema.fonte.texto },
              ]}
            >
              Não foi possível carregar este título
            </Text>
            {parametrosValidos ? (
              <Botao
                titulo="Tentar novamente"
                onPress={() => {
                  void tituloQuery.refetch();
                }}
              />
            ) : null}
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const metadados = formatarMetadadosTitulo(titulo);
  const notasExternas = notasQuery.data ?? null;
  const resenhas = titulo.reviews.slice(0, MAX_RESENHAS_EXIBIDAS);

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={estilos.conteudoScroll}
      >
        <View style={estilos.container}>
          {titulo.backdropPath ? (
            <View
              style={[
                estilos.cabecalhoBackdrop,
                {
                  borderRadius: tema.raio.cartao,
                  backgroundColor: tema.cor.rebaixada,
                },
              ]}
            >
              <Image
                source={{ uri: `${BASE_URL_BACKDROP_TMDB}${titulo.backdropPath}` }}
                contentFit="cover"
                accessibilityIgnoresInvertColors
                style={estilos.imagemBackdrop}
              />
              <BotaoVoltar onPress={voltar} />
            </View>
          ) : (
            <BotaoVoltar onPress={voltar} />
          )}

          <View style={estilos.hero}>
            <Poster
              caminho={titulo.posterPath}
              largura={112}
              altura={168}
              textoAlternativo={`Capa de ${titulo.title}`}
            />
            <View style={estilos.heroInfo}>
              <Text style={[estilos.tituloPrincipal, estiloTituloSecao]}>
                {titulo.title}
              </Text>
              {metadados ? (
                <Text
                  style={[
                    estilos.metadado,
                    { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                  ]}
                >
                  {metadados}
                </Text>
              ) : null}
              {titulo.directorOrCreator ? (
                <Text
                  style={[
                    estilos.metadado,
                    { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                  ]}
                >
                  {titulo.mediaType === 'movie'
                    ? `Direção de ${titulo.directorOrCreator}`
                    : `Criação de ${titulo.directorOrCreator}`}
                </Text>
              ) : null}
              {titulo.genres.length > 0 ? (
                <View style={estilos.generos}>
                  {titulo.genres.map((genero) => (
                    <View
                      key={genero}
                      style={[
                        estilos.pilulaGenero,
                        {
                          backgroundColor: tema.cor.destaqueSuave,
                          borderRadius: tema.raio.botao,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          estilos.textoGenero,
                          {
                            color: tema.cor.sobreDestaqueSuave,
                            fontFamily: tema.fonte.texto,
                          },
                        ]}
                      >
                        {genero}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          </View>

          <FaixaDeNotas
            imdbRating={notasExternas?.imdbRating ?? null}
            imdbVotes={notasExternas?.imdbVotes ?? null}
            rottenTomatoes={notasExternas?.rottenTomatoes ?? null}
            metacritic={notasExternas?.metacritic ?? null}
            tmdbVoteAverage={titulo.tmdbVoteAverage}
            minhaNota={null}
          />

          <View style={estilos.blocoAcoes}>
            <View style={estilos.linhaBotoes}>
              <View style={estilos.colunaBotao}>
                <Botao
                  titulo="Assistido"
                  variante="primario"
                  icone={<IconeCheck cor={tema.cor.sobreDestaque} />}
                  onPress={() => {}}
                />
              </View>
              <View style={estilos.colunaBotao}>
                <Botao
                  titulo="Incluir na lista"
                  variante="secundario"
                  icone={<IconeMais cor={tema.cor.destaqueTexto} />}
                  onPress={() => {}}
                />
              </View>
            </View>
            <Text
              style={[
                estilos.ajudaAcoes,
                { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
              ]}
            >
              Assistido abre a tela de nota. Incluir na lista guarda o título em Quero
              assistir.
            </Text>
          </View>

          <View style={estilos.secao}>
            <Text style={[estilos.subtituloSecao, estiloTituloSecao]}>Sinopse</Text>
            {titulo.overview ? (
              <BlocoTraduzivel
                textoOriginal={titulo.overview}
                precisaTraduzir={titulo.overviewNeedsTranslation}
                aoTraduzir={(texto) => traduzir.mutateAsync(texto)}
                estiloTexto={{ color: tema.cor.textoSuave }}
              />
            ) : (
              <Text
                style={[
                  estilos.textoVazio,
                  { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                ]}
              >
                Sinopse indisponível para este título.
              </Text>
            )}
          </View>

          {titulo.cast.length > 0 ? (
            <View style={estilos.secao}>
              <Text style={[estilos.subtituloSecao, estiloTituloSecao]}>Elenco</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={estilos.elencoLista}
              >
                {titulo.cast.map((ator) => (
                  <Pressable
                    key={ator.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Ver filmografia de ${ator.name}`}
                    onPress={() => router.push(`/pessoa/${ator.id}`)}
                    style={({ pressed }) => [
                      estilos.elencoItem,
                      pressed && estilos.pressionado,
                    ]}
                  >
                    <Poster
                      caminho={ator.profilePath}
                      largura={60}
                      altura={60}
                      circular
                      textoAlternativo={`Foto de ${ator.name}`}
                    />
                    <Text
                      numberOfLines={2}
                      style={[
                        estilos.elencoNome,
                        { color: tema.cor.texto, fontFamily: tema.fonte.texto },
                      ]}
                    >
                      {ator.name}
                    </Text>
                    {ator.character ? (
                      <Text
                        numberOfLines={2}
                        style={[
                          estilos.elencoPersonagem,
                          { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                        ]}
                      >
                        {ator.character}
                      </Text>
                    ) : null}
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          ) : null}

          {titulo.mediaType === 'tv' && titulo.seasons.length > 0 ? (
            <View style={estilos.secao}>
              <Text style={[estilos.subtituloSecao, estiloTituloSecao]}>Temporadas</Text>
              <View style={estilos.listaVertical}>
                {titulo.seasons.map((temporada) => {
                  const subtituloTemporada = formatarSubtituloTemporada(
                    temporada.year,
                    temporada.episodeCount,
                  );

                  return (
                    <Pressable
                      key={temporada.seasonNumber}
                      accessibilityRole="button"
                      accessibilityLabel={`Dar nota para Temporada ${temporada.seasonNumber}`}
                      onPress={() => {}}
                      style={({ pressed }) => [
                        estilos.temporadaPressionavel,
                        pressed && estilos.pressionado,
                      ]}
                    >
                      <Cartao style={estilos.temporadaCartao}>
                        <View style={estilos.temporadaTexto}>
                          <Text
                            style={[
                              estilos.temporadaTitulo,
                              { color: tema.cor.texto, fontFamily: tema.fonte.texto },
                            ]}
                          >
                            {`Temporada ${temporada.seasonNumber}`}
                          </Text>
                          {subtituloTemporada ? (
                            <Text
                              style={[
                                estilos.temporadaSubtitulo,
                                {
                                  color: tema.cor.textoSuave,
                                  fontFamily: tema.fonte.texto,
                                },
                              ]}
                            >
                              {subtituloTemporada}
                            </Text>
                          ) : null}
                        </View>
                        <Text
                          style={[
                            estilos.temporadaAcao,
                            {
                              color: tema.cor.destaqueTexto,
                              fontFamily: tema.fonte.texto,
                            },
                          ]}
                        >
                          Dar nota
                        </Text>
                      </Cartao>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          <View style={estilos.secao}>
            <Text style={[estilos.subtituloSecao, estiloTituloSecao]}>Resenhas</Text>
            {resenhas.length === 0 ? (
              <Text
                style={[
                  estilos.textoVazio,
                  { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                ]}
              >
                Ainda não há resenhas para este título.
              </Text>
            ) : (
              <View style={estilos.listaVertical}>
                {resenhas.map((resenha) => {
                  const cabecalhoResenha =
                    resenha.rating !== null
                      ? `${resenha.author} · nota ${formatarInteiroNota(resenha.rating)}`
                      : resenha.author;

                  return (
                    <Cartao key={resenha.id} style={estilos.resenhaCartao}>
                      <Text
                        style={[
                          estilos.resenhaAutor,
                          { color: tema.cor.texto, fontFamily: tema.fonte.texto },
                        ]}
                      >
                        {cabecalhoResenha}
                      </Text>
                      <BlocoTraduzivel
                        textoOriginal={resenha.content}
                        precisaTraduzir={resenha.needsTranslation}
                        aoTraduzir={(texto) => traduzir.mutateAsync(texto)}
                      />
                    </Cartao>
                  );
                })}
              </View>
            )}
          </View>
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
    paddingBottom: 32,
  },
  container: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    gap: 18,
  },
  containerEstado: {
    flex: 1,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    gap: 18,
  },
  estadoCentral: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  cabecalhoBackdrop: {
    height: 120,
    overflow: 'hidden',
    padding: 12,
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
  },
  imagemBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.28,
  },
  botaoVoltar: {
    width: 44,
    height: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressionado: {
    opacity: 0.85,
  },
  hero: {
    flexDirection: 'row',
    gap: 16,
  },
  heroInfo: {
    flex: 1,
    gap: 8,
  },
  tituloPrincipal: {
    fontSize: 28,
    lineHeight: 32,
  },
  metadado: {
    fontSize: 14,
    lineHeight: 20,
  },
  generos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  pilulaGenero: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  textoGenero: {
    fontSize: 13,
    fontWeight: '600',
  },
  blocoAcoes: {
    gap: 8,
  },
  linhaBotoes: {
    flexDirection: 'row',
    gap: 10,
  },
  colunaBotao: {
    flex: 1,
  },
  ajudaAcoes: {
    fontSize: 13,
    lineHeight: 18,
  },
  secao: {
    gap: 10,
  },
  subtituloSecao: {
    fontSize: 18,
  },
  textoVazio: {
    fontSize: 15,
    lineHeight: 22,
  },
  elencoLista: {
    gap: 10,
  },
  elencoItem: {
    width: 74,
    minHeight: 44,
    alignItems: 'center',
    gap: 6,
  },
  elencoNome: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 15,
    textAlign: 'center',
  },
  elencoPersonagem: {
    fontSize: 11,
    lineHeight: 14,
    textAlign: 'center',
  },
  listaVertical: {
    gap: 10,
  },
  temporadaPressionavel: {
    minHeight: 44,
  },
  temporadaCartao: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  temporadaTexto: {
    flex: 1,
    gap: 2,
  },
  temporadaTitulo: {
    fontSize: 15,
    fontWeight: '600',
  },
  temporadaSubtitulo: {
    fontSize: 13,
  },
  temporadaAcao: {
    fontSize: 13,
    fontWeight: '600',
  },
  resenhaCartao: {
    padding: 14,
    gap: 10,
  },
  resenhaAutor: {
    fontSize: 14,
    fontWeight: '600',
  },
  mensagemSuave: {
    fontSize: 15,
    textAlign: 'center',
  },
  mensagemErro: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});
