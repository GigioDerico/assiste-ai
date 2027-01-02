import { useCallback, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import {
  filtrarResultadosBusca,
  termoBuscaValido,
  type FiltroBusca,
  type ItemBusca,
  type RespostaBuscaTmdb,
} from '../../dominio/busca';
import {
  obterIdsTmdbExcluidos,
  resolverIntervaloDuracao,
  type FiltroDuracaoFilme,
  type FiltroIdiomaOrigem,
  type FiltroNotaPublica,
  type FiltroStatusSerie,
  type ModoGeneros,
  type OrdenacaoBusca,
  type SituacaoLancamento,
} from '../../dominio/filtrosBusca';
import { montarFaixaParaVoce, obterIdsTmdbPorGeneros } from '../../dominio/generos';
import type { MapaEstadosUsuario } from '../../dominio/listas';
import type { Database } from '../../tipos/database';
import { chamarFuncao } from '../funcoes';
import { useSession } from '../sessao';
import { supabase } from '../supabase';
import { usePerfil } from './perfil';

const ATRASO_DEBOUNCE_PADRAO_MS = 300;
const TEMPO_CACHE_BUSCA_MS = 60_000;
const TEMPO_CACHE_LANCAMENTOS_MS = 1_800_000;
const LIMITE_VISTOS_POR_ULTIMO = 20;
const LIMITE_PARA_VOCE = 20;
const TEMPO_CACHE_PARA_VOCE_MS = 3_600_000;

interface RequisicaoBuscaTmdb {
  action: 'search';
  query: string;
  filter: FiltroBusca;
  page: number;
}

interface RequisicaoLancamentosTmdb {
  action: 'trending';
}

export type CategoriaFeed = 'filmes' | 'series' | 'maisBemAvaliados' | 'pessoas';

interface RequisicaoPaginaFeedTmdb {
  action: 'feed_page';
  category: CategoriaFeed;
  page: number;
}

type ReleaseStatusApi = 'any' | 'in_theaters' | 'upcoming' | 'released';
type SortByApi = 'popularity' | 'top_rated' | 'newest' | 'oldest' | 'upcoming_asc';
type RatingFilterApi = 'any' | 'unrated' | '6' | '7' | '8';
type TvStatusApi = 'any' | 'returning' | 'ended' | 'miniseries';

interface RequisicaoDiscoverTmdb {
  action: 'discover';
  filter: FiltroBusca;
  movieGenreIds: number[];
  tvGenreIds: number[];
  withoutGenreIds: number[];
  withoutMovieGenreIds?: number[];
  withoutTvGenreIds?: number[];
  dateFrom?: string;
  dateTo?: string;
  topRated: boolean;
  sortBy?: SortByApi;
  releaseStatus?: ReleaseStatusApi;
  ratingFilter?: RatingFilterApi;
  watchProviderIds?: number[];
  originalLanguage?: string;
  runtimeMin?: number;
  runtimeMax?: number;
  tvStatus?: TvStatusApi;
  genreMode?: 'any';
  page: number;
}

export interface ParametrosBuscaFiltros {
  filter: FiltroBusca;
  generosIds: string[];
  generosExcluidosIds?: string[];
  modoGeneros?: ModoGeneros;
  situacao?: SituacaoLancamento;
  ordenacao?: OrdenacaoBusca;
  /** Retrocompatível com chamadas antigas; ignorado quando `ordenacao` é informado. */
  melhoresAvaliados?: boolean;
  notaPublica?: FiltroNotaPublica;
  streamingIds?: number[];
  idioma?: FiltroIdiomaOrigem;
  duracaoFilme?: FiltroDuracaoFilme;
  statusSerie?: FiltroStatusSerie;
  dateFrom?: string | null;
  dateTo?: string | null;
  page?: number;
}

function mapearSituacaoApi(situacao?: SituacaoLancamento): ReleaseStatusApi | undefined {
  switch (situacao) {
    case 'nos_cinemas':
      return 'in_theaters';
    case 'em_breve':
      return 'upcoming';
    case 'ja_lancados':
      return 'released';
    default:
      return undefined;
  }
}

function mapearOrdenacaoApi(
  ordenacao?: OrdenacaoBusca,
  melhoresAvaliados?: boolean,
): SortByApi {
  switch (ordenacao) {
    case 'melhores_avaliados':
      return 'top_rated';
    case 'mais_recentes':
      return 'newest';
    case 'mais_antigos':
      return 'oldest';
    case 'estreia_proxima':
      return 'upcoming_asc';
    case 'popularidade':
      return 'popularity';
    default:
      return melhoresAvaliados ? 'top_rated' : 'popularity';
  }
}

function mapearNotaPublicaApi(nota?: FiltroNotaPublica): RatingFilterApi | undefined {
  switch (nota) {
    case 'sem_nota':
      return 'unrated';
    case '6_mais':
      return '6';
    case '7_mais':
      return '7';
    case '8_mais':
      return '8';
    default:
      return undefined;
  }
}

function mapearStatusSerieApi(status?: FiltroStatusSerie): TvStatusApi | undefined {
  switch (status) {
    case 'em_andamento':
      return 'returning';
    case 'finalizada':
      return 'ended';
    case 'minisserie':
      return 'miniseries';
    default:
      return undefined;
  }
}

export interface DestaquesSemana {
  filmes: ItemBusca[];
  series: ItemBusca[];
  maisBemAvaliados: ItemBusca[];
  pessoas: ItemBusca[];
}

interface RespostaLancamentosTmdb {
  filmes: ItemBusca[];
  series: ItemBusca[];
  maisBemAvaliados: ItemBusca[];
  pessoas?: ItemBusca[];
  isMock?: boolean;
}

type TituloVistoResumo = Pick<
  Database['public']['Tables']['titles']['Row'],
  'media_type' | 'tmdb_id' | 'title' | 'year' | 'poster_path'
>;

type LinhaVistoPorUltimo = Pick<
  Database['public']['Tables']['recently_viewed']['Row'],
  'media_type' | 'tmdb_id' | 'viewed_at'
> & {
  titles: TituloVistoResumo | TituloVistoResumo[] | null;
};

function ehStringVazia(valor: unknown): boolean {
  return typeof valor === 'string' && valor.trim() === '';
}

function extrairTituloRelacionado(
  titles: LinhaVistoPorUltimo['titles'],
): TituloVistoResumo | null {
  if (!titles) {
    return null;
  }

  return Array.isArray(titles) ? (titles[0] ?? null) : titles;
}

function mapearVistosPorUltimo(linhas: LinhaVistoPorUltimo[]): ItemBusca[] {
  const itens: ItemBusca[] = [];

  for (const linha of linhas) {
    const titulo = extrairTituloRelacionado(linha.titles);
    if (!titulo) {
      continue;
    }

    itens.push({
      kind: linha.media_type,
      id: linha.tmdb_id,
      title: titulo.title,
      year: titulo.year,
      posterOrProfilePath: titulo.poster_path,
      genresOrKnownFor: [],
    });
  }

  return itens;
}

/**
 * Atrasa a propagação de alterações em `valor` pelo tempo informado,
 * limpando imediatamente quando uma string fica vazia ou só com espaços.
 */
export function useDebouncedValue<T>(
  valor: T,
  atrasoMs = ATRASO_DEBOUNCE_PADRAO_MS,
  valorInicial: T = valor,
): T {
  const [valorDebounced, setValorDebounced] = useState<T>(valorInicial);

  if (ehStringVazia(valor) && valorDebounced !== valor) {
    setValorDebounced(valor);
  }

  useEffect(() => {
    if (ehStringVazia(valor)) {
      return undefined;
    }

    const temporizador = setTimeout(() => {
      setValorDebounced(valor);
    }, atrasoMs);

    return () => {
      clearTimeout(temporizador);
    };
  }, [valor, atrasoMs]);

  return ehStringVazia(valor) ? valor : valorDebounced;
}

/**
 * Consulta títulos e pessoas na Edge Function `tmdb` com debounce de 300ms
 * e aplica o filtro de tipo instantaneamente sobre os resultados em cache.
 */
export function useBusca(termo: string, filtro: FiltroBusca) {
  const termoLimpo = termo.trim();
  const termoDebounced = useDebouncedValue(termoLimpo, ATRASO_DEBOUNCE_PADRAO_MS, '');

  const selecionarResultados = useCallback(
    (dados: RespostaBuscaTmdb): ItemBusca[] =>
      filtrarResultadosBusca(dados.results, filtro),
    [filtro],
  );

  return useQuery<RespostaBuscaTmdb, Error, ItemBusca[]>({
    queryKey: ['busca', termoDebounced],
    queryFn: () =>
      chamarFuncao<RequisicaoBuscaTmdb, RespostaBuscaTmdb>('tmdb', {
        action: 'search',
        query: termoDebounced,
        filter: 'all',
        page: 1,
      }),
    enabled: termoBuscaValido(termoDebounced),
    staleTime: TEMPO_CACHE_BUSCA_MS,
    select: selecionarResultados,
  });
}

/**
 * Carrega os últimos títulos visualizados pelo usuário autenticado em ordem
 * decrescente de visualização, mapeados como `ItemBusca[]`.
 */
export function useVistosPorUltimo() {
  const { sessao } = useSession();
  const userId = sessao?.user?.id;

  return useQuery<ItemBusca[]>({
    queryKey: ['vistos-por-ultimo', userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('recently_viewed')
        .select(
          'media_type, tmdb_id, viewed_at, titles(media_type, tmdb_id, title, year, poster_path)',
        )
        .order('viewed_at', { ascending: false })
        .limit(LIMITE_VISTOS_POR_ULTIMO);

      if (error) {
        throw error;
      }

      return mapearVistosPorUltimo((data ?? []) as LinhaVistoPorUltimo[]);
    },
  });
}

/**
 * Carrega 10 lançamentos de filmes, 10 lançamentos de séries e 10 mais bem
 * avaliados da semana via Edge Function `tmdb` (`action: 'trending'`).
 */
export function useLancamentosSemana(filtro: FiltroBusca) {
  const { sessao } = useSession();
  const userId = sessao?.user?.id;

  const selecionarLancamentos = useCallback(
    (dados: RespostaLancamentosTmdb): DestaquesSemana => {
      const pessoas = dados.pessoas ?? [];
      if (filtro === 'movie') {
        return {
          filmes: dados.filmes,
          series: [],
          maisBemAvaliados: filtrarResultadosBusca(dados.maisBemAvaliados, 'movie'),
          pessoas: [],
        };
      }
      if (filtro === 'tv') {
        return {
          filmes: [],
          series: dados.series,
          maisBemAvaliados: filtrarResultadosBusca(dados.maisBemAvaliados, 'tv'),
          pessoas: [],
        };
      }
      if (filtro === 'person') {
        return {
          filmes: [],
          series: [],
          maisBemAvaliados: [],
          pessoas,
        };
      }
      return {
        filmes: dados.filmes,
        series: dados.series,
        maisBemAvaliados: dados.maisBemAvaliados,
        pessoas,
      };
    },
    [filtro],
  );

  return useQuery<RespostaLancamentosTmdb, Error, DestaquesSemana>({
    queryKey: ['lancamentos-semana'],
    enabled: Boolean(userId),
    staleTime: TEMPO_CACHE_LANCAMENTOS_MS,
    retry: 0,
    queryFn: () =>
      chamarFuncao<RequisicaoLancamentosTmdb, RespostaLancamentosTmdb>('tmdb', {
        action: 'trending',
      }),
    select: selecionarLancamentos,
  });
}

/** Busca uma página adicional de uma categoria do feed na Edge Function `tmdb`. */
export async function buscarPaginaFeed(
  category: CategoriaFeed,
  page: number,
): Promise<RespostaBuscaTmdb> {
  return chamarFuncao<RequisicaoPaginaFeedTmdb, RespostaBuscaTmdb>('tmdb', {
    action: 'feed_page',
    category,
    page,
  });
}

/** Executa busca por nome somente após submissão explícita pelo botão/Enter. */
export function useBuscaPorNomeSubmetida(termoSubmetido: string | null, page = 1) {
  const termoLimpo = (termoSubmetido ?? '').trim();

  return useQuery<RespostaBuscaTmdb, Error>({
    queryKey: ['busca-submetida', termoLimpo, page],
    queryFn: () =>
      chamarFuncao<RequisicaoBuscaTmdb, RespostaBuscaTmdb>('tmdb', {
        action: 'search',
        query: termoLimpo,
        filter: 'all',
        page,
      }),
    enabled: termoBuscaValido(termoLimpo),
    staleTime: TEMPO_CACHE_BUSCA_MS,
  });
}

/** Executa busca com filtros (`discover` / `person/popular`) somente após clique em Buscar. */
export function useBuscaComFiltros(parametrosAtivos: ParametrosBuscaFiltros | null) {
  const page = parametrosAtivos?.page ?? 1;
  const generosIds = parametrosAtivos?.generosIds ?? [];
  const generosExcluidosIds = parametrosAtivos?.generosExcluidosIds ?? [];
  const { movieGenreIds, tvGenreIds, withoutGenreIds } =
    obterIdsTmdbPorGeneros(generosIds);
  const { withoutMovieGenreIds, withoutTvGenreIds } = obterIdsTmdbExcluidos(
    generosIds,
    generosExcluidosIds,
  );
  const generosChave = [...generosIds].sort().join(',');
  const excluidosChave = [...generosExcluidosIds].sort().join(',');
  const streamingsOrdenados = [...(parametrosAtivos?.streamingIds ?? [])].sort(
    (a, b) => a - b,
  );
  const streamingsChave = streamingsOrdenados.join(',');
  const dateFrom = parametrosAtivos?.dateFrom?.trim() || undefined;
  const dateTo = parametrosAtivos?.dateTo?.trim() || undefined;
  const sortBy = mapearOrdenacaoApi(
    parametrosAtivos?.ordenacao,
    parametrosAtivos?.melhoresAvaliados,
  );
  const releaseStatus = mapearSituacaoApi(parametrosAtivos?.situacao);
  const ratingFilter = mapearNotaPublicaApi(parametrosAtivos?.notaPublica);
  const tvStatus = mapearStatusSerieApi(parametrosAtivos?.statusSerie);
  const idioma =
    parametrosAtivos?.idioma && parametrosAtivos.idioma !== 'qualquer'
      ? parametrosAtivos.idioma
      : undefined;
  const { runtimeMin, runtimeMax } = resolverIntervaloDuracao(
    parametrosAtivos?.duracaoFilme ?? 'qualquer',
  );
  const genreMode = parametrosAtivos?.modoGeneros === 'any' ? 'any' : undefined;

  return useQuery<RespostaBuscaTmdb, Error>({
    queryKey: [
      'busca-filtros',
      parametrosAtivos?.filter ?? null,
      generosChave,
      excluidosChave,
      genreMode ?? 'all',
      sortBy,
      releaseStatus ?? 'any',
      ratingFilter ?? 'any',
      streamingsChave,
      idioma ?? null,
      runtimeMin ?? null,
      runtimeMax ?? null,
      tvStatus ?? 'any',
      dateFrom ?? null,
      dateTo ?? null,
      page,
    ],
    queryFn: () => {
      if (!parametrosAtivos) {
        return Promise.resolve({ results: [], page: 1, totalPages: 1 });
      }
      return chamarFuncao<RequisicaoDiscoverTmdb, RespostaBuscaTmdb>('tmdb', {
        action: 'discover',
        filter: parametrosAtivos.filter,
        movieGenreIds,
        tvGenreIds,
        withoutGenreIds,
        ...(withoutMovieGenreIds.length > 0 ? { withoutMovieGenreIds } : {}),
        ...(withoutTvGenreIds.length > 0 ? { withoutTvGenreIds } : {}),
        ...(genreMode ? { genreMode } : {}),
        ...(dateFrom ? { dateFrom } : {}),
        ...(dateTo ? { dateTo } : {}),
        topRated: sortBy === 'top_rated',
        sortBy,
        ...(releaseStatus ? { releaseStatus } : {}),
        ...(ratingFilter ? { ratingFilter } : {}),
        ...(streamingsOrdenados.length > 0
          ? { watchProviderIds: streamingsOrdenados }
          : {}),
        ...(idioma ? { originalLanguage: idioma } : {}),
        ...(runtimeMin !== undefined ? { runtimeMin } : {}),
        ...(runtimeMax !== undefined ? { runtimeMax } : {}),
        ...(tvStatus ? { tvStatus } : {}),
        page,
      });
    },
    enabled: parametrosAtivos !== null,
    staleTime: TEMPO_CACHE_BUSCA_MS,
  });
}

/**
 * Faixa "Para você": títulos populares de qualquer gênero favorito, sem os já
 * assistidos ou em Quero assistir. Erro ou nenhum gênero devolvem lista vazia.
 */
export function useParaVoce(estados: MapaEstadosUsuario): ItemBusca[] {
  const { sessao } = useSession();
  const { favoriteGenres } = usePerfil();
  const habilitado = Boolean(sessao?.user?.id) && favoriteGenres.length > 0;

  const opcoes = (page: number, enabled: boolean) => ({
    queryKey: ['para-voce', favoriteGenres, page],
    enabled,
    staleTime: TEMPO_CACHE_PARA_VOCE_MS,
    retry: 0,
    queryFn: () => {
      const ids = obterIdsTmdbPorGeneros(favoriteGenres);
      return chamarFuncao<RequisicaoDiscoverTmdb, RespostaBuscaTmdb>('tmdb', {
        action: 'discover',
        filter: 'all',
        genreMode: 'any',
        ...ids,
        topRated: false,
        page,
      });
    },
  });
  const montar = (resultados: ItemBusca[] = []) =>
    montarFaixaParaVoce(resultados, estados, LIMITE_PARA_VOCE);

  const primeira = useQuery<RespostaBuscaTmdb, Error>(opcoes(1, habilitado));
  const faixa = montar(primeira.data?.results);
  // Tudo já conhecido na primeira página: tenta a segunda uma única vez.
  const segunda = useQuery<RespostaBuscaTmdb, Error>(
    opcoes(2, habilitado && Boolean(primeira.data) && faixa.length === 0),
  );

  if (!habilitado) return [];
  return faixa.length > 0 ? faixa : montar(segunda.data?.results);
}
