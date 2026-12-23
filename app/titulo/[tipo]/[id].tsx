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

import { AvatarUsuario } from '../../../src/componentes/AvatarUsuario';
import { BlocoTraduzivel } from '../../../src/componentes/BlocoTraduzivel';
import { Botao } from '../../../src/componentes/Botao';
import { Cartao } from '../../../src/componentes/Cartao';
import { FaixaDeNotas } from '../../../src/componentes/FaixaDeNotas';
import { IconeSelo, IconeVoltar } from '../../../src/componentes/Icones';
import { AssistindoNoTitulo } from '../../../src/componentes/Assistindo';
import { GruposDoTitulo } from '../../../src/componentes/GruposDoTitulo';
import { IngressoTitulo } from '../../../src/componentes/IngressoTitulo';
import { OndeAssistir } from '../../../src/componentes/OndeAssistir';
import { PicoteVertical } from '../../../src/componentes/Picote';
import { Poster } from '../../../src/componentes/Poster';
import { ShellWeb } from '../../../src/componentes/ShellWeb';
import {
  useDesmarcarAssistido,
  useEstadoTitulo,
  useMarcarAssistido,
  useSalvarNota,
  useToggleQueroAssistir,
} from '../../../src/dados/consultas/avaliacoes';
import { usePerfil } from '../../../src/dados/consultas/perfil';
import { useSelosTitulo, useToggleSelo } from '../../../src/dados/consultas/selos';
import { useSession } from '../../../src/dados/sessao';
import {
  converterTipoRotaParaMedia,
  useAvaliacoesComunidadeTitulo,
  useNotasExternas,
  useRegistrarVistoPorUltimo,
  useTituloDetalhes,
  useTraduzirTexto,
  type DetalhesTitulo,
} from '../../../src/dados/consultas/titulo';
import { dataHojeIso, formatarDataCurtaPtBr } from '../../../src/dominio/avaliacoes';
import {
  formatarAnosSerie,
  formatarDuracao,
  formatarInteiroNota,
} from '../../../src/dominio/notas';
import {
  formatarContagemSelosTemporada,
  formatarNomesRecomendadores,
  formatarTotalSelosTitulo,
} from '../../../src/dominio/selos';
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
          titulo.seasonCount === 1 ? '1 temporada' : `${titulo.seasonCount} temporadas`,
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

function BotaoVoltar({
  onPress,
  ehDesktop,
}: {
  onPress: () => void;
  ehDesktop: boolean;
}) {
  const { tema } = useTema();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Voltar"
      onPress={onPress}
      style={({ pressed }) => [
        estilos.botaoVoltar,
        !ehDesktop && estilos.botaoVoltarMobile,
        {
          backgroundColor: tema.cor.superficie,
          borderColor: tema.cor.borda,
          borderRadius: tema.raio.botao,
        },
        pressed && estilos.pressionado,
      ]}
    >
      <IconeVoltar cor={tema.cor.texto} />
      {ehDesktop ? (
        <Text
          style={[
            estilos.textoVoltar,
            { color: tema.cor.texto, fontFamily: tema.fonte.texto },
          ]}
        >
          Voltar
        </Text>
      ) : null}
    </Pressable>
  );
}

/** Tela 3 · Página do título: capa, 5 notas, sinopse, elenco, temporadas, detalhes, ações e resenhas traduzíveis. */
export default function TituloScreen() {
  const { tema } = useTema();
  const { ehDesktop, ehTelaLarga } = useResponsivo();
  const router = useRouter();
  const params = useLocalSearchParams<{
    tipo?: string;
    id?: string;
    temporada?: string;
  }>();

  const tipoParam = normalizarParametro(params.tipo);
  const idParam = normalizarParametro(params.id);
  const temporadaParam = parseTmdbId(normalizarParametro(params.temporada));
  const mediaType = converterTipoRotaParaMedia(tipoParam);
  const tmdbId = parseTmdbId(idParam);
  const parametrosValidos = Boolean(mediaType && tmdbId);

  const tituloQuery = useTituloDetalhes(tipoParam, mediaType ? tmdbId : null);
  const titulo = tituloQuery.data;
  const notasQuery = useNotasExternas(titulo?.imdbId);
  const traduzir = useTraduzirTexto();
  const perfil = usePerfil();
  const { sessao } = useSession();

  const estadoTitulo = useEstadoTitulo(mediaType, tmdbId);
  const avaliacoesComunidade = useAvaliacoesComunidadeTitulo(mediaType, tmdbId);
  const selosTitulo = useSelosTitulo(mediaType, tmdbId);
  const toggleSelo = useToggleSelo();
  const marcarAssistido = useMarcarAssistido();
  const salvarNota = useSalvarNota();
  const desmarcarAssistido = useDesmarcarAssistido();
  const toggleQueroAssistir = useToggleQueroAssistir();

  const [erroAcao, setErroAcao] = useState<string | null>(null);
  const [abaAvaliacoes, setAbaAvaliacoes] = useState<'app' | 'tmdb'>('app');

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
            <BotaoVoltar onPress={voltar} ehDesktop={ehDesktop} />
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
            <BotaoVoltar onPress={voltar} ehDesktop={ehDesktop} />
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
    } catch {
      setErroAcao('Não foi possível registrar como assistido agora.');
    }
  }

  async function aoDarNotaRapida(novaNota: number) {
    if (!titulo) {
      return;
    }
    setErroAcao(null);
    try {
      await salvarNota.mutateAsync({
        mediaType: titulo.mediaType,
        tmdbId: titulo.tmdbId,
        temporada: null,
        nota: novaNota,
        comentario: registroPrincipal?.comment ?? '',
        dataIso: registroPrincipal?.watched_on ?? dataHojeIso(),
        scoreStory: registroPrincipal?.score_story ?? null,
        scoreActing: registroPrincipal?.score_acting ?? null,
        scoreAudiovisual: registroPrincipal?.score_audiovisual ?? null,
      });
    } catch {
      setErroAcao('Não foi possível salvar sua nota agora.');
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
    } catch {
      setErroAcao('Não foi possível remover de Assistidos agora.');
    }
  }

  async function aoAlternarSelo(temporada: number | null, seloAtual: boolean) {
    if (!titulo) {
      return;
    }
    setErroAcao(null);
    try {
      await toggleSelo.mutateAsync({
        tipo: titulo.mediaType === 'movie' ? 'filme' : 'temporada',
        tmdbId: titulo.tmdbId,
        temporada,
        seloAtual,
        displayName: perfil.displayName,
        avatarUrl: perfil.avatarUrl,
      });
    } catch {
      setErroAcao('Não foi possível atualizar o selo agora.');
    }
  }

  const resumoSelosFilme = titulo.mediaType === 'movie' ? selosTitulo.paraFilme() : null;
  const meuUserId = sessao?.user?.id ?? null;

  function renderizarCartaoTemporada(temporada: DetalhesTitulo['seasons'][number]) {
    const subtituloBase = formatarSubtituloTemporada(
      temporada.year,
      temporada.episodeCount,
    );
    const resumoSelosTemp = selosTitulo.paraTemporada(temporada.seasonNumber);
    const textoSelosTemp = formatarContagemSelosTemporada(
      resumoSelosTemp.total,
      resumoSelosTemp.meuSelo,
    );
    const subtituloTemporada = [subtituloBase, textoSelosTemp]
      .filter(Boolean)
      .join(' · ');

    const temporadaAssistida = notasPorTemporada.has(temporada.seasonNumber);
    const notaTemporada = notasPorTemporada.get(temporada.seasonNumber) ?? null;
    const destacada = temporadaParam === temporada.seasonNumber;

    return (
      <View
        key={temporada.seasonNumber}
        style={[
          ehDesktop ? estilos.temporadaItemDesktop : null,
          estilos.temporadaLinhaComSelo,
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Dar nota para Temporada ${temporada.seasonNumber}`}
          onPress={() =>
            router.push(
              `/nota/serie/${titulo!.tmdbId}?temporada=${temporada.seasonNumber}`,
            )
          }
          style={({ pressed }) => [
            estilos.temporadaIngressoFlex,
            estilos.temporadaIngresso,
            {
              backgroundColor: tema.cor.cartao,
              borderColor: destacada ? tema.cor.destaqueTexto : tema.cor.borda,
              borderWidth: destacada ? 2 : 1,
              borderRadius: tema.raio.pequeno,
            },
            pressed && estilos.pressionado,
          ]}
        >
          <View style={estilos.temporadaNumeroColuna}>
            <Text
              style={[
                estilos.temporadaNumeroTexto,
                {
                  color: tema.cor.textoSuave,
                  fontFamily: tema.fonte.titulo,
                  fontVariant: ['tabular-nums'],
                },
              ]}
            >
              {`T${temporada.seasonNumber}`}
            </Text>
          </View>
          <PicoteVertical tamanhoCorte={14} />
          <View style={estilos.temporadaCorpoIngresso}>
            <View style={estilos.temporadaTexto}>
              <Text
                style={[
                  estilos.temporadaTitulo,
                  { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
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
            {notaTemporada !== null ? (
              <View
                style={[
                  estilos.temporadaNotaPilula,
                  { backgroundColor: tema.cor.destaque },
                ]}
              >
                <Text
                  style={[
                    estilos.temporadaNotaPilulaTexto,
                    {
                      color: tema.cor.sobreDestaque,
                      fontFamily: tema.fonte.titulo,
                      fontVariant: ['tabular-nums'],
                    },
                  ]}
                >
                  {String(notaTemporada)}
                </Text>
              </View>
            ) : (
              <Text
                style={[
                  estilos.temporadaAcao,
                  {
                    color: tema.cor.destaqueTexto,
                    fontFamily: tema.fonte.textoSemi,
                  },
                ]}
              >
                Dar nota
              </Text>
            )}
          </View>
        </Pressable>

        {temporadaAssistida ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              resumoSelosTemp.meuSelo
                ? `Tirar o selo Assiste Aí da Temporada ${temporada.seasonNumber}`
                : `Dar o selo Assiste Aí na Temporada ${temporada.seasonNumber}`
            }
            accessibilityState={{ selected: resumoSelosTemp.meuSelo }}
            aria-pressed={resumoSelosTemp.meuSelo}
            disabled={toggleSelo.isPending}
            onPress={() => {
              void aoAlternarSelo(temporada.seasonNumber, resumoSelosTemp.meuSelo);
            }}
            style={({ pressed }) => [
              estilos.botaoSeloTemporada,
              {
                backgroundColor: resumoSelosTemp.meuSelo
                  ? tema.cor.destaque
                  : tema.cor.cartao,
                borderColor: tema.cor.destaqueTexto,
                borderStyle: resumoSelosTemp.meuSelo ? 'solid' : 'dashed',
                transform: [{ rotate: resumoSelosTemp.meuSelo ? '-6deg' : '0deg' }],
              },
              pressed && estilos.pressionado,
            ]}
          >
            <IconeSelo
              cor={
                resumoSelosTemp.meuSelo ? tema.cor.sobreDestaque : tema.cor.destaqueTexto
              }
              tamanho={22}
            />
          </Pressable>
        ) : null}
      </View>
    );
  }

  const metadados = formatarMetadadosTitulo(titulo);
  const notasExternas = notasQuery.data ?? null;
  const avaliacoesApp = avaliacoesComunidade.data ?? [];
  const notasValidasComunidade = avaliacoesApp.filter(
    (item) =>
      typeof item.score === 'number' && Number.isFinite(item.score) && item.score > 0,
  );
  const totalAvaliacoesAssisteAi = notasValidasComunidade.length;
  const mediaAssisteAi =
    totalAvaliacoesAssisteAi > 0
      ? Math.round(
          (notasValidasComunidade.reduce((acc, item) => acc + (item.score ?? 0), 0) /
            totalAvaliacoesAssisteAi) *
            10,
        ) / 10
      : null;
  const resenhas = titulo.reviews.slice(0, MAX_RESENHAS_EXIBIDAS);
  const linhasDetalhes = montarLinhasDetalhes(titulo);
  const paresTemporadas = agruparEmPares(titulo.seasons);

  const textoDataAssistido = registroPrincipal
    ? (() => {
        const dataCurta = formatarDataCurtaPtBr(registroPrincipal.watched_on);
        return dataCurta === 'hoje' ? 'Assistido hoje' : `Assistido em ${dataCurta}`;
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
        <View style={estilos.cabecalhoTemporadas}>
          <Text
            style={[
              estilos.subtituloSecao,
              { fontSize: ehDesktop ? 22 : 18 },
              estiloTituloSecao,
            ]}
          >
            Temporadas
          </Text>
          <Text
            style={[
              estilos.subtituloTemporadas,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            Cada temporada tem nota própria. Clique numa para dar ou mudar a nota.
          </Text>
        </View>

        {ehDesktop ? (
          <View style={estilos.listaVertical}>
            {paresTemporadas.map((par, indicePar) => (
              <View key={`par-${indicePar}`} style={estilos.temporadasLinhaDesktop}>
                {par.map((temporada) => renderizarCartaoTemporada(temporada))}
                {par.length === 1 ? <View style={estilos.temporadaItemDesktop} /> : null}
              </View>
            ))}
          </View>
        ) : (
          <View style={estilos.listaVertical}>
            {titulo.seasons.map((temporada) => renderizarCartaoTemporada(temporada))}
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
        Avaliações e resenhas
      </Text>

      <View accessibilityRole="tablist" style={estilos.abasAvaliacoes}>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: abaAvaliacoes === 'app' }}
          onPress={() => setAbaAvaliacoes('app')}
          style={({ pressed }) => [
            estilos.abaAvaliacaoBotao,
            {
              backgroundColor:
                abaAvaliacoes === 'app' ? tema.cor.destaque : tema.cor.superficie,
              borderColor: abaAvaliacoes === 'app' ? tema.cor.destaque : tema.cor.borda,
              borderRadius: tema.raio.botao,
            },
            pressed && estilos.pressionado,
          ]}
        >
          <Text
            style={[
              estilos.abaAvaliacaoTexto,
              {
                color: abaAvaliacoes === 'app' ? tema.cor.sobreDestaque : tema.cor.texto,
                fontFamily: tema.fonte.textoSemi,
                fontVariant: ['tabular-nums'],
              },
            ]}
          >
            {`Assiste Aí (${avaliacoesApp.length})`}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: abaAvaliacoes === 'tmdb' }}
          onPress={() => setAbaAvaliacoes('tmdb')}
          style={({ pressed }) => [
            estilos.abaAvaliacaoBotao,
            {
              backgroundColor:
                abaAvaliacoes === 'tmdb' ? tema.cor.destaque : tema.cor.superficie,
              borderColor: abaAvaliacoes === 'tmdb' ? tema.cor.destaque : tema.cor.borda,
              borderRadius: tema.raio.botao,
            },
            pressed && estilos.pressionado,
          ]}
        >
          <Text
            style={[
              estilos.abaAvaliacaoTexto,
              {
                color: abaAvaliacoes === 'tmdb' ? tema.cor.sobreDestaque : tema.cor.texto,
                fontFamily: tema.fonte.textoSemi,
                fontVariant: ['tabular-nums'],
              },
            ]}
          >
            {`TMDB (${resenhas.length})`}
          </Text>
        </Pressable>
      </View>

      {abaAvaliacoes === 'app' ? (
        avaliacoesApp.length === 0 ? (
          <Text
            style={[
              estilos.textoVazio,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            Nenhuma avaliação no Assiste Aí ainda. Seja o primeiro a avaliar!
          </Text>
        ) : (
          <View style={estilos.listaVertical}>
            {avaliacoesApp.map((item) => {
              const detalhesNotas = [
                item.scoreStory !== null ? `Enredo ${item.scoreStory}/5` : null,
                item.scoreActing !== null ? `Atuação ${item.scoreActing}/5` : null,
                item.scoreAudiovisual !== null
                  ? `Imagem e som ${item.scoreAudiovisual}/5`
                  : null,
              ]
                .filter(Boolean)
                .join(' · ');
              const dataCurta = formatarDataCurtaPtBr(item.watchedOn);

              return (
                <Cartao key={item.id} style={estilos.resenhaCartao}>
                  <View style={estilos.avaliacaoAppTopo}>
                    <View style={estilos.avaliacaoAppPessoa}>
                      <AvatarUsuario
                        nome={item.displayName}
                        avatarUrl={item.avatarUrl}
                        tamanho={34}
                      />
                      <View style={estilos.avaliacaoAppMeta}>
                        <View style={estilos.avaliacaoAppNomeLinha}>
                          <Text
                            style={[
                              estilos.resenhaAutor,
                              {
                                color: tema.cor.texto,
                                fontFamily: tema.fonte.textoNegrito,
                              },
                            ]}
                          >
                            {item.displayName}
                          </Text>
                          {item.seasonNumber !== null ? (
                            <View
                              style={[
                                estilos.pilulaTemporadaApp,
                                {
                                  backgroundColor: tema.cor.destaqueSuave,
                                  borderRadius: tema.raio.pequeno,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  estilos.pilulaTemporadaAppTexto,
                                  {
                                    color: tema.cor.sobreDestaqueSuave,
                                    fontFamily: tema.fonte.textoSemi,
                                  },
                                ]}
                              >
                                {`Temporada ${item.seasonNumber}`}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                        <Text
                          style={[
                            estilos.avaliacaoAppData,
                            { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                          ]}
                        >
                          {dataCurta === 'hoje' ? 'Assistido hoje' : `Em ${dataCurta}`}
                        </Text>
                      </View>
                    </View>

                    {item.score !== null ? (
                      <View
                        style={[
                          estilos.pilulaNotaApp,
                          {
                            backgroundColor: tema.cor.destaque,
                            borderRadius: tema.raio.pequeno,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            estilos.pilulaNotaAppTexto,
                            {
                              color: tema.cor.sobreDestaque,
                              fontFamily: tema.fonte.titulo,
                              fontVariant: ['tabular-nums'],
                            },
                          ]}
                        >
                          {`${formatarInteiroNota(item.score)}/10`}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {detalhesNotas ? (
                    <Text
                      style={[
                        estilos.avaliacaoAppDetalhes,
                        {
                          color: tema.cor.textoSuave,
                          fontFamily: tema.fonte.textoSemi,
                          fontVariant: ['tabular-nums'],
                        },
                      ]}
                    >
                      {detalhesNotas}
                    </Text>
                  ) : null}

                  {item.comment?.trim() ? (
                    <Text
                      style={[
                        estilos.avaliacaoAppComentario,
                        { color: tema.cor.texto, fontFamily: tema.fonte.texto },
                      ]}
                    >
                      {item.comment.trim()}
                    </Text>
                  ) : null}
                </Cartao>
              );
            })}
          </View>
        )
      ) : resenhas.length === 0 ? (
        <Text
          style={[
            estilos.textoVazio,
            { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
          ]}
        >
          Ainda não há resenhas do TMDB para este título.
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
            <BotaoVoltar onPress={voltar} ehDesktop={ehDesktop} />

            {ehDesktop && titulo.backdropPath ? (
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
                titulo.backdropPath && ehDesktop
                  ? {
                      marginTop: -120,
                      paddingHorizontal: 28,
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
              assisteAiRating={mediaAssisteAi}
              assisteAiVotes={totalAvaliacoesAssisteAi}
              minhaNota={registroPrincipal?.score ?? null}
              mediaType={titulo.mediaType}
            />

            <OndeAssistir
              mediaType={titulo.mediaType}
              dados={titulo.watchProviders ?? null}
            />

            <View style={estilos.blocoAcoes}>
              <IngressoTitulo
                // Outro título começa do zero: marca pendente não passa adiante.
                key={`${titulo.mediaType}-${titulo.tmdbId}`}
                mediaType={titulo.mediaType}
                assistido={Boolean(registroPrincipal)}
                visto={estadoTitulo.registros.length > 0}
                naLista={estadoTitulo.naLista}
                nota={registroPrincipal?.score ?? null}
                scoreStory={registroPrincipal?.score_story ?? null}
                scoreActing={registroPrincipal?.score_acting ?? null}
                scoreAudiovisual={registroPrincipal?.score_audiovisual ?? null}
                dataTexto={textoDataAssistido}
                comentario={registroPrincipal?.comment ?? null}
                temComentario={Boolean(registroPrincipal?.comment)}
                ocupado={
                  marcarAssistido.isPending ||
                  desmarcarAssistido.isPending ||
                  toggleQueroAssistir.isPending
                }
                salvandoNotaRapida={salvarNota.isPending}
                seloDado={resumoSelosFilme?.meuSelo ?? false}
                alternandoSelo={toggleSelo.isPending}
                onMarcarAssistido={aoTocarAssistido}
                onAlternarQueroAssistir={aoTocarQueroAssistir}
                onDarNotaRapida={aoDarNotaRapida}
                onAbrirNota={() => router.push(`/nota/${tipoRota}/${titulo.tmdbId}`)}
                onDesmarcarAssistido={confirmarRemocaoAssistido}
                onAlternarSelo={
                  titulo.mediaType === 'movie'
                    ? () => aoAlternarSelo(null, resumoSelosFilme?.meuSelo ?? false)
                    : undefined
                }
                acaoExtra={
                  <AssistindoNoTitulo
                    mediaType={titulo.mediaType}
                    tmdbId={titulo.tmdbId}
                    title={titulo.title}
                  />
                }
              />

              <GruposDoTitulo mediaType={titulo.mediaType} tmdbId={titulo.tmdbId} />

              {resumoSelosFilme &&
              (resumoSelosFilme.total > 0 || Boolean(registroPrincipal)) ? (
                <View
                  testID="faixa-selos-filme"
                  style={[
                    estilos.faixaSelosFilme,
                    {
                      backgroundColor: tema.cor.cartao,
                      borderColor: tema.cor.borda,
                      borderRadius: tema.raio.pequeno,
                    },
                  ]}
                >
                  <View style={estilos.faixaSelosEsquerda}>
                    <IconeSelo cor={tema.cor.destaqueTexto} tamanho={22} />
                    {resumoSelosFilme.recomendadores.length > 0 ? (
                      <View style={estilos.avataresSobrepostos}>
                        {resumoSelosFilme.recomendadores.slice(0, 5).map((rec, idx) => {
                          const ehProprio = Boolean(
                            meuUserId && rec.userId === meuUserId,
                          );
                          return (
                            <View
                              key={rec.userId}
                              style={[
                                estilos.avatarSobrepostoItem,
                                idx > 0 && estilos.avatarSobrepostoDeslocado,
                                {
                                  borderColor: ehProprio
                                    ? tema.cor.destaque
                                    : tema.cor.fundo,
                                },
                              ]}
                            >
                              <AvatarUsuario
                                nome={rec.displayName}
                                avatarUrl={rec.avatarUrl}
                                tamanho={34}
                              />
                            </View>
                          );
                        })}
                      </View>
                    ) : null}
                    <View style={estilos.faixaSelosTextos}>
                      <Text
                        style={[
                          estilos.faixaSelosContagem,
                          { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
                        ]}
                      >
                        {formatarTotalSelosTitulo(resumoSelosFilme.total)}
                      </Text>
                      {resumoSelosFilme.recomendadores.length > 0 ? (
                        <Text
                          style={[
                            estilos.faixaSelosNomes,
                            { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                          ]}
                        >
                          {`${formatarNomesRecomendadores(resumoSelosFilme.recomendadores, meuUserId)} ${resumoSelosFilme.recomendadores.length === 1 ? 'recomendou' : 'recomendaram'}`}
                        </Text>
                      ) : null}
                    </View>
                  </View>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Ver no Em cartaz"
                    onPress={() => router.push('/em-cartaz')}
                    style={({ pressed }) => [
                      estilos.linkEmCartaz,
                      pressed && estilos.pressionado,
                    ]}
                  >
                    <Text
                      style={[
                        estilos.textoLinkEmCartaz,
                        {
                          color: tema.cor.destaqueTexto,
                          fontFamily: tema.fonte.textoSemi,
                        },
                      ]}
                    >
                      Ver no Em cartaz
                    </Text>
                  </Pressable>
                </View>
              ) : null}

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

            <View
              style={ehTelaLarga ? estilos.colunasDesktop : estilos.colunasEmpilhadas}
            >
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
  botaoVoltarMobile: {
    width: 44,
    height: 44,
    paddingHorizontal: 0,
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
    gap: 12,
  },
  faixaSelosFilme: {
    maxWidth: 760,
    width: '100%',
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  faixaSelosEsquerda: {
    flex: 1,
    minWidth: 220,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avataresSobrepostos: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarSobrepostoItem: {
    borderWidth: 2,
    borderRadius: 20,
  },
  avatarSobrepostoDeslocado: {
    marginLeft: -8,
  },
  faixaSelosTextos: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  faixaSelosContagem: {
    fontSize: 15,
    fontWeight: '700',
  },
  faixaSelosNomes: {
    fontSize: 13,
  },
  linkEmCartaz: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  textoLinkEmCartaz: {
    fontSize: 14,
    fontWeight: '600',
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
  cabecalhoTemporadas: {
    gap: 4,
  },
  subtituloTemporadas: {
    fontSize: 14,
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
  temporadaLinhaComSelo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  temporadaIngressoFlex: {
    flex: 1,
    minWidth: 0,
  },
  botaoSeloTemporada: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  temporadaIngresso: {
    minHeight: 68,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'stretch',
    overflow: 'hidden',
  },
  temporadaNumeroColuna: {
    width: 58,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  temporadaNumeroTexto: {
    fontSize: 20,
    fontWeight: '700',
  },
  temporadaCorpoIngresso: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  temporadaNotaPilula: {
    minWidth: 44,
    height: 44,
    paddingHorizontal: 8,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  temporadaNotaPilulaTexto: {
    fontSize: 18,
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
    fontSize: 14,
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
  abasAvaliacoes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  abaAvaliacaoBotao: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  abaAvaliacaoTexto: {
    fontSize: 14,
    fontWeight: '600',
  },
  avaliacaoAppTopo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  avaliacaoAppPessoa: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  avaliacaoAppMeta: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  avaliacaoAppNomeLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  pilulaTemporadaApp: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  pilulaTemporadaAppTexto: {
    fontSize: 11,
    fontWeight: '600',
  },
  avaliacaoAppData: {
    fontSize: 12,
  },
  pilulaNotaApp: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pilulaNotaAppTexto: {
    fontSize: 15,
    fontWeight: '700',
  },
  avaliacaoAppDetalhes: {
    fontSize: 12,
  },
  avaliacaoAppComentario: {
    fontSize: 14,
    lineHeight: 21,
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
