import React, { useMemo, useState } from 'react';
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
import { ShellWeb } from '../../../src/componentes/ShellWeb';
import {
  useDesmarcarAssistido,
  useEstadoTitulo,
  useMarcarAssistido,
  useToggleQueroAssistir,
} from '../../../src/dados/consultas/avaliacoes';
import { usePerfil } from '../../../src/dados/consultas/perfil';
import {
  converterTipoRotaParaMedia,
  useNotasExternas,
  useRegistrarVistoPorUltimo,
  useTituloDetalhes,
  useTraduzirTexto,
  type DetalhesTitulo,
} from '../../../src/dados/consultas/titulo';
import { formatarDataCurtaPtBr } from '../../../src/dominio/avaliacoes';
import {
  formatarAnosSerie,
  formatarDuracao,
  formatarInteiroNota,
} from '../../../src/dominio/notas';
import { useTema } from '../../../src/temas/ThemeProvider';
import { useResponsivo } from '../../../src/temas/useResponsivo';

const BASE_URL_BACKDROP_TMDB = 'https://image.tmdb.org/t/p/w780';
const MAX_RESENHAS_EXIBIDAS = 3;

interface LinhaDetalhe {
  rotulo: string;
  valor: string;
}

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

function montarLinhasDetalhes(titulo: DetalhesTitulo): LinhaDetalhe[] {
  const linhas: LinhaDetalhe[] = [];

  if (titulo.mediaType === 'movie') {
    linhas.push({ rotulo: 'Tipo', valor: 'Filme' });
    if (titulo.year) {
      linhas.push({ rotulo: 'Lançamento', valor: String(titulo.year) });
    }
    const duracao = formatarDuracao(titulo.runtimeMinutes);
    if (duracao) {
      linhas.push({ rotulo: 'Duração', valor: duracao });
    }
    if (titulo.directorOrCreator) {
      linhas.push({ rotulo: 'Direção', valor: titulo.directorOrCreator });
    }
  } else {
    linhas.push({ rotulo: 'Tipo', valor: 'Série' });
    if (titulo.year && titulo.endYear && titulo.endYear !== titulo.year) {
      linhas.push({ rotulo: 'Exibição', valor: `${titulo.year} a ${titulo.endYear}` });
    } else if (titulo.year) {
      linhas.push({ rotulo: 'Exibição', valor: String(titulo.year) });
    }
    if (titulo.seasonCount && titulo.seasonCount > 0) {
      linhas.push({
        rotulo: 'Temporadas',
        valor:
          titulo.seasonCount === 1
            ? '1 temporada'
            : `${titulo.seasonCount} temporadas`,
      });
    }
    if (titulo.directorOrCreator) {
      linhas.push({ rotulo: 'Criação', valor: titulo.directorOrCreator });
    }
  }

  if (titulo.genres.length > 0) {
    linhas.push({ rotulo: 'Gêneros', valor: titulo.genres.join(', ') });
  }

  return linhas;
}

function agruparEmPares<T>(itens: readonly T[]): T[][] {
  const pares: T[][] = [];
  for (let i = 0; i < itens.length; i += 2) {
    pares.push(itens.slice(i, i + 2));
  }
  return pares;
}

function IconeVoltar({ cor }: { cor: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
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
      <Text
        style={[
          estilos.textoVoltar,
          { color: tema.cor.texto, fontFamily: tema.fonte.texto },
        ]}
      >
        Voltar
      </Text>
    </Pressable>
  );
}

/** Tela 3 · Página do título: capa, 5 notas, sinopse, elenco, temporadas, detalhes, ações e resenhas traduzíveis. */
export default function TituloScreen() {
  const { tema } = useTema();
  const { ehDesktop, ehTelaLarga } = useResponsivo();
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
  const perfil = usePerfil();

  const estadoTitulo = useEstadoTitulo(mediaType, tmdbId);
  const marcarAssistido = useMarcarAssistido();
  const desmarcarAssistido = useDesmarcarAssistido();
  const toggleQueroAssistir = useToggleQueroAssistir();

  const [confirmandoDesmarcar, setConfirmandoDesmarcar] = useState(false);
  const [erroAcao, setErroAcao] = useState<string | null>(null);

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

  const estiloContainerResponsivo = useMemo(
    () => ({
      paddingHorizontal: ehDesktop ? 48 : 16,
      paddingTop: ehDesktop ? 36 : 18,
      gap: ehDesktop ? 28 : 18,
    }),
    [ehDesktop],
  );

  const notasPorTemporada = useMemo(() => {
    const mapa = new Map<number, number | null>();
    for (const reg of estadoTitulo.registros) {
      if (typeof reg.season_number === 'number') {
        mapa.set(reg.season_number, reg.score ?? null);
      }
    }
    return mapa;
  }, [estadoTitulo.registros]);

  if (parametrosValidos && (tituloQuery.isLoading || tituloQuery.isPending)) {
    return (
      <ShellWeb abaAtiva="buscar">
        <SafeAreaView
          edges={['top', 'bottom']}
          style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
        >
          <View style={[estilos.containerEstado, estiloContainerResponsivo]}>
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
      </ShellWeb>
    );
  }

  if (!parametrosValidos || tituloQuery.isError || !titulo) {
    return (
      <ShellWeb abaAtiva="buscar">
        <SafeAreaView
          edges={['top', 'bottom']}
          style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
        >
          <View style={[estilos.containerEstado, estiloContainerResponsivo]}>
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
      </ShellWeb>
    );
  }

  const tipoRota = titulo.mediaType === 'tv' ? 'serie' : 'filme';
  const registroPrincipal =
    estadoTitulo.registros.find((r) => (r.season_number ?? null) === null) ?? null;

  async function aoTocarAssistido() {
    if (!titulo) {
      return;
    }
    setErroAcao(null);
    try {
      await marcarAssistido.mutateAsync({
        mediaType: titulo.mediaType,
        tmdbId: titulo.tmdbId,
      });
      router.push(`/nota/${tipoRota}/${titulo.tmdbId}`);
    } catch {
      setErroAcao('Não foi possível registrar como assistido agora.');
    }
  }

  async function aoTocarQueroAssistir() {
    if (!titulo) {
      return;
    }
    setErroAcao(null);
    try {
      await toggleQueroAssistir.mutateAsync({
        mediaType: titulo.mediaType,
        tmdbId: titulo.tmdbId,
        naListaAtual: estadoTitulo.naLista,
      });
    } catch {
      setErroAcao('Não foi possível atualizar sua lista agora.');
    }
  }

  async function confirmarRemocaoAssistido() {
    if (!titulo) {
      return;
    }
    setErroAcao(null);
    try {
      await desmarcarAssistido.mutateAsync({
        mediaType: titulo.mediaType,
        tmdbId: titulo.tmdbId,
        seasonNumber: null,
      });
      setConfirmandoDesmarcar(false);
    } catch {
      setErroAcao('Não foi possível remover de Assistidos agora.');
    }
  }

  const metadados = formatarMetadadosTitulo(titulo);
  const notasExternas = notasQuery.data ?? null;
  const resenhas = titulo.reviews.slice(0, MAX_RESENHAS_EXIBIDAS);
  const linhasDetalhes = montarLinhasDetalhes(titulo);
  const paresTemporadas = agruparEmPares(titulo.seasons);

  const textoDataAssistido = registroPrincipal
    ? (() => {
        const dataCurta = formatarDataCurtaPtBr(registroPrincipal.watched_on);
        return dataCurta === 'hoje'
          ? 'Assistido hoje'
          : `Assistido em ${dataCurta}`;
      })()
    : null;

  const blocoSinopse = (
    <View style={estilos.secao}>
      <Text
        style={[
          estilos.subtituloSecao,
          { fontSize: ehDesktop ? 22 : 18 },
          estiloTituloSecao,
        ]}
      >
        Sinopse
      </Text>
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
  );

  const blocoTemporadas =
    titulo.mediaType === 'tv' && titulo.seasons.length > 0 ? (
      <View style={estilos.secao}>
        <Text
          style={[
            estilos.subtituloSecao,
            { fontSize: ehDesktop ? 22 : 18 },
            estiloTituloSecao,
          ]}
        >
          Temporadas
        </Text>

        {ehDesktop ? (
          <View style={estilos.listaVertical}>
            {paresTemporadas.map((par, indicePar) => (
              <View key={`par-${indicePar}`} style={estilos.temporadasLinhaDesktop}>
                {par.map((temporada) => {
                  const subtituloTemporada = formatarSubtituloTemporada(
                    temporada.year,
                    temporada.episodeCount,
                  );
                  const notaTemporada = notasPorTemporada.get(temporada.seasonNumber) ?? null;
                  const textoAcao =
                    notaTemporada !== null ? `Sua nota ${notaTemporada}` : 'Dar nota';

                  return (
                    <Pressable
                      key={temporada.seasonNumber}
                      accessibilityRole="button"
                      accessibilityLabel={`Dar nota para Temporada ${temporada.seasonNumber}`}
                      onPress={() =>
                        router.push(
                          `/nota/serie/${titulo.tmdbId}?temporada=${temporada.seasonNumber}`,
                        )
                      }
                      style={({ pressed }) => [
                        estilos.temporadaItemDesktop,
                        pressed && estilos.pressionado,
                      ]}
                    >
                      <Cartao style={estilos.temporadaCartao}>
                        <View
                          style={[
                            estilos.temporadaBadge,
                            {
                              backgroundColor: tema.cor.destaqueSuave,
                              borderRadius: tema.raio.pequeno,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              estilos.temporadaBadgeTexto,
                              {
                                color: tema.cor.sobreDestaqueSuave,
                                fontFamily: tema.fonte.textoNegrito,
                                fontVariant: ['tabular-nums'],
                              },
                            ]}
                          >
                            {`T${temporada.seasonNumber}`}
                          </Text>
                        </View>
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
                                  fontVariant: ['tabular-nums'],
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
                              fontFamily: tema.fonte.textoSemi,
                              fontVariant: ['tabular-nums'],
                            },
                          ]}
                        >
                          {textoAcao}
                        </Text>
                      </Cartao>
                    </Pressable>
                  );
                })}
                {par.length === 1 ? <View style={estilos.temporadaItemDesktop} /> : null}
              </View>
            ))}
          </View>
        ) : (
          <View style={estilos.listaVertical}>
            {titulo.seasons.map((temporada) => {
              const subtituloTemporada = formatarSubtituloTemporada(
                temporada.year,
                temporada.episodeCount,
              );
              const notaTemporada = notasPorTemporada.get(temporada.seasonNumber) ?? null;
              const textoAcao =
                notaTemporada !== null ? `Sua nota ${notaTemporada}` : 'Dar nota';

              return (
                <Pressable
                  key={temporada.seasonNumber}
                  accessibilityRole="button"
                  accessibilityLabel={`Dar nota para Temporada ${temporada.seasonNumber}`}
                  onPress={() =>
                    router.push(
                      `/nota/serie/${titulo.tmdbId}?temporada=${temporada.seasonNumber}`,
                    )
                  }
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
                              fontVariant: ['tabular-nums'],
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
                          fontFamily: tema.fonte.textoSemi,
                          fontVariant: ['tabular-nums'],
                        },
                      ]}
                    >
                      {textoAcao}
                    </Text>
                  </Cartao>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    ) : null;

  const blocoElenco =
    titulo.cast.length > 0 ? (
      <View style={estilos.secao}>
        <Text
          style={[
            estilos.subtituloSecao,
            { fontSize: ehDesktop ? 22 : 18 },
            estiloTituloSecao,
          ]}
        >
          Elenco
        </Text>

        {ehDesktop ? (
          <View style={estilos.elencoGradeDesktop}>
            {titulo.cast.map((ator) => (
              <Pressable
                key={ator.id}
                accessibilityRole="button"
                accessibilityLabel={`Ver filmografia de ${ator.name}`}
                onPress={() => router.push(`/pessoa/${ator.id}`)}
                style={({ pressed }) => [
                  estilos.elencoItemDesktop,
                  pressed && estilos.pressionado,
                ]}
              >
                <Poster
                  caminho={ator.profilePath}
                  largura={88}
                  altura={88}
                  circular
                  textoAlternativo={`Foto de ${ator.name}`}
                />
                <Text
                  numberOfLines={2}
                  style={[
                    estilos.elencoNomeDesktop,
                    { color: tema.cor.texto, fontFamily: tema.fonte.texto },
                  ]}
                >
                  {ator.name}
                </Text>
                {ator.character ? (
                  <Text
                    numberOfLines={2}
                    style={[
                      estilos.elencoPersonagemDesktop,
                      { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                    ]}
                  >
                    {ator.character}
                  </Text>
                ) : null}
              </Pressable>
            ))}
          </View>
        ) : (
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
        )}
      </View>
    ) : null;

  const blocoResenhas = (
    <View style={estilos.secao}>
      <Text
        style={[
          estilos.subtituloSecao,
          { fontSize: ehDesktop ? 22 : 18 },
          estiloTituloSecao,
        ]}
      >
        Resenhas
      </Text>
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
                  habilitado={perfil.showTranslate}
                  aoTraduzir={(texto) => traduzir.mutateAsync(texto)}
                />
              </Cartao>
            );
          })}
        </View>
      )}
    </View>
  );

  const blocoDetalhes = (
    <Cartao style={estilos.detalhesCartao}>
      <Text style={[estilos.detalhesTitulo, estiloTituloSecao]}>Detalhes</Text>
      <View style={estilos.detalhesLista}>
        {linhasDetalhes.map((linha, indice) => {
          const ehUltima = indice === linhasDetalhes.length - 1;
          return (
            <View
              key={linha.rotulo}
              style={[
                estilos.detalhesLinha,
                !ehUltima && {
                  borderBottomWidth: 1,
                  borderBottomColor: tema.cor.borda,
                },
              ]}
            >
              <Text
                style={[
                  estilos.detalhesRotulo,
                  { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                ]}
              >
                {linha.rotulo}
              </Text>
              <Text
                style={[
                  estilos.detalhesValor,
                  {
                    color: tema.cor.texto,
                    fontFamily: tema.fonte.textoMedio,
                    fontVariant: ['tabular-nums'],
                  },
                ]}
              >
                {linha.valor}
              </Text>
            </View>
          );
        })}
      </View>
    </Cartao>
  );

  return (
    <ShellWeb abaAtiva="buscar">
      <SafeAreaView
        edges={['top', 'bottom']}
        style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={estilos.conteudoScroll}
        >
          <View style={[estilos.container, estiloContainerResponsivo]}>
            <BotaoVoltar onPress={voltar} />

            {titulo.backdropPath ? (
              <View
                style={[
                  estilos.cabecalhoBackdrop,
                  {
                    height: ehDesktop ? 300 : 180,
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
              </View>
            ) : null}

            <View
              style={[
                estilos.hero,
                {
                  gap: ehDesktop ? 32 : 16,
                  alignItems: ehDesktop ? 'flex-end' : 'flex-start',
                },
                titulo.backdropPath
                  ? {
                      marginTop: ehDesktop ? -120 : -56,
                      paddingHorizontal: ehDesktop ? 28 : 12,
                    }
                  : null,
              ]}
            >
              <View
                style={[
                  estilos.molduraPoster,
                  {
                    borderColor: tema.cor.fundo,
                    backgroundColor: tema.cor.fundo,
                    borderRadius: tema.raio.pequeno + 4,
                  },
                ]}
              >
                <Poster
                  caminho={titulo.posterPath}
                  largura={ehDesktop ? 200 : 112}
                  altura={ehDesktop ? 300 : 168}
                  textoAlternativo={`Capa de ${titulo.title}`}
                />
              </View>
              <View style={estilos.heroInfo}>
                <Text
                  style={[
                    estilos.tituloPrincipal,
                    {
                      fontSize: ehDesktop ? 48 : 28,
                      lineHeight: ehDesktop ? 52 : 32,
                    },
                    estiloTituloSecao,
                  ]}
                >
                  {titulo.title}
                </Text>
                {metadados ? (
                  <Text
                    style={[
                      estilos.metadado,
                      {
                        fontSize: ehDesktop ? 16 : 14,
                        color: tema.cor.textoSuave,
                        fontFamily: tema.fonte.texto,
                        fontVariant: ['tabular-nums'],
                      },
                    ]}
                  >
                    {metadados}
                  </Text>
                ) : null}
                {titulo.directorOrCreator ? (
                  <Text
                    style={[
                      estilos.metadado,
                      {
                        fontSize: ehDesktop ? 16 : 14,
                        color: tema.cor.textoSuave,
                        fontFamily: tema.fonte.texto,
                      },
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
              minhaNota={registroPrincipal?.score ?? null}
            />

            <View style={estilos.blocoAcoes}>
              {registroPrincipal ? (
                <>
                  <View style={ehDesktop ? estilos.linhaBotoesDesktop : estilos.linhaBotoes}>
                    <View style={ehDesktop ? undefined : estilos.colunaBotao}>
                      <Botao
                        titulo={registroPrincipal.score !== null ? 'Editar nota' : 'Dar nota'}
                        variante="primario"
                        onPress={() => router.push(`/nota/${tipoRota}/${titulo.tmdbId}`)}
                      />
                    </View>
                    <View style={ehDesktop ? undefined : estilos.colunaBotao}>
                      <Botao
                        titulo="Desmarcar"
                        variante="secundario"
                        onPress={() => setConfirmandoDesmarcar(true)}
                        desabilitado={desmarcarAssistido.isPending}
                      />
                    </View>
                  </View>

                  {textoDataAssistido ? (
                    <Text
                      style={[
                        estilos.ajudaAcoes,
                        {
                          color: tema.cor.destaqueTexto,
                          fontFamily: tema.fonte.textoSemi,
                          fontVariant: ['tabular-nums'],
                        },
                      ]}
                    >
                      {registroPrincipal.score !== null
                        ? `${textoDataAssistido} · Sua nota ${registroPrincipal.score}`
                        : textoDataAssistido}
                    </Text>
                  ) : null}

                  {registroPrincipal.comment ? (
                    <Cartao style={estilos.cartaoComentarioPessoal}>
                      <Text
                        style={[
                          estilos.comentarioPessoalTexto,
                          { color: tema.cor.texto, fontFamily: tema.fonte.texto },
                        ]}
                      >
                        {registroPrincipal.comment}
                      </Text>
                    </Cartao>
                  ) : null}

                  {confirmandoDesmarcar ? (
                    <Cartao style={estilos.cartaoConfirmacao}>
                      <Text
                        style={[
                          estilos.confirmacaoTitulo,
                          { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                        ]}
                      >
                        Remover de Assistidos?
                      </Text>
                      <View style={estilos.confirmacaoBotoes}>
                        <Botao
                          titulo="Cancelar"
                          variante="secundario"
                          onPress={() => setConfirmandoDesmarcar(false)}
                          desabilitado={desmarcarAssistido.isPending}
                        />
                        <Botao
                          titulo="Confirmar"
                          variante="primario"
                          onPress={() => {
                            void confirmarRemocaoAssistido();
                          }}
                          carregando={desmarcarAssistido.isPending}
                        />
                      </View>
                    </Cartao>
                  ) : null}
                </>
              ) : (
                <>
                  <View style={ehDesktop ? estilos.linhaBotoesDesktop : estilos.linhaBotoes}>
                    <View style={ehDesktop ? undefined : estilos.colunaBotao}>
                      <Botao
                        titulo="Assistido"
                        variante="primario"
                        icone={<IconeCheck cor={tema.cor.sobreDestaque} />}
                        onPress={() => {
                          void aoTocarAssistido();
                        }}
                        carregando={marcarAssistido.isPending}
                      />
                    </View>
                    <View style={ehDesktop ? undefined : estilos.colunaBotao}>
                      <Botao
                        titulo={
                          estadoTitulo.naLista
                            ? 'Na lista Quero assistir'
                            : 'Incluir na lista'
                        }
                        variante="secundario"
                        icone={
                          estadoTitulo.naLista ? undefined : (
                            <IconeMais cor={tema.cor.destaqueTexto} />
                          )
                        }
                        onPress={() => {
                          void aoTocarQueroAssistir();
                        }}
                        carregando={toggleQueroAssistir.isPending}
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
                </>
              )}

              {erroAcao ? (
                <Text
                  accessibilityRole="alert"
                  style={[
                    estilos.ajudaAcoes,
                    { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoSemi },
                  ]}
                >
                  {erroAcao}
                </Text>
              ) : null}
            </View>

            <View style={ehTelaLarga ? estilos.colunasDesktop : estilos.colunasEmpilhadas}>
              <View
                style={[
                  estilos.colunaPrincipal,
                  ehTelaLarga ? estilos.colunaPrincipalLarga : null,
                ]}
              >
                {blocoSinopse}
                {blocoTemporadas}
                {blocoElenco}
                {blocoResenhas}
              </View>

              <View
                style={
                  ehTelaLarga
                    ? estilos.colunaDetalhesLarga
                    : estilos.colunaDetalhesEmpilhada
                }
              >
                {blocoDetalhes}
              </View>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ShellWeb>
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
  containerEstado: {
    flex: 1,
    width: '100%',
    maxWidth: 1160,
    alignSelf: 'center',
  },
  estadoCentral: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  cabecalhoBackdrop: {
    width: '100%',
    overflow: 'hidden',
  },
  imagemBackdrop: {
    width: '100%',
    height: '100%',
    opacity: 0.45,
  },
  botaoVoltar: {
    minWidth: 44,
    minHeight: 44,
    alignSelf: 'flex-start',
    borderWidth: 1,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  textoVoltar: {
    fontSize: 15,
    fontWeight: '600',
  },
  pressionado: {
    opacity: 0.85,
  },
  hero: {
    flexDirection: 'row',
  },
  molduraPoster: {
    borderWidth: 4,
    overflow: 'hidden',
  },
  heroInfo: {
    flex: 1,
    minWidth: 0,
    gap: 8,
  },
  tituloPrincipal: {
    fontSize: 28,
    lineHeight: 32,
  },
  metadado: {
    fontSize: 14,
    lineHeight: 22,
  },
  generos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  pilulaGenero: {
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  textoGenero: {
    fontSize: 13,
    fontWeight: '600',
  },
  blocoAcoes: {
    gap: 10,
  },
  linhaBotoes: {
    flexDirection: 'row',
    gap: 10,
  },
  linhaBotoesDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  colunaBotao: {
    flex: 1,
  },
  ajudaAcoes: {
    fontSize: 13,
    lineHeight: 18,
  },
  cartaoComentarioPessoal: {
    padding: 14,
  },
  comentarioPessoalTexto: {
    fontSize: 15,
    lineHeight: 22,
  },
  cartaoConfirmacao: {
    padding: 16,
    gap: 12,
  },
  confirmacaoTitulo: {
    fontSize: 15,
  },
  confirmacaoBotoes: {
    flexDirection: 'row',
    gap: 10,
  },
  colunasDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 40,
  },
  colunasEmpilhadas: {
    flexDirection: 'column',
    gap: 24,
  },
  colunaPrincipal: {
    gap: 32,
  },
  colunaPrincipalLarga: {
    flex: 1,
    minWidth: 0,
  },
  colunaDetalhesLarga: {
    width: 320,
  },
  colunaDetalhesEmpilhada: {
    width: '100%',
  },
  secao: {
    gap: 12,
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
  elencoGradeDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
  },
  elencoItemDesktop: {
    width: 112,
    minHeight: 44,
    alignItems: 'center',
    gap: 8,
  },
  elencoNomeDesktop: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 18,
    textAlign: 'center',
  },
  elencoPersonagemDesktop: {
    fontSize: 13,
    lineHeight: 17,
    textAlign: 'center',
  },
  listaVertical: {
    gap: 12,
  },
  temporadasLinhaDesktop: {
    flexDirection: 'row',
    gap: 12,
  },
  temporadaItemDesktop: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
  },
  temporadaPressionavel: {
    minHeight: 44,
  },
  temporadaCartao: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  temporadaBadge: {
    minWidth: 40,
    height: 40,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  temporadaBadgeTexto: {
    fontSize: 14,
    fontWeight: '700',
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
    padding: 16,
    gap: 10,
  },
  resenhaAutor: {
    fontSize: 14,
    fontWeight: '600',
  },
  detalhesCartao: {
    padding: 20,
    gap: 14,
  },
  detalhesTitulo: {
    fontSize: 20,
  },
  detalhesLista: {
    gap: 0,
  },
  detalhesLinha: {
    paddingVertical: 10,
    gap: 2,
  },
  detalhesRotulo: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  detalhesValor: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '500',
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
