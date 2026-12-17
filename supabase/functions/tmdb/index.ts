import { criarClienteAdmin, exigirUsuario } from '../_shared/auth.ts';
import { ErroFuncao, erroResposta, jsonResposta, responderCors } from '../_shared/cors.ts';
import {
  buscarDetalhesMockTmdb,
  buscarDestaquesMockTmdb,
  buscarMockTmdb,
  buscarPessoaMockTmdb,
  type CreditoPessoaTmdb,
  type DetalhesPessoaTmdb,
  type DetalhesTituloTmdb,
  type ElencoItem,
  type ResenhaTmdb,
  type SearchFilter,
  type SearchItem,
  type SearchResponse,
  type TemporadaResumo,
} from '../_shared/mockTmdb.ts';

export { ErroFuncao };
export type {
  CreditoPessoaTmdb,
  DetalhesPessoaTmdb,
  DetalhesTituloTmdb,
  ElencoItem,
  ResenhaTmdb,
  SearchFilter,
  SearchItem,
  SearchResponse,
  TemporadaResumo,
};

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TIMEOUT_MS = 8000;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_ELENCO = 12;
const MAX_RESENHAS = 3;

export type RegistroCacheTitulo = {
  details: unknown;
  fetchedAt: string;
};

export type RepositorioCacheTitulos = {
  buscarPorChave(
    mediaType: 'movie' | 'tv',
    tmdbId: number,
  ): Promise<RegistroCacheTitulo | null>;
  salvar(detalhes: DetalhesTituloTmdb): Promise<void>;
};

const GENEROS_TMDB_PT_BR: Record<number, string> = {
  28: 'Ação',
  12: 'Aventura',
  16: 'Animação',
  35: 'Comédia',
  80: 'Crime',
  99: 'Documentário',
  18: 'Drama',
  10751: 'Família',
  14: 'Fantasia',
  36: 'História',
  27: 'Terror',
  10402: 'Música',
  9648: 'Mistério',
  10749: 'Romance',
  878: 'Ficção científica',
  10770: 'Cinema TV',
  53: 'Thriller',
  10752: 'Guerra',
  37: 'Faroeste',
  10759: 'Ação e Aventura',
  10762: 'Infantil',
  10763: 'Notícias',
  10764: 'Reality',
  10765: 'Sci-Fi & Fantasia',
  10766: 'Novela',
  10767: 'Talk Show',
  10768: 'Guerra e Política',
};

const DEPARTAMENTOS_PT_BR: Record<string, string> = {
  Acting: 'Ator',
  Directing: 'Direção',
  Writing: 'Roteiro',
  Production: 'Produção',
  Sound: 'Som',
  Camera: 'Fotografia',
  Editing: 'Montagem',
  Art: 'Arte',
  'Costume & Make-Up': 'Figurino e Maquiagem',
  'Visual Effects': 'Efeitos Visuais',
  Creator: 'Criação',
};

const FUNCOES_EQUIPE_PT_BR: Record<string, string> = {
  Director: 'Direção',
  Writer: 'Roteiro',
  Screenplay: 'Roteiro',
  Producer: 'Produção',
  'Executive Producer': 'Produção executiva',
  Creator: 'Criação',
};

type TmdbKnownForRaw = {
  adult?: boolean;
  title?: string;
  original_title?: string;
  name?: string;
  original_name?: string;
  overview?: string;
};

type TmdbSearchRawItem = {
  adult?: boolean;
  media_type?: string;
  id: number;
  title?: string;
  original_title?: string;
  name?: string;
  original_name?: string;
  overview?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path?: string | null;
  profile_path?: string | null;
  genre_ids?: number[];
  known_for_department?: string;
  known_for?: TmdbKnownForRaw[];
  vote_average?: number;
  vote_count?: number;
};

type TmdbSearchRawResponse = {
  page?: number;
  total_pages?: number;
  results?: TmdbSearchRawItem[];
};

type TmdbGeneroRaw = {
  id?: number;
  name?: string;
};

type TmdbCastRaw = {
  id: number;
  adult?: boolean;
  name?: string;
  character?: string;
  profile_path?: string | null;
};

type TmdbCrewRaw = {
  job?: string;
  name?: string;
};

type TmdbCreatorRaw = {
  id?: number;
  name?: string;
};

type TmdbSeasonRaw = {
  season_number: number;
  name?: string;
  air_date?: string;
  episode_count?: number;
};

type TmdbReviewRaw = {
  id: string;
  author?: string;
  author_details?: {
    username?: string;
    rating?: number | null;
  };
  content?: string;
  created_at?: string;
  iso_639_1?: string;
};

type TmdbTranslationRaw = {
  iso_639_1?: string;
  data?: {
    overview?: string;
    biography?: string;
  };
};

type TmdbPersonCreditRaw = {
  adult?: boolean;
  media_type?: string;
  id?: number;
  title?: string;
  original_title?: string;
  name?: string;
  original_name?: string;
  release_date?: string;
  first_air_date?: string;
  character?: string;
  job?: string;
  poster_path?: string | null;
  popularity?: number;
  vote_count?: number;
  genre_ids?: number[];
  order?: number;
  episode_count?: number;
};

type TmdbPessoaDetalhesRaw = {
  id?: number;
  adult?: boolean;
  name?: string;
  gender?: number;
  known_for_department?: string;
  birthday?: string | null;
  place_of_birth?: string | null;
  profile_path?: string | null;
  biography?: string | null;
  combined_credits?: {
    cast?: TmdbPersonCreditRaw[];
    crew?: TmdbPersonCreditRaw[];
  };
  translations?: {
    translations?: TmdbTranslationRaw[];
  };
};

type TmdbTituloDetalhesRaw = {
  id?: number;
  adult?: boolean;
  imdb_id?: string | null;
  title?: string;
  original_title?: string;
  name?: string;
  original_name?: string;
  release_date?: string;
  first_air_date?: string;
  last_air_date?: string;
  status?: string;
  in_production?: boolean;
  runtime?: number | null;
  episode_run_time?: number[];
  number_of_seasons?: number | null;
  genres?: TmdbGeneroRaw[];
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number | null;
  vote_count?: number;
  overview?: string | null;
  created_by?: TmdbCreatorRaw[];
  external_ids?: {
    imdb_id?: string | null;
  };
  credits?: {
    cast?: TmdbCastRaw[];
    crew?: TmdbCrewRaw[];
  };
  seasons?: TmdbSeasonRaw[];
  reviews?: {
    results?: TmdbReviewRaw[];
  };
  translations?: {
    translations?: TmdbTranslationRaw[];
  };
};

function extrairAno(data?: string): number | null {
  if (!data || data.length < 4) return null;
  const ano = Number.parseInt(data.slice(0, 4), 10);
  return Number.isFinite(ano) ? ano : null;
}

const PADRAO_CONTEUDO_ADULTO =
  /\b(porn\w*|xxx|hentai|hardcore|softcore|brazzers|playboy|penthouse|onlyfans|av\s*idol|adult\s*(film|movie|video|actress|actor|star|entertainment)|erotic\w*|erotismo|pornograf\w*)\b|18금|19금|섹스|젖가슴|불륜|창녀|색녀|섹시한|에로|야동|성인영화|성인물|성인\s*배우|アダルト|AV女優|エロ|無修正/i;

/** Verifica se o texto possui ao menos uma letra do alfabeto latino (português/inglês/etc.). */
export function temTextoLatino(texto?: string | null): boolean {
  return typeof texto === 'string' && /[A-Za-zÀ-ÖØ-öø-ÿ]/.test(texto);
}

function textoIndicaConteudoAdulto(...textos: Array<string | null | undefined>): boolean {
  return textos.some((t) => typeof t === 'string' && PADRAO_CONTEUDO_ADULTO.test(t));
}

/** Identifica se um título (filme/série) deve ser bloqueado por conteúdo adulto/pornográfico. */
export function ehConteudoAdultoTitulo(item: {
  adult?: boolean;
  title?: string | null;
  original_title?: string | null;
  name?: string | null;
  original_name?: string | null;
  overview?: string | null;
}): boolean {
  if (item.adult === true) {
    return true;
  }
  return textoIndicaConteudoAdulto(
    item.title,
    item.original_title,
    item.name,
    item.original_name,
    item.overview,
  );
}

/** Identifica se uma pessoa deve ser bloqueada por atuação/conteúdo pornográfico adulto. */
export function ehPessoaAdulta(item: {
  adult?: boolean;
  name?: string | null;
  biography?: string | null;
  known_for?: TmdbKnownForRaw[];
}): boolean {
  if (item.adult === true) {
    return true;
  }
  if (textoIndicaConteudoAdulto(item.name, item.biography)) {
    return true;
  }
  if (Array.isArray(item.known_for) && item.known_for.some((obra) => ehConteudoAdultoTitulo(obra))) {
    return true;
  }
  return false;
}

function mapearGeneros(ids?: number[]): string[] {
  if (!Array.isArray(ids)) return [];
  return ids
    .map((id) => GENEROS_TMDB_PT_BR[id])
    .filter((nome): nome is string => Boolean(nome));
}

function mapearDepartamento(departamento?: string, genero?: number): string {
  if (!departamento) return 'Artista';
  if (departamento === 'Acting') {
    return genero === 1 ? 'Atriz' : 'Ator';
  }
  return DEPARTAMENTOS_PT_BR[departamento] ?? departamento;
}

function mapearFuncaoEquipe(funcao?: string): string {
  if (!funcao) return 'Equipe';
  return FUNCOES_EQUIPE_PT_BR[funcao] ?? DEPARTAMENTOS_PT_BR[funcao] ?? funcao;
}

function mapearCreditoPessoa(
  raw: TmdbPersonCreditRaw,
  papel: string,
  creditType: 'cast' | 'crew',
): CreditoPessoaTmdb | null {
  if (raw.media_type !== 'movie' && raw.media_type !== 'tv') {
    return null;
  }
  if (typeof raw.id !== 'number' || !Number.isSafeInteger(raw.id) || raw.id <= 0) {
    return null;
  }

  const title =
    raw.media_type === 'movie'
      ? (raw.title ?? raw.original_title ?? '').trim()
      : (raw.name ?? raw.original_name ?? '').trim();

  if (!title || !temTextoLatino(title)) {
    return null;
  }

  const dataBase = raw.media_type === 'movie' ? raw.release_date : raw.first_air_date;
  const voteCount =
    typeof raw.vote_count === 'number' && Number.isFinite(raw.vote_count) && raw.vote_count >= 0
      ? Math.round(raw.vote_count)
      : 0;
  const genreIds = Array.isArray(raw.genre_ids)
    ? raw.genre_ids.filter((id): id is number => typeof id === 'number' && Number.isFinite(id))
    : [];
  const order =
    typeof raw.order === 'number' && Number.isFinite(raw.order) ? raw.order : null;
  const episodeCount =
    typeof raw.episode_count === 'number' && Number.isFinite(raw.episode_count)
      ? raw.episode_count
      : null;

  return {
    mediaType: raw.media_type,
    tmdbId: raw.id,
    title,
    year: extrairAno(dataBase),
    role: papel.trim(),
    posterPath: raw.poster_path ?? null,
    popularity:
      typeof raw.popularity === 'number' && Number.isFinite(raw.popularity)
        ? raw.popularity
        : 0,
    voteCount,
    genreIds,
    order,
    episodeCount,
    creditType,
  };
}

function mapearItemTmdb(raw: TmdbSearchRawItem, filter: SearchFilter): SearchItem | null {
  const kind = filter === 'all' ? raw.media_type : filter;
  if (kind !== 'movie' && kind !== 'tv' && kind !== 'person') {
    return null;
  }

  if (kind === 'person') {
    const nomePessoa = raw.name ?? raw.original_name ?? '';
    if (ehPessoaAdulta(raw) || !temTextoLatino(nomePessoa)) {
      return null;
    }

    const brutosKnownFor = Array.isArray(raw.known_for) ? raw.known_for : [];
    if (
      brutosKnownFor.length > 0 &&
      !brutosKnownFor.some((obra) => temTextoLatino(obra.title ?? obra.name))
    ) {
      return null;
    }

    const knownFor = brutosKnownFor
      .map((obra) => obra.title ?? obra.name ?? '')
      .filter((titulo) => temTextoLatino(titulo))
      .slice(0, 2);

    return {
      kind: 'person',
      id: raw.id,
      title: nomePessoa,
      year: null,
      posterOrProfilePath: raw.profile_path ?? null,
      knownForDepartment: mapearDepartamento(raw.known_for_department),
      genresOrKnownFor: knownFor,
    };
  }

  const tituloObra =
    kind === 'movie'
      ? (raw.title ?? raw.original_title ?? '')
      : (raw.name ?? raw.original_name ?? '');

  if (ehConteudoAdultoTitulo(raw) || !temTextoLatino(tituloObra)) {
    return null;
  }

  if (kind === 'movie') {
    return {
      kind: 'movie',
      id: raw.id,
      title: tituloObra,
      year: extrairAno(raw.release_date),
      posterOrProfilePath: raw.poster_path ?? null,
      genresOrKnownFor: mapearGeneros(raw.genre_ids),
    };
  }

  return {
    kind: 'tv',
    id: raw.id,
    title: tituloObra,
    year: extrairAno(raw.first_air_date),
    posterOrProfilePath: raw.poster_path ?? null,
    genresOrKnownFor: mapearGeneros(raw.genre_ids),
  };
}

function validarFiltro(filter?: string): SearchFilter {
  if (filter === undefined) return 'all';
  if (filter === 'all' || filter === 'movie' || filter === 'tv' || filter === 'person') {
    return filter;
  }
  throw new ErroFuncao('invalid_filter', 400);
}

function resolverEndpoint(filter: SearchFilter): string {
  switch (filter) {
    case 'movie':
      return '/search/movie';
    case 'tv':
      return '/search/tv';
    case 'person':
      return '/search/person';
    case 'all':
    default:
      return '/search/multi';
  }
}

function resolverCredenciaisTmdb(opcoes?: { token?: string; allowMock?: boolean }) {
  const token =
    opcoes?.token !== undefined ? opcoes.token : (Deno.env.get('TMDB_READ_TOKEN') ?? '');
  const allowMock =
    opcoes?.allowMock !== undefined
      ? opcoes.allowMock
      : Deno.env.get('ALLOW_MOCK_FALLBACK') === 'true';
  return { token, allowMock };
}

async function buscarJsonTmdb<T>(
  url: string,
  token: string,
  fetchFn: typeof fetch,
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const resposta = await fetchFn(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token.trim()}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });

    if (!resposta.ok) {
      if (resposta.status === 429) {
        throw new ErroFuncao('tmdb_rate_limited', 429);
      }
      if (resposta.status === 401 || resposta.status === 403) {
        throw new ErroFuncao('tmdb_unauthorized', 502);
      }
      if (resposta.status === 404) {
        throw new ErroFuncao('title_not_found', 404);
      }
      throw new ErroFuncao('tmdb_upstream_error', 502);
    }

    return (await resposta.json()) as T;
  } catch (err) {
    if (err instanceof ErroFuncao) {
      throw err;
    }
    if ((err instanceof DOMException || err instanceof Error) && err.name === 'AbortError') {
      throw new ErroFuncao('tmdb_timeout', 504);
    }
    if (err instanceof SyntaxError) {
      throw new ErroFuncao('tmdb_upstream_error', 502);
    }
    throw new ErroFuncao('tmdb_network_error', 502);
  } finally {
    clearTimeout(timeoutId);
  }
}

function criarRepoCachePadrao(): RepositorioCacheTitulos | null {
  const url = Deno.env.get('SUPABASE_URL')?.trim() ?? '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim() ?? '';
  if (!url || !serviceRoleKey) {
    return null;
  }

  const adminClient = criarClienteAdmin();
  return {
    async buscarPorChave(mediaType, tmdbId) {
      const { data, error } = await adminClient
        .from('titles')
        .select('details, fetched_at')
        .eq('media_type', mediaType)
        .eq('tmdb_id', tmdbId)
        .maybeSingle();

      if (error) {
        console.error('Erro ao consultar cache de titles:', error);
        return null;
      }
      if (!data) {
        return null;
      }
      return {
        details: data.details,
        fetchedAt: String(data.fetched_at),
      };
    },
    async salvar(detalhes) {
      const { error } = await adminClient.from('titles').upsert(
        {
          media_type: detalhes.mediaType,
          tmdb_id: detalhes.tmdbId,
          imdb_id: detalhes.imdbId,
          title: detalhes.title,
          year: detalhes.year,
          poster_path: detalhes.posterPath,
          tmdb_vote_average: detalhes.tmdbVoteAverage,
          season_count: detalhes.seasonCount,
          details: detalhes,
          fetched_at: new Date().toISOString(),
        },
        { onConflict: 'media_type,tmdb_id' },
      );

      if (error) {
        console.error('Erro ao gravar cache em titles:', error);
      }
    },
  };
}

function ehDetalhesTituloTmdbValido(valor: unknown): valor is DetalhesTituloTmdb {
  if (!valor || typeof valor !== 'object') return false;
  const v = valor as Record<string, unknown>;
  return (
    (v.mediaType === 'movie' || v.mediaType === 'tv') &&
    typeof v.tmdbId === 'number' &&
    (v.imdbId === null || typeof v.imdbId === 'string') &&
    typeof v.title === 'string' &&
    typeof v.overview === 'string' &&
    typeof v.overviewNeedsTranslation === 'boolean' &&
    Array.isArray(v.genres) &&
    Array.isArray(v.cast) &&
    Array.isArray(v.seasons) &&
    Array.isArray(v.reviews)
  );
}

function cacheEstaFresco(fetchedAt: string, agoraMs = Date.now()): boolean {
  const timestamp = Date.parse(fetchedAt);
  return Number.isFinite(timestamp) && agoraMs - timestamp < CACHE_TTL_MS;
}

async function lerCacheComSeguranca(
  repoCache: RepositorioCacheTitulos,
  mediaType: 'movie' | 'tv',
  tmdbId: number,
): Promise<DetalhesTituloTmdb | null> {
  try {
    const registro = await repoCache.buscarPorChave(mediaType, tmdbId);
    if (!registro || !cacheEstaFresco(registro.fetchedAt)) {
      return null;
    }
    return ehDetalhesTituloTmdbValido(registro.details) ? registro.details : null;
  } catch (err) {
    console.error('Falha inesperada ao ler cache de titles:', err);
    return null;
  }
}

async function salvarCacheComSeguranca(
  repoCache: RepositorioCacheTitulos,
  detalhes: DetalhesTituloTmdb,
): Promise<void> {
  try {
    await repoCache.salvar(detalhes);
  } catch (err) {
    console.error('Falha inesperada ao salvar cache em titles:', err);
  }
}

function mapearDetalhesTituloTmdb(
  raw: TmdbTituloDetalhesRaw,
  mediaType: 'movie' | 'tv',
  tmdbId: number,
): DetalhesTituloTmdb {
  const rawImdb = raw.external_ids?.imdb_id ?? raw.imdb_id;
  const imdbId = typeof rawImdb === 'string' && rawImdb.trim().length > 0 ? rawImdb.trim() : null;

  const title =
    mediaType === 'movie'
      ? (raw.title ?? raw.original_title ?? '')
      : (raw.name ?? raw.original_name ?? '');

  const year =
    mediaType === 'movie' ? extrairAno(raw.release_date) : extrairAno(raw.first_air_date);

  const serieEncerrada =
    raw.status === 'Ended' || raw.status === 'Canceled' || raw.in_production === false;
  const endYear = mediaType === 'tv' && serieEncerrada ? extrairAno(raw.last_air_date) : null;

  const runtimeMinutes =
    mediaType === 'movie'
      ? typeof raw.runtime === 'number' && raw.runtime > 0
        ? Math.round(raw.runtime)
        : null
      : Array.isArray(raw.episode_run_time) &&
          typeof raw.episode_run_time[0] === 'number' &&
          raw.episode_run_time[0] > 0
        ? Math.round(raw.episode_run_time[0])
        : null;

  const directorOrCreator =
    mediaType === 'movie'
      ? (raw.credits?.crew?.find((m) => m.job === 'Director')?.name?.trim() || null)
      : (raw.created_by?.[0]?.name?.trim() || null);

  const genres = Array.isArray(raw.genres)
    ? raw.genres
        .map((g) => (typeof g.name === 'string' ? g.name.trim() : ''))
        .filter((n) => n.length > 0)
    : [];

  const tmdbVoteAverage =
    typeof raw.vote_average === 'number' && Number.isFinite(raw.vote_average)
      ? raw.vote_average > 0 || (typeof raw.vote_count === 'number' && raw.vote_count > 0)
        ? Math.round(raw.vote_average * 10) / 10
        : null
      : null;

  let overview = typeof raw.overview === 'string' ? raw.overview.trim() : '';
  let overviewNeedsTranslation = false;

  if (!overview) {
    const traducaoEn = raw.translations?.translations?.find(
      (t) =>
        t.iso_639_1 === 'en' &&
        typeof t.data?.overview === 'string' &&
        t.data.overview.trim().length > 0,
    );
    if (traducaoEn?.data?.overview) {
      overview = traducaoEn.data.overview.trim();
      overviewNeedsTranslation = true;
    }
  }

  const cast: ElencoItem[] = Array.isArray(raw.credits?.cast)
    ? raw.credits.cast
        .filter(
          (pessoa) =>
            pessoa.adult !== true &&
            !textoIndicaConteudoAdulto(pessoa.name) &&
            temTextoLatino(pessoa.name),
        )
        .slice(0, MAX_ELENCO)
        .map((pessoa) => ({
          id: pessoa.id,
          name: pessoa.name ?? '',
          character: pessoa.character ?? '',
          profilePath: pessoa.profile_path ?? null,
        }))
    : [];

  const seasons: TemporadaResumo[] =
    mediaType === 'tv' && Array.isArray(raw.seasons)
      ? raw.seasons
          .filter((s) => typeof s.season_number === 'number' && s.season_number !== 0)
          .sort((a, b) => a.season_number - b.season_number)
          .map((s) => ({
            seasonNumber: s.season_number,
            name: s.name ?? `Temporada ${s.season_number}`,
            year: extrairAno(s.air_date),
            episodeCount: typeof s.episode_count === 'number' ? s.episode_count : 0,
          }))
      : [];

  const seasonCount =
    mediaType === 'tv'
      ? typeof raw.number_of_seasons === 'number'
        ? raw.number_of_seasons
        : seasons.length
      : null;

  const reviews: ResenhaTmdb[] = Array.isArray(raw.reviews?.results)
    ? [...raw.reviews.results]
        .filter((r) => typeof r.content === 'string' && r.content.trim().length > 0)
        .sort((a, b) => (Date.parse(b.created_at ?? '') || 0) - (Date.parse(a.created_at ?? '') || 0))
        .slice(0, MAX_RESENHAS)
        .map((r) => ({
          id: String(r.id),
          author: r.author ?? r.author_details?.username ?? 'Autor',
          rating: typeof r.author_details?.rating === 'number' ? r.author_details.rating : null,
          content: r.content?.trim() ?? '',
          createdAt: r.created_at ?? '',
          needsTranslation: r.iso_639_1 !== 'pt',
        }))
    : [];

  return {
    mediaType,
    tmdbId: typeof raw.id === 'number' ? raw.id : tmdbId,
    imdbId,
    title,
    year,
    endYear,
    runtimeMinutes,
    seasonCount,
    directorOrCreator,
    genres,
    posterPath: raw.poster_path ?? null,
    backdropPath: raw.backdrop_path ?? null,
    tmdbVoteAverage,
    overview,
    overviewNeedsTranslation,
    cast,
    seasons,
    reviews,
  };
}

/**
 * Executa busca de filmes, séries e pessoas no TMDB (ou no catálogo mock quando
 * `TMDB_READ_TOKEN` está ausente e `allowMock` está habilitado).
 */
export async function buscarNoTmdb(
  params: { query: string; filter?: SearchFilter; page?: number },
  opcoes?: { token?: string; allowMock?: boolean; fetchImpl?: typeof fetch },
): Promise<SearchResponse> {
  const queryLimpa = typeof params.query === 'string' ? params.query.trim() : '';
  if (queryLimpa.length < 2) {
    throw new ErroFuncao('invalid_query', 400);
  }

  const filter = validarFiltro(params.filter);
  const page =
    typeof params.page === 'number' && Number.isInteger(params.page) && params.page >= 1
      ? params.page
      : 1;

  const { token, allowMock } = resolverCredenciaisTmdb(opcoes);

  if (!token.trim()) {
    if (allowMock) {
      return buscarMockTmdb(queryLimpa, filter, page);
    }
    throw new ErroFuncao('missing_api_key', 503);
  }

  const endpoint = resolverEndpoint(filter);
  const url =
    `${TMDB_BASE_URL}${endpoint}?query=${encodeURIComponent(queryLimpa)}` +
    `&language=pt-BR&page=${page}&include_adult=false`;

  const payload = await buscarJsonTmdb<TmdbSearchRawResponse>(
    url,
    token,
    opcoes?.fetchImpl ?? fetch,
  );
  const results = (payload.results ?? [])
    .map((item) => mapearItemTmdb(item, filter))
    .filter((item): item is SearchItem => item !== null);

  return {
    results,
    page: typeof payload.page === 'number' ? payload.page : page,
    totalPages: typeof payload.total_pages === 'number' ? payload.total_pages : 1,
  };
}

/**
 * Busca os detalhes completos de um filme ou série no cache de 24h (`titles`)
 * ou no TMDB (com fallback mock quando habilitado e upsert em `titles`).
 */
export async function buscarDetalhesTitulo(
  params: { mediaType: 'movie' | 'tv'; tmdbId: number },
  opcoes?: {
    token?: string;
    allowMock?: boolean;
    fetchImpl?: typeof fetch;
    repoCache?: RepositorioCacheTitulos | null;
  },
): Promise<DetalhesTituloTmdb> {
  if (params.mediaType !== 'movie' && params.mediaType !== 'tv') {
    throw new ErroFuncao('invalid_media_type', 400);
  }
  if (
    typeof params.tmdbId !== 'number' ||
    !Number.isInteger(params.tmdbId) ||
    params.tmdbId <= 0
  ) {
    throw new ErroFuncao('invalid_tmdb_id', 400);
  }

  const { token, allowMock } = resolverCredenciaisTmdb(opcoes);
  const repoCache =
    opcoes?.repoCache !== undefined ? opcoes.repoCache : criarRepoCachePadrao();

  if (!token.trim()) {
    if (!allowMock) {
      throw new ErroFuncao('missing_api_key', 503);
    }
    const mockDetalhes = buscarDetalhesMockTmdb(params.mediaType, params.tmdbId);
    if (!mockDetalhes) {
      throw new ErroFuncao('title_not_found', 404);
    }
    if (repoCache) {
      await salvarCacheComSeguranca(repoCache, mockDetalhes);
    }
    return mockDetalhes;
  }

  if (repoCache) {
    const emCache = await lerCacheComSeguranca(repoCache, params.mediaType, params.tmdbId);
    if (emCache) {
      if (ehConteudoAdultoTitulo(emCache)) {
        throw new ErroFuncao('title_not_found', 404);
      }
      return emCache;
    }
  }

  const url =
    `${TMDB_BASE_URL}/${params.mediaType}/${params.tmdbId}` +
    `?language=pt-BR&append_to_response=credits,external_ids,reviews,translations`;

  const raw = await buscarJsonTmdb<TmdbTituloDetalhesRaw>(
    url,
    token,
    opcoes?.fetchImpl ?? fetch,
  );
  if (ehConteudoAdultoTitulo(raw) || !temTextoLatino(raw.title ?? raw.original_title ?? raw.name ?? raw.original_name)) {
    throw new ErroFuncao('title_not_found', 404);
  }
  const detalhes = mapearDetalhesTituloTmdb(raw, params.mediaType, params.tmdbId);

  if (repoCache) {
    await salvarCacheComSeguranca(repoCache, detalhes);
  }

  return detalhes;
}

const MAX_LANCAMENTOS_SEMANA = 10;

export type RespostaLancamentosSemana = {
  filmes: SearchItem[];
  series: SearchItem[];
  maisBemAvaliados: SearchItem[];
  pessoas: SearchItem[];
  isMock?: boolean;
};

/**
 * Busca 10 lançamentos de filmes, 10 lançamentos de séries e 10 mais bem avaliados
 * da semana no TMDB em paralelo.
 */
export async function buscarLancamentosSemana(opcoes?: {
  token?: string;
  allowMock?: boolean;
  fetchImpl?: typeof fetch;
}): Promise<RespostaLancamentosSemana> {
  const { token, allowMock } = resolverCredenciaisTmdb(opcoes);

  if (!token.trim()) {
    if (allowMock) {
      return {
        ...buscarDestaquesMockTmdb(),
        isMock: true,
      };
    }
    throw new ErroFuncao('missing_api_key', 503);
  }

  const fetchFn = opcoes?.fetchImpl ?? fetch;
  const [rawFilmes, rawSeries, rawTrending, rawPessoas] = await Promise.all([
    buscarJsonTmdb<TmdbSearchRawResponse>(
      `${TMDB_BASE_URL}/movie/now_playing?language=pt-BR&region=BR&page=1&include_adult=false`,
      token,
      fetchFn,
    ),
    buscarJsonTmdb<TmdbSearchRawResponse>(
      `${TMDB_BASE_URL}/tv/on_the_air?language=pt-BR&page=1&include_adult=false`,
      token,
      fetchFn,
    ),
    buscarJsonTmdb<TmdbSearchRawResponse>(
      `${TMDB_BASE_URL}/trending/all/week?language=pt-BR&include_adult=false`,
      token,
      fetchFn,
    ),
    buscarJsonTmdb<TmdbSearchRawResponse>(
      `${TMDB_BASE_URL}/trending/person/week?language=pt-BR&include_adult=false`,
      token,
      fetchFn,
    ),
  ]);

  const filmes = (rawFilmes.results ?? [])
    .map((item) => mapearItemTmdb(item, 'movie'))
    .filter((item): item is SearchItem => item !== null)
    .slice(0, MAX_LANCAMENTOS_SEMANA);

  const series = (rawSeries.results ?? [])
    .map((item) => mapearItemTmdb(item, 'tv'))
    .filter((item): item is SearchItem => item !== null)
    .slice(0, MAX_LANCAMENTOS_SEMANA);

  const maisBemAvaliados = [...(rawTrending.results ?? [])]
    .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
    .sort((a, b) => {
      const diffNota = (b.vote_average ?? 0) - (a.vote_average ?? 0);
      if (diffNota !== 0) return diffNota;
      return (b.vote_count ?? 0) - (a.vote_count ?? 0);
    })
    .map((item) => mapearItemTmdb(item, 'all'))
    .filter((item): item is SearchItem => item !== null)
    .slice(0, MAX_LANCAMENTOS_SEMANA);

  const pessoas = (rawPessoas.results ?? [])
    .map((item) => mapearItemTmdb(item, 'person'))
    .filter((item): item is SearchItem => item !== null)
    .slice(0, MAX_LANCAMENTOS_SEMANA);

  return { filmes, series, maisBemAvaliados, pessoas };
}

/**
 * Busca dados biográficos e créditos combinados (filmes e séries) de uma pessoa no TMDB,
 * com fallback automático da biografia para inglês e suporte a fixtures mockadas.
 */
export async function buscarDetalhesPessoa(
  params: { personId: number },
  opcoes?: { token?: string; allowMock?: boolean; fetchImpl?: typeof fetch },
): Promise<DetalhesPessoaTmdb> {
  if (!Number.isSafeInteger(params.personId) || params.personId <= 0) {
    throw new ErroFuncao('invalid_person_id', 400);
  }

  const { token, allowMock } = resolverCredenciaisTmdb(opcoes);
  if (!token) {
    if (allowMock) {
      const mock = buscarPessoaMockTmdb(params.personId);
      if (!mock) {
        throw new ErroFuncao('not_found', 404);
      }
      return mock;
    }
    throw new ErroFuncao('missing_api_key', 503);
  }

  const fetchFn = opcoes?.fetchImpl ?? fetch;
  const url = `${TMDB_BASE_URL}/person/${params.personId}?language=pt-BR&append_to_response=combined_credits,translations`;

  let raw: TmdbPessoaDetalhesRaw;
  try {
    raw = await buscarJsonTmdb<TmdbPessoaDetalhesRaw>(url, token, fetchFn);
  } catch (err) {
    if (err instanceof ErroFuncao && err.status === 404) {
      throw new ErroFuncao('not_found', 404);
    }
    throw err;
  }

  let biography = typeof raw.biography === 'string' ? raw.biography.trim() : '';
  let biographyNeedsTranslation = false;

  if (!biography) {
    const traducaoEn = raw.translations?.translations?.find(
      (t) =>
        t.iso_639_1 === 'en' &&
        typeof t.data?.biography === 'string' &&
        t.data.biography.trim().length > 0,
    );
    if (traducaoEn?.data?.biography) {
      biography = traducaoEn.data.biography.trim();
      biographyNeedsTranslation = true;
    }
  }

  if (ehPessoaAdulta(raw) || !temTextoLatino(raw.name)) {
    throw new ErroFuncao('not_found', 404);
  }

  const brutosElenco = Array.isArray(raw.combined_credits?.cast)
    ? raw.combined_credits.cast
    : [];
  const brutosEquipe = Array.isArray(raw.combined_credits?.crew)
    ? raw.combined_credits.crew
    : [];
  const todosBrutos = [...brutosElenco, ...brutosEquipe];
  const totalAdultos = todosBrutos.filter((c) => ehConteudoAdultoTitulo(c)).length;

  if (
    todosBrutos.length > 0 &&
    (totalAdultos === todosBrutos.length ||
      (totalAdultos >= 2 && totalAdultos / todosBrutos.length >= 0.5))
  ) {
    throw new ErroFuncao('not_found', 404);
  }

  const creditosElenco = brutosElenco
    .filter((c) => !ehConteudoAdultoTitulo(c))
    .map((c) => mapearCreditoPessoa(c, c.character ?? '', 'cast'))
    .filter((c): c is CreditoPessoaTmdb => c !== null);

  const creditosEquipe = brutosEquipe
    .filter((c) => !ehConteudoAdultoTitulo(c))
    .map((c) => mapearCreditoPessoa(c, mapearFuncaoEquipe(c.job), 'crew'))
    .filter((c): c is CreditoPessoaTmdb => c !== null);

  return {
    id: typeof raw.id === 'number' ? raw.id : params.personId,
    name: raw.name?.trim() || 'Pessoa',
    department: mapearDepartamento(raw.known_for_department, raw.gender),
    birthday: typeof raw.birthday === 'string' && raw.birthday.trim() ? raw.birthday.trim() : null,
    placeOfBirth:
      typeof raw.place_of_birth === 'string' && raw.place_of_birth.trim()
        ? raw.place_of_birth.trim()
        : null,
    profilePath: raw.profile_path ?? null,
    biography,
    biographyNeedsTranslation,
    credits: [...creditosElenco, ...creditosEquipe],
  };
}

/**
 * Handler HTTP principal da Edge Function `tmdb`.
 */
export async function handler(req: Request): Promise<Response> {
  const cors = responderCors(req);
  if (cors) return cors;

  if (req.method !== 'POST') {
    return erroResposta('method_not_allowed', 405);
  }

  try {
    await exigirUsuario(req);

    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      throw new ErroFuncao('invalid_json', 400);
    }

    if (body?.action === 'search') {
      const resultado = await buscarNoTmdb({
        query: typeof body.query === 'string' ? body.query : '',
        filter: typeof body.filter === 'string' ? (body.filter as SearchFilter) : undefined,
        page: typeof body.page === 'number' ? body.page : undefined,
      });
      return jsonResposta(resultado, 200);
    }

    if (body?.action === 'title') {
      const resultado = await buscarDetalhesTitulo({
        mediaType: body.mediaType as 'movie' | 'tv',
        tmdbId: typeof body.tmdbId === 'number' ? body.tmdbId : Number.NaN,
      });
      return jsonResposta(resultado, 200);
    }

    if (body?.action === 'trending') {
      const resultado = await buscarLancamentosSemana();
      return jsonResposta(resultado, 200);
    }

    if (body?.action === 'person') {
      const resultado = await buscarDetalhesPessoa({
        personId: typeof body.personId === 'number' ? body.personId : Number.NaN,
      });
      return jsonResposta(resultado, 200);
    }

    throw new ErroFuncao('unsupported_action', 400);
  } catch (err) {
    if (err instanceof ErroFuncao) {
      return erroResposta(err.code, err.status);
    }
    console.error('Erro inesperado na Edge Function tmdb:', err);
    return erroResposta('internal_error', 500);
  }
}

if (import.meta.main) {
  Deno.serve(handler);
}
