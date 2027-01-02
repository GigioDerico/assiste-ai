import { criarClienteAdmin, exigirUsuario } from '../_shared/auth.ts';
import {
  ErroFuncao,
  erroResposta,
  jsonResposta,
  responderCors,
} from '../_shared/cors.ts';
import {
  buscarDetalhesMockTmdb,
  buscarDestaquesMockTmdb,
  buscarMockTmdb,
  buscarPessoaMockTmdb,
  type CreditoPessoaTmdb,
  type DetalhesPessoaTmdb,
  type DetalhesTituloTmdb,
  type ElencoItem,
  type OndeAssistirBrasil,
  type ProvedorStreaming,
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
  OndeAssistirBrasil,
  ProvedorStreaming,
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
  53: 'Suspense',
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
  popularity?: number;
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
  release_dates?: {
    results?: {
      iso_3166_1?: string;
      release_dates?: {
        type?: number;
        release_date?: string;
      }[];
    }[];
  };
  'watch/providers'?: {
    results?: {
      BR?: {
        link?: string;
        flatrate?: {
          provider_id?: number;
          provider_name?: string;
          logo_path?: string | null;
          display_priority?: number;
        }[];
        rent?: {
          provider_id?: number;
          provider_name?: string;
          logo_path?: string | null;
          display_priority?: number;
        }[];
        buy?: {
          provider_id?: number;
          provider_name?: string;
          logo_path?: string | null;
          display_priority?: number;
        }[];
      };
    };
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
  release_dates?: {
    results?: {
      iso_3166_1?: string;
      release_dates?: {
        type?: number;
        release_date?: string;
      }[];
    }[];
  };
  'watch/providers'?: {
    results?: {
      BR?: {
        link?: string;
        flatrate?: {
          provider_id?: number;
          provider_name?: string;
          logo_path?: string | null;
          display_priority?: number;
        }[];
        rent?: {
          provider_id?: number;
          provider_name?: string;
          logo_path?: string | null;
          display_priority?: number;
        }[];
        buy?: {
          provider_id?: number;
          provider_name?: string;
          logo_path?: string | null;
          display_priority?: number;
        }[];
      };
    };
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

function textoIndicaConteudoAdulto(...textos: (string | null | undefined)[]): boolean {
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
  if (
    Array.isArray(item.known_for) &&
    item.known_for.some((obra) => ehConteudoAdultoTitulo(obra))
  ) {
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
    typeof raw.vote_count === 'number' &&
    Number.isFinite(raw.vote_count) &&
    raw.vote_count >= 0
      ? Math.round(raw.vote_count)
      : 0;
  const genreIds = Array.isArray(raw.genre_ids)
    ? raw.genre_ids.filter(
        (id): id is number => typeof id === 'number' && Number.isFinite(id),
      )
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

  const tmdbVoteAverage =
    typeof raw.vote_average === 'number' &&
    Number.isFinite(raw.vote_average) &&
    raw.vote_average > 0
      ? Math.round(raw.vote_average * 10) / 10
      : null;

  if (kind === 'movie') {
    return {
      kind: 'movie',
      id: raw.id,
      title: tituloObra,
      year: extrairAno(raw.release_date),
      posterOrProfilePath: raw.poster_path ?? null,
      genresOrKnownFor: mapearGeneros(raw.genre_ids),
      ...(tmdbVoteAverage !== null ? { tmdbVoteAverage } : {}),
    };
  }

  return {
    kind: 'tv',
    id: raw.id,
    title: tituloObra,
    year: extrairAno(raw.first_air_date),
    posterOrProfilePath: raw.poster_path ?? null,
    genresOrKnownFor: mapearGeneros(raw.genre_ids),
    ...(tmdbVoteAverage !== null ? { tmdbVoteAverage } : {}),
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
    if (
      (err instanceof DOMException || err instanceof Error) &&
      err.name === 'AbortError'
    ) {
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
  const wp = v.watchProviders;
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
    Array.isArray(v.reviews) &&
    wp !== null &&
    typeof wp === 'object' &&
    typeof (wp as Record<string, unknown>).inTheaters === 'boolean'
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

function mapearProvedoresTmdb(
  lista?: {
    provider_id?: number;
    provider_name?: string;
    logo_path?: string | null;
    display_priority?: number;
  }[],
): ProvedorStreaming[] {
  if (!Array.isArray(lista)) return [];
  const ordenados = [...lista]
    .filter(
      (p) =>
        typeof p.provider_id === 'number' &&
        Number.isInteger(p.provider_id) &&
        p.provider_id > 0 &&
        typeof p.provider_name === 'string' &&
        p.provider_name.trim().length > 0,
    )
    .sort((a, b) => (a.display_priority ?? 999) - (b.display_priority ?? 999));

  const vistos = new Set<number>();
  const resultado: ProvedorStreaming[] = [];

  for (const p of ordenados) {
    const id = p.provider_id as number;
    if (vistos.has(id)) continue;
    vistos.add(id);
    resultado.push({
      id,
      name: (p.provider_name as string).trim(),
      logoPath:
        typeof p.logo_path === 'string' && p.logo_path.trim() ? p.logo_path.trim() : null,
    });
  }

  return resultado;
}

const JANELA_CINEMAS_DIAS = 90;
const ANTECEDENCIA_ESTREIA_DIAS = 2;
const MS_POR_DIA = 86_400_000;

function dentroJanelaTeatral(dataTexto: unknown, agoraMs: number): boolean {
  if (typeof dataTexto !== 'string' || dataTexto.trim().length === 0) {
    return false;
  }
  const timestamp = Date.parse(dataTexto.trim());
  if (!Number.isFinite(timestamp)) {
    return false;
  }
  const diffDias = (agoraMs - timestamp) / MS_POR_DIA;
  return diffDias >= -ANTECEDENCIA_ESTREIA_DIAS && diffDias <= JANELA_CINEMAS_DIAS;
}

/** Verifica se o filme possui estreia teatral recente (até 90 dias) no Brasil, EUA ou data global. */
export function filmeEstaEmCartazNosCinemas(
  raw: TmdbTituloDetalhesRaw,
  mediaType: 'movie' | 'tv',
  agoraMs = Date.now(),
): boolean {
  if (mediaType !== 'movie') {
    return false;
  }

  const regioes = Array.isArray(raw.release_dates?.results)
    ? raw.release_dates.results
    : [];

  for (const pais of ['BR', 'US']) {
    const entradaPais = regioes.find((r) => r?.iso_3166_1 === pais);
    const datasTeatrais = Array.isArray(entradaPais?.release_dates)
      ? entradaPais.release_dates.filter(
          (d) => d?.type === 1 || d?.type === 2 || d?.type === 3,
        )
      : [];
    if (datasTeatrais.some((d) => dentroJanelaTeatral(d.release_date, agoraMs))) {
      return true;
    }
  }

  return dentroJanelaTeatral(raw.release_date, agoraMs);
}

function mapearOndeAssistirBrasil(
  raw: TmdbTituloDetalhesRaw,
  mediaType: 'movie' | 'tv',
): OndeAssistirBrasil {
  const br = raw['watch/providers']?.results?.BR;
  const flatrate = mapearProvedoresTmdb(br?.flatrate);
  const rent = mapearProvedoresTmdb(br?.rent);
  const buy = mapearProvedoresTmdb(br?.buy);
  const inTheaters = filmeEstaEmCartazNosCinemas(raw, mediaType);

  return {
    link: typeof br?.link === 'string' && br.link.trim() ? br.link.trim() : null,
    flatrate,
    rent,
    buy,
    inTheaters,
  };
}

function mapearDetalhesTituloTmdb(
  raw: TmdbTituloDetalhesRaw,
  mediaType: 'movie' | 'tv',
  tmdbId: number,
): DetalhesTituloTmdb {
  const rawImdb = raw.external_ids?.imdb_id ?? raw.imdb_id;
  const imdbId =
    typeof rawImdb === 'string' && rawImdb.trim().length > 0 ? rawImdb.trim() : null;

  const title =
    mediaType === 'movie'
      ? (raw.title ?? raw.original_title ?? '')
      : (raw.name ?? raw.original_name ?? '');

  const year =
    mediaType === 'movie' ? extrairAno(raw.release_date) : extrairAno(raw.first_air_date);

  const serieEncerrada =
    raw.status === 'Ended' || raw.status === 'Canceled' || raw.in_production === false;
  const endYear =
    mediaType === 'tv' && serieEncerrada ? extrairAno(raw.last_air_date) : null;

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
      ? raw.credits?.crew?.find((m) => m.job === 'Director')?.name?.trim() || null
      : raw.created_by?.[0]?.name?.trim() || null;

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
        .sort(
          (a, b) =>
            (Date.parse(b.created_at ?? '') || 0) - (Date.parse(a.created_at ?? '') || 0),
        )
        .slice(0, MAX_RESENHAS)
        .map((r) => ({
          id: String(r.id),
          author: r.author ?? r.author_details?.username ?? 'Autor',
          rating:
            typeof r.author_details?.rating === 'number' ? r.author_details.rating : null,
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
    watchProviders: mapearOndeAssistirBrasil(raw, mediaType),
  };
}

async function buscarMapaImdbPorChave(
  adminClient: ReturnType<typeof criarClienteAdmin>,
  ids: number[],
  chavesBuscadas: Set<string>,
): Promise<Map<string, number>> {
  const resultado = new Map<string, number>();

  try {
    const { data: linhasTitulos, error: erroTitulos } = await adminClient
      .from('titles')
      .select('media_type, tmdb_id, imdb_id')
      .in('tmdb_id', ids)
      .not('imdb_id', 'is', null);

    if (erroTitulos || !linhasTitulos || linhasTitulos.length === 0) {
      return resultado;
    }

    const mapaImdbPorChave = new Map<string, string>();
    const imdbIds = new Set<string>();

    for (const linha of linhasTitulos as {
      media_type?: unknown;
      tmdb_id?: unknown;
      imdb_id?: unknown;
    }[]) {
      if (
        (linha.media_type === 'movie' || linha.media_type === 'tv') &&
        typeof linha.tmdb_id === 'number' &&
        typeof linha.imdb_id === 'string' &&
        linha.imdb_id.trim().length > 0
      ) {
        const chave = `${linha.media_type}:${linha.tmdb_id}`;
        if (chavesBuscadas.has(chave)) {
          const imdbId = linha.imdb_id.trim();
          mapaImdbPorChave.set(chave, imdbId);
          imdbIds.add(imdbId);
        }
      }
    }

    if (imdbIds.size === 0) {
      return resultado;
    }

    const { data: linhasRatings, error: erroRatings } = await adminClient
      .from('external_ratings')
      .select('imdb_id, imdb_rating')
      .in('imdb_id', Array.from(imdbIds))
      .not('imdb_rating', 'is', null);

    if (erroRatings || !linhasRatings || linhasRatings.length === 0) {
      return resultado;
    }

    const mapaNotaPorImdb = new Map<string, number>();
    for (const linha of linhasRatings as {
      imdb_id?: unknown;
      imdb_rating?: unknown;
    }[]) {
      if (
        typeof linha.imdb_id === 'string' &&
        linha.imdb_rating !== null &&
        linha.imdb_rating !== undefined
      ) {
        const valor =
          typeof linha.imdb_rating === 'number'
            ? linha.imdb_rating
            : Number(linha.imdb_rating);
        if (Number.isFinite(valor) && valor > 0) {
          mapaNotaPorImdb.set(linha.imdb_id.trim(), Math.round(valor * 10) / 10);
        }
      }
    }

    for (const [chave, imdbId] of mapaImdbPorChave.entries()) {
      const nota = mapaNotaPorImdb.get(imdbId);
      if (nota !== undefined) {
        resultado.set(chave, nota);
      }
    }
  } catch (err) {
    console.error('Falha ao buscar notas IMDb em cache:', err);
  }

  return resultado;
}

async function buscarMapaAssisteAiPorChave(
  adminClient: ReturnType<typeof criarClienteAdmin>,
  ids: number[],
  chavesBuscadas: Set<string>,
): Promise<Map<string, { rating: number; votes: number }>> {
  const resultado = new Map<string, { rating: number; votes: number }>();

  try {
    const { data: linhasNotas, error: erroNotas } = await adminClient
      .from('watch_entries')
      .select('media_type, tmdb_id, score')
      .in('tmdb_id', ids)
      .not('score', 'is', null);

    if (erroNotas || !linhasNotas || linhasNotas.length === 0) {
      return resultado;
    }

    const acumulados = new Map<string, { soma: number; total: number }>();

    for (const linha of linhasNotas as {
      media_type?: unknown;
      tmdb_id?: unknown;
      score?: unknown;
    }[]) {
      if (
        (linha.media_type === 'movie' || linha.media_type === 'tv') &&
        typeof linha.tmdb_id === 'number'
      ) {
        const chave = `${linha.media_type}:${linha.tmdb_id}`;
        if (!chavesBuscadas.has(chave)) {
          continue;
        }
        const score = typeof linha.score === 'number' ? linha.score : Number(linha.score);
        if (Number.isFinite(score) && score > 0) {
          const atual = acumulados.get(chave) ?? { soma: 0, total: 0 };
          atual.soma += score;
          atual.total += 1;
          acumulados.set(chave, atual);
        }
      }
    }

    for (const [chave, { soma, total }] of acumulados.entries()) {
      if (total > 0) {
        resultado.set(chave, {
          rating: Math.round((soma / total) * 10) / 10,
          votes: total,
        });
      }
    }
  } catch (err) {
    console.error('Falha ao calcular médias do Assiste Aí:', err);
  }

  return resultado;
}

async function anexarNotasImdbEmCache(itens: SearchItem[]): Promise<SearchItem[]> {
  const url = Deno.env.get('SUPABASE_URL')?.trim() ?? '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim() ?? '';
  if (!url || !serviceRoleKey) {
    return itens;
  }

  const titulos = itens.filter((item) => item.kind === 'movie' || item.kind === 'tv');
  if (titulos.length === 0) {
    return itens;
  }

  const ids = Array.from(new Set(titulos.map((item) => item.id)));
  const chavesBuscadas = new Set(titulos.map((item) => `${item.kind}:${item.id}`));

  try {
    const adminClient = criarClienteAdmin();
    const [mapaImdb, mapaAssisteAi] = await Promise.all([
      buscarMapaImdbPorChave(adminClient, ids, chavesBuscadas),
      buscarMapaAssisteAiPorChave(adminClient, ids, chavesBuscadas),
    ]);

    if (mapaImdb.size === 0 && mapaAssisteAi.size === 0) {
      return itens;
    }

    return itens.map((item) => {
      if (item.kind !== 'movie' && item.kind !== 'tv') {
        return item;
      }
      const chave = `${item.kind}:${item.id}`;
      const imdbRating = mapaImdb.get(chave) ?? null;
      const assisteAi = mapaAssisteAi.get(chave) ?? null;

      if (imdbRating === null && assisteAi === null) {
        return item;
      }

      return {
        ...item,
        ...(imdbRating !== null ? { imdbRating } : {}),
        ...(assisteAi !== null
          ? { assisteAiRating: assisteAi.rating, assisteAiVotes: assisteAi.votes }
          : {}),
      };
    });
  } catch (err) {
    console.error('Falha ao anexar notas em cache:', err);
    return itens;
  }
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
  const mapeados = (payload.results ?? [])
    .map((item) => mapearItemTmdb(item, filter))
    .filter((item): item is SearchItem => item !== null);
  const results = await anexarNotasImdbEmCache(mapeados);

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
    const emCache = await lerCacheComSeguranca(
      repoCache,
      params.mediaType,
      params.tmdbId,
    );
    if (emCache) {
      if (ehConteudoAdultoTitulo(emCache)) {
        throw new ErroFuncao('title_not_found', 404);
      }
      return emCache;
    }
  }

  const extras =
    params.mediaType === 'movie'
      ? 'credits,external_ids,reviews,translations,watch/providers,release_dates'
      : 'credits,external_ids,reviews,translations,watch/providers';
  const url =
    `${TMDB_BASE_URL}/${params.mediaType}/${params.tmdbId}` +
    `?language=pt-BR&append_to_response=${extras}`;

  const raw = await buscarJsonTmdb<TmdbTituloDetalhesRaw>(
    url,
    token,
    opcoes?.fetchImpl ?? fetch,
  );
  if (
    ehConteudoAdultoTitulo(raw) ||
    !temTextoLatino(raw.title ?? raw.original_title ?? raw.name ?? raw.original_name)
  ) {
    throw new ErroFuncao('title_not_found', 404);
  }
  const detalhes = mapearDetalhesTituloTmdb(raw, params.mediaType, params.tmdbId);

  if (repoCache) {
    await salvarCacheComSeguranca(repoCache, detalhes);
  }

  return detalhes;
}

const MAX_LANCAMENTOS_SEMANA = 10;
const JANELA_EM_CARTAZ_DIAS = 45;
const JANELA_ESTREIA_ORIGINAL_DIAS = 365;
const JANELA_SERIES_PASSADO_DIAS = 60;
const JANELA_SERIES_FUTURO_DIAS = 30;
const MAX_PAGINAS_SERIES_INICIAIS = 3;
const NOTA_MEDIA_REFERENCIA = 6.5;
const PESO_VOTOS_REFERENCIA = 300;

function formatarDataIsoDeslocada(dias: number, agoraMs = Date.now()): string {
  return new Date(agoraMs + dias * MS_POR_DIA).toISOString().slice(0, 10);
}

function construirUrlsLancamentosFilmes(page: number): {
  urlCinemas: string;
  urlStreaming: string;
} {
  return {
    // A estreia original (`primary_release_date`) exclui relançamentos de filmes antigos.
    urlCinemas:
      `${TMDB_BASE_URL}/discover/movie?language=pt-BR&region=BR` +
      `&with_release_type=${encodeURIComponent('2|3')}` +
      `&release_date.gte=${formatarDataIsoDeslocada(-JANELA_EM_CARTAZ_DIAS)}` +
      `&release_date.lte=${formatarDataIsoDeslocada(0)}` +
      `&primary_release_date.gte=${formatarDataIsoDeslocada(-JANELA_ESTREIA_ORIGINAL_DIAS)}` +
      `&sort_by=popularity.desc&page=${page}&include_adult=false`,
    urlStreaming:
      `${TMDB_BASE_URL}/discover/movie?language=pt-BR&watch_region=BR` +
      `&with_watch_monetization_types=${encodeURIComponent('flatrate|rent|buy|free|ads')}` +
      `&primary_release_date.gte=${formatarDataIsoDeslocada(-120)}` +
      `&primary_release_date.lte=${formatarDataIsoDeslocada(30)}` +
      `&sort_by=popularity.desc&page=${page}&include_adult=false`,
  };
}

function construirUrlLancamentosSeries(page: number): string {
  return (
    `${TMDB_BASE_URL}/discover/tv?language=pt-BR&watch_region=BR` +
    `&with_watch_monetization_types=${encodeURIComponent('flatrate|rent|buy|free|ads')}` +
    `&air_date.gte=${formatarDataIsoDeslocada(-JANELA_SERIES_PASSADO_DIAS)}` +
    `&air_date.lte=${formatarDataIsoDeslocada(JANELA_SERIES_FUTURO_DIAS)}` +
    `&without_genres=${encodeURIComponent('10763,10767')}` +
    `&sort_by=popularity.desc&page=${page}&include_adult=false`
  );
}

/** Nota ponderada: com poucos votos, a nota é puxada para a média de referência. */
function notaPonderada(item: TmdbSearchRawItem): number {
  const votos = item.vote_count ?? 0;
  if (votos <= 0) return 0;
  return (
    (votos * (item.vote_average ?? 0) + PESO_VOTOS_REFERENCIA * NOTA_MEDIA_REFERENCIA) /
    (votos + PESO_VOTOS_REFERENCIA)
  );
}

function dentroJanelaSeries(data?: string | null): boolean {
  if (!data) return false;
  return (
    data >= formatarDataIsoDeslocada(-JANELA_SERIES_PASSADO_DIAS) &&
    data <= formatarDataIsoDeslocada(JANELA_SERIES_FUTURO_DIAS)
  );
}

/** Verifica se a série ou uma temporada regular dela (sem especiais) estreia na janela. */
async function serieEhLancamento(
  item: TmdbSearchRawItem,
  token: string,
  fetchFn: typeof fetch,
): Promise<boolean> {
  if (dentroJanelaSeries(item.first_air_date)) return true;

  try {
    const detalhes = await buscarJsonTmdb<{
      seasons?: { season_number?: number; air_date?: string | null }[];
    }>(`${TMDB_BASE_URL}/tv/${item.id}?language=pt-BR`, token, fetchFn);
    return (detalhes.seasons ?? []).some(
      (temporada) =>
        (temporada.season_number ?? 0) > 0 && dentroJanelaSeries(temporada.air_date),
    );
  } catch (err) {
    console.error(`Falha ao verificar temporadas da série ${item.id}:`, err);
    return false;
  }
}

/** Busca uma página de séries e mantém só estreias de série ou de temporada. */
async function buscarPaginaLancamentosSeries(
  page: number,
  token: string,
  fetchFn: typeof fetch,
): Promise<TmdbSearchRawResponse> {
  const payload = await buscarJsonTmdb<TmdbSearchRawResponse>(
    construirUrlLancamentosSeries(page),
    token,
    fetchFn,
  );
  const candidatas = payload.results ?? [];
  const aprovadas = await Promise.all(
    candidatas.map((item) => serieEhLancamento(item, token, fetchFn)),
  );
  return { ...payload, results: candidatas.filter((_, idx) => aprovadas[idx]) };
}

/** Percorre as páginas de séries até completar o carrossel inicial. */
async function buscarSeriesIniciais(
  token: string,
  fetchFn: typeof fetch,
): Promise<SearchItem[]> {
  let brutas: TmdbSearchRawItem[] = [];
  let series: SearchItem[] = [];

  for (let page = 1; page <= MAX_PAGINAS_SERIES_INICIAIS; page += 1) {
    const payload = await buscarPaginaLancamentosSeries(page, token, fetchFn);
    brutas = mesclarResultadosSemDuplicatas(brutas, payload.results ?? []);
    series = brutas
      .map((item) => mapearItemTmdb(item, 'tv'))
      .filter((item): item is SearchItem => item !== null);
    if (series.length >= MAX_LANCAMENTOS_SEMANA || page >= (payload.total_pages ?? 1)) {
      break;
    }
  }

  return series.slice(0, MAX_LANCAMENTOS_SEMANA);
}

function mesclarResultadosSemDuplicatas(
  primarios: TmdbSearchRawItem[],
  secundarios: TmdbSearchRawItem[],
): TmdbSearchRawItem[] {
  const vistos = new Set<number>();
  const resultado: TmdbSearchRawItem[] = [];
  for (const item of [...primarios, ...secundarios]) {
    if (typeof item.id !== 'number' || vistos.has(item.id)) continue;
    vistos.add(item.id);
    resultado.push(item);
  }
  return resultado;
}

export type RespostaLancamentosSemana = {
  filmes: SearchItem[];
  series: SearchItem[];
  maisBemAvaliados: SearchItem[];
  pessoas: SearchItem[];
  isMock?: boolean;
};

/**
 * Busca 10 lançamentos de filmes (nos cinemas ou streamings do Brasil),
 * 10 lançamentos de séries (estreia de série ou temporada, no Brasil) e 10 mais bem avaliados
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
  const { urlCinemas, urlStreaming } = construirUrlsLancamentosFilmes(1);

  const [rawFilmesCinemas, rawFilmesStreaming, seriesMapeadas, rawTrending, rawPessoas] =
    await Promise.all([
      buscarJsonTmdb<TmdbSearchRawResponse>(urlCinemas, token, fetchFn),
      buscarJsonTmdb<TmdbSearchRawResponse>(urlStreaming, token, fetchFn),
      buscarSeriesIniciais(token, fetchFn),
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

  const filmesMesclados = mesclarResultadosSemDuplicatas(
    rawFilmesCinemas.results ?? [],
    rawFilmesStreaming.results ?? [],
  );

  const filmesMapeados = filmesMesclados
    .map((item) => mapearItemTmdb(item, 'movie'))
    .filter((item): item is SearchItem => item !== null)
    .slice(0, MAX_LANCAMENTOS_SEMANA);

  const maisBemAvaliadosMapeados = [...(rawTrending.results ?? [])]
    .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
    .sort((a, b) => notaPonderada(b) - notaPonderada(a))
    .map((item) => mapearItemTmdb(item, 'all'))
    .filter((item): item is SearchItem => item !== null)
    .slice(0, MAX_LANCAMENTOS_SEMANA);

  const pessoas = (rawPessoas.results ?? [])
    .map((item) => mapearItemTmdb(item, 'person'))
    .filter((item): item is SearchItem => item !== null)
    .slice(0, MAX_LANCAMENTOS_SEMANA);

  const [filmes, series, maisBemAvaliados] = await Promise.all([
    anexarNotasImdbEmCache(filmesMapeados),
    anexarNotasImdbEmCache(seriesMapeadas),
    anexarNotasImdbEmCache(maisBemAvaliadosMapeados),
  ]);

  return { filmes, series, maisBemAvaliados, pessoas };
}

export type CategoriaFeedTmdb = 'filmes' | 'series' | 'maisBemAvaliados' | 'pessoas';

function validarCategoriaFeed(categoria?: unknown): CategoriaFeedTmdb {
  if (
    categoria === 'filmes' ||
    categoria === 'series' ||
    categoria === 'maisBemAvaliados' ||
    categoria === 'pessoas'
  ) {
    return categoria;
  }
  throw new ErroFuncao('invalid_category', 400);
}

/**
 * Busca uma página de uma categoria do feed da Bilheteria para paginação incremental.
 */
export async function buscarPaginaFeed(
  params: { category: CategoriaFeedTmdb; page?: number },
  opcoes?: { token?: string; allowMock?: boolean; fetchImpl?: typeof fetch },
): Promise<SearchResponse> {
  const category = validarCategoriaFeed(params.category);
  const page =
    typeof params.page === 'number' && Number.isInteger(params.page) && params.page >= 1
      ? params.page
      : 1;

  const { token, allowMock } = resolverCredenciaisTmdb(opcoes);
  if (!token.trim()) {
    if (allowMock) {
      const destaques = buscarDestaquesMockTmdb();
      const lista =
        category === 'filmes'
          ? destaques.filmes
          : category === 'series'
            ? destaques.series
            : category === 'maisBemAvaliados'
              ? destaques.maisBemAvaliados
              : destaques.pessoas;
      return {
        results: page === 1 ? lista : [],
        page,
        totalPages: 1,
        isMock: true,
      };
    }
    throw new ErroFuncao('missing_api_key', 503);
  }

  const fetchFn = opcoes?.fetchImpl ?? fetch;

  if (category === 'filmes') {
    const { urlCinemas, urlStreaming } = construirUrlsLancamentosFilmes(page);
    const [payloadCinemas, payloadStreaming] = await Promise.all([
      buscarJsonTmdb<TmdbSearchRawResponse>(urlCinemas, token, fetchFn),
      buscarJsonTmdb<TmdbSearchRawResponse>(urlStreaming, token, fetchFn),
    ]);
    const mesclados = mesclarResultadosSemDuplicatas(
      payloadCinemas.results ?? [],
      payloadStreaming.results ?? [],
    );
    const mapeados = mesclados
      .map((item) => mapearItemTmdb(item, 'movie'))
      .filter((item): item is SearchItem => item !== null);
    const results = await anexarNotasImdbEmCache(mapeados);

    return {
      results,
      page,
      totalPages: Math.max(
        typeof payloadCinemas.total_pages === 'number' ? payloadCinemas.total_pages : 1,
        typeof payloadStreaming.total_pages === 'number'
          ? payloadStreaming.total_pages
          : 1,
      ),
    };
  }

  let payload: TmdbSearchRawResponse;
  let filtroMapeamento: SearchFilter = 'all';

  if (category === 'series') {
    payload = await buscarPaginaLancamentosSeries(page, token, fetchFn);
    filtroMapeamento = 'tv';
  } else if (category === 'maisBemAvaliados') {
    const url = `${TMDB_BASE_URL}/trending/all/week?language=pt-BR&page=${page}&include_adult=false`;
    payload = await buscarJsonTmdb<TmdbSearchRawResponse>(url, token, fetchFn);
  } else {
    const url = `${TMDB_BASE_URL}/trending/person/week?language=pt-BR&page=${page}&include_adult=false`;
    payload = await buscarJsonTmdb<TmdbSearchRawResponse>(url, token, fetchFn);
    filtroMapeamento = 'person';
  }

  const brutos = payload.results ?? [];

  let ordenados = brutos;
  if (category === 'maisBemAvaliados') {
    ordenados = [...brutos]
      .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
      .sort((a, b) => notaPonderada(b) - notaPonderada(a));
  }

  const mapeados = ordenados
    .map((item) => mapearItemTmdb(item, filtroMapeamento))
    .filter((item): item is SearchItem => item !== null);
  const results = await anexarNotasImdbEmCache(mapeados);

  return {
    results,
    page: typeof payload.page === 'number' ? payload.page : page,
    totalPages: typeof payload.total_pages === 'number' ? payload.total_pages : 1,
  };
}

function normalizarIdsGenero(ids: unknown): number[] {
  if (!Array.isArray(ids)) return [];
  return Array.from(
    new Set(
      ids.filter(
        (id): id is number => typeof id === 'number' && Number.isInteger(id) && id > 0,
      ),
    ),
  );
}

function normalizarDataIsoFiltro(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  const limpa = valor.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(limpa) ? limpa : null;
}

export type ReleaseStatusTmdb = 'any' | 'in_theaters' | 'upcoming' | 'released';
export type SortByTmdb =
  'popularity' | 'top_rated' | 'newest' | 'oldest' | 'upcoming_asc';
export type RatingFilterTmdb = 'any' | 'unrated' | '6' | '7' | '8';
export type TvStatusTmdb = 'any' | 'returning' | 'ended' | 'miniseries';

function normalizarReleaseStatus(valor: unknown): ReleaseStatusTmdb {
  if (valor === 'in_theaters' || valor === 'upcoming' || valor === 'released') {
    return valor;
  }
  return 'any';
}

function normalizarSortBy(valor: unknown, topRated: boolean): SortByTmdb {
  if (
    valor === 'popularity' ||
    valor === 'top_rated' ||
    valor === 'newest' ||
    valor === 'oldest' ||
    valor === 'upcoming_asc'
  ) {
    return valor;
  }
  return topRated ? 'top_rated' : 'popularity';
}

function normalizarRatingFilter(valor: unknown): RatingFilterTmdb {
  if (valor === 'unrated' || valor === '6' || valor === '7' || valor === '8') {
    return valor;
  }
  return 'any';
}

function normalizarTvStatus(valor: unknown): TvStatusTmdb {
  if (valor === 'returning' || valor === 'ended' || valor === 'miniseries') {
    return valor;
  }
  return 'any';
}

function normalizarIdiomaOriginal(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  const limpo = valor.trim().toLowerCase();
  return /^[a-z]{2}$/.test(limpo) ? limpo : null;
}

function normalizarDuracaoMinutos(valor: unknown): number | null {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) return null;
  const inteiro = Math.round(valor);
  return inteiro > 0 && inteiro <= 600 ? inteiro : null;
}

function montarUrlDiscover(params: {
  mediaType: 'movie' | 'tv';
  genreIds: number[];
  withoutGenreIds: number[];
  dateFrom: string | null;
  dateTo: string | null;
  sortBy: SortByTmdb;
  releaseStatus: ReleaseStatusTmdb;
  ratingFilter: RatingFilterTmdb;
  watchProviderIds: number[];
  originalLanguage: string | null;
  runtimeMin: number | null;
  runtimeMax: number | null;
  tvStatus: TvStatusTmdb;
  page: number;
  genreMode?: 'any';
  agoraMs: number;
}): string {
  const campoData =
    params.mediaType === 'movie' ? 'primary_release_date' : 'first_air_date';

  const sortEfetivo: SortByTmdb =
    params.ratingFilter === 'unrated' && params.sortBy === 'top_rated'
      ? 'popularity'
      : params.sortBy;

  let sortParam = 'popularity.desc';
  if (sortEfetivo === 'top_rated') {
    sortParam = 'vote_average.desc';
  } else if (sortEfetivo === 'newest') {
    sortParam = `${campoData}.desc`;
  } else if (sortEfetivo === 'oldest' || sortEfetivo === 'upcoming_asc') {
    sortParam = `${campoData}.asc`;
  }

  const qs: string[] = [
    'language=pt-BR',
    ...(params.mediaType === 'movie' ? ['region=BR'] : []),
    'include_adult=false',
    `page=${params.page}`,
    `sort_by=${sortParam}`,
  ];

  if (params.ratingFilter === 'unrated') {
    qs.push('vote_count.lte=0');
  } else {
    const minNota =
      params.ratingFilter === '6'
        ? 6
        : params.ratingFilter === '7'
          ? 7
          : params.ratingFilter === '8'
            ? 8
            : null;
    const minVotosNota =
      params.ratingFilter === '6'
        ? 50
        : params.ratingFilter === '7'
          ? 100
          : params.ratingFilter === '8'
            ? 150
            : 0;
    const minVotosOrdem = sortEfetivo === 'top_rated' ? 300 : 0;
    const minVotos = Math.max(minVotosNota, minVotosOrdem);

    if (minVotos > 0) {
      qs.push(`vote_count.gte=${minVotos}`);
    }
    if (minNota !== null) {
      qs.push(`vote_average.gte=${minNota}`);
    }
  }

  if (params.genreIds.length > 0) {
    // "," exige todos os gêneros; "|" aceita qualquer um.
    const separador = params.genreMode === 'any' ? '%7C' : ',';
    qs.push(`with_genres=${params.genreIds.join(separador)}`);
  }
  if (params.withoutGenreIds.length > 0) {
    qs.push(`without_genres=${params.withoutGenreIds.join(',')}`);
  }

  if (params.releaseStatus === 'in_theaters' && params.mediaType === 'movie') {
    const janelaInicio = formatarDataIsoDeslocada(-JANELA_EM_CARTAZ_DIAS, params.agoraMs);
    const hoje = formatarDataIsoDeslocada(0, params.agoraMs);
    const estreiaMin = formatarDataIsoDeslocada(
      -JANELA_ESTREIA_ORIGINAL_DIAS,
      params.agoraMs,
    );
    const primaryFrom =
      params.dateFrom && params.dateFrom > estreiaMin ? params.dateFrom : estreiaMin;

    qs.push(`with_release_type=${encodeURIComponent('2|3')}`);
    qs.push(`release_date.gte=${janelaInicio}`);
    qs.push(`release_date.lte=${hoje}`);
    qs.push(`primary_release_date.gte=${primaryFrom}`);
    if (params.dateTo) {
      qs.push(`primary_release_date.lte=${params.dateTo}`);
    }
  } else if (params.releaseStatus === 'upcoming') {
    const amanha = formatarDataIsoDeslocada(1, params.agoraMs);
    const efetivoFrom =
      params.dateFrom && params.dateFrom > amanha ? params.dateFrom : amanha;
    qs.push(`${campoData}.gte=${efetivoFrom}`);
    if (params.dateTo && params.dateTo >= efetivoFrom) {
      qs.push(`${campoData}.lte=${params.dateTo}`);
    }
  } else if (params.releaseStatus === 'released') {
    const hoje = formatarDataIsoDeslocada(0, params.agoraMs);
    const efetivoTo = params.dateTo && params.dateTo < hoje ? params.dateTo : hoje;
    if (params.dateFrom && params.dateFrom <= efetivoTo) {
      qs.push(`${campoData}.gte=${params.dateFrom}`);
    }
    qs.push(`${campoData}.lte=${efetivoTo}`);
  } else {
    if (params.dateFrom) {
      qs.push(`${campoData}.gte=${params.dateFrom}`);
    }
    if (params.dateTo) {
      qs.push(`${campoData}.lte=${params.dateTo}`);
    }
  }

  if (params.watchProviderIds.length > 0) {
    qs.push('watch_region=BR');
    qs.push('with_watch_monetization_types=flatrate');
    qs.push(`with_watch_providers=${params.watchProviderIds.join('%7C')}`);
  }

  if (params.originalLanguage) {
    qs.push(`with_original_language=${params.originalLanguage}`);
  }

  if (params.mediaType === 'movie') {
    if (params.runtimeMin !== null) {
      qs.push(`with_runtime.gte=${params.runtimeMin}`);
    }
    if (params.runtimeMax !== null) {
      qs.push(`with_runtime.lte=${params.runtimeMax}`);
    }
  } else if (params.tvStatus !== 'any') {
    if (params.tvStatus === 'returning') {
      qs.push('with_status=0');
    } else if (params.tvStatus === 'ended') {
      qs.push('with_status=3');
    } else if (params.tvStatus === 'miniseries') {
      qs.push('with_type=2');
    }
  }

  return `${TMDB_BASE_URL}/discover/${params.mediaType}?${qs.join('&')}`;
}

function extrairDataBrutaItem(raw: TmdbSearchRawItem, kind: 'movie' | 'tv'): string {
  const data = kind === 'movie' ? raw.release_date : raw.first_air_date;
  return typeof data === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data) ? data : '';
}

/**
 * Busca filmes, séries ou pessoas populares usando filtros (`discover` e `person/popular`).
 */
export async function descobrirNoTmdb(
  params: {
    filter?: SearchFilter;
    movieGenreIds?: number[];
    tvGenreIds?: number[];
    withoutGenreIds?: number[];
    withoutMovieGenreIds?: number[];
    withoutTvGenreIds?: number[];
    dateFrom?: string | null;
    dateTo?: string | null;
    topRated?: boolean;
    sortBy?: SortByTmdb;
    releaseStatus?: ReleaseStatusTmdb;
    ratingFilter?: RatingFilterTmdb;
    watchProviderIds?: number[];
    originalLanguage?: string | null;
    runtimeMin?: number | null;
    runtimeMax?: number | null;
    tvStatus?: TvStatusTmdb;
    genreMode?: 'any';
    page?: number;
  },
  opcoes?: {
    token?: string;
    allowMock?: boolean;
    fetchImpl?: typeof fetch;
    agoraMs?: number;
  },
): Promise<SearchResponse> {
  const filter = validarFiltro(params.filter);
  const movieGenreIds = normalizarIdsGenero(params.movieGenreIds);
  const tvGenreIds = normalizarIdsGenero(params.tvGenreIds);
  const withoutLegacy = normalizarIdsGenero(params.withoutGenreIds);
  const withoutMovieGenreIds = Array.from(
    new Set([...withoutLegacy, ...normalizarIdsGenero(params.withoutMovieGenreIds)]),
  );
  const withoutTvGenreIds = Array.from(
    new Set([...withoutLegacy, ...normalizarIdsGenero(params.withoutTvGenreIds)]),
  );
  const dateFrom = normalizarDataIsoFiltro(params.dateFrom);
  const dateTo = normalizarDataIsoFiltro(params.dateTo);
  const topRated = Boolean(params.topRated);
  const sortBy = normalizarSortBy(params.sortBy, topRated);
  const releaseStatus = normalizarReleaseStatus(params.releaseStatus);
  const ratingFilter = normalizarRatingFilter(params.ratingFilter);
  const watchProviderIds = normalizarIdsGenero(params.watchProviderIds);
  const originalLanguage = normalizarIdiomaOriginal(params.originalLanguage);
  const runtimeMin = normalizarDuracaoMinutos(params.runtimeMin);
  const runtimeMax = normalizarDuracaoMinutos(params.runtimeMax);
  const tvStatus = normalizarTvStatus(params.tvStatus);
  const agoraMs = opcoes?.agoraMs ?? Date.now();
  const page =
    typeof params.page === 'number' && Number.isInteger(params.page) && params.page >= 1
      ? params.page
      : 1;

  const { token, allowMock } = resolverCredenciaisTmdb(opcoes);
  if (!token.trim()) {
    if (allowMock) {
      return buscarMockTmdb(' ', filter, page);
    }
    throw new ErroFuncao('missing_api_key', 503);
  }

  const fetchFn = opcoes?.fetchImpl ?? fetch;

  if (filter === 'person') {
    const url = `${TMDB_BASE_URL}/person/popular?language=pt-BR&page=${page}&include_adult=false`;
    const payload = await buscarJsonTmdb<TmdbSearchRawResponse>(url, token, fetchFn);
    const results = (payload.results ?? [])
      .map((item) => mapearItemTmdb(item, 'person'))
      .filter((item): item is SearchItem => item !== null);

    return {
      results,
      page: typeof payload.page === 'number' ? payload.page : page,
      totalPages: typeof payload.total_pages === 'number' ? payload.total_pages : 1,
    };
  }

  const temFiltroGenero = movieGenreIds.length > 0 || tvGenreIds.length > 0;
  const temFiltroDuracao = runtimeMin !== null || runtimeMax !== null;
  const temFiltroStatusSerie = tvStatus !== 'any';

  if (filter === 'movie') {
    const url = montarUrlDiscover({
      mediaType: 'movie',
      genreIds: movieGenreIds,
      withoutGenreIds: withoutMovieGenreIds,
      genreMode: params.genreMode,
      dateFrom,
      dateTo,
      sortBy,
      releaseStatus,
      ratingFilter,
      watchProviderIds,
      originalLanguage,
      runtimeMin,
      runtimeMax,
      tvStatus: 'any',
      page,
      agoraMs,
    });
    const payload = await buscarJsonTmdb<TmdbSearchRawResponse>(url, token, fetchFn);
    const mapeados = (payload.results ?? [])
      .map((item) => mapearItemTmdb(item, 'movie'))
      .filter((item): item is SearchItem => item !== null);
    return {
      results: await anexarNotasImdbEmCache(mapeados),
      page: typeof payload.page === 'number' ? payload.page : page,
      totalPages: typeof payload.total_pages === 'number' ? payload.total_pages : 1,
    };
  }

  if (filter === 'tv') {
    if (releaseStatus === 'in_theaters') {
      return { results: [], page, totalPages: 1 };
    }
    if (temFiltroGenero && tvGenreIds.length === 0) {
      return { results: [], page, totalPages: 1 };
    }
    const url = montarUrlDiscover({
      mediaType: 'tv',
      genreIds: tvGenreIds,
      withoutGenreIds: withoutTvGenreIds,
      genreMode: params.genreMode,
      dateFrom,
      dateTo,
      sortBy,
      releaseStatus,
      ratingFilter,
      watchProviderIds,
      originalLanguage,
      runtimeMin: null,
      runtimeMax: null,
      tvStatus,
      page,
      agoraMs,
    });
    const payload = await buscarJsonTmdb<TmdbSearchRawResponse>(url, token, fetchFn);
    const mapeados = (payload.results ?? [])
      .map((item) => mapearItemTmdb(item, 'tv'))
      .filter((item): item is SearchItem => item !== null);
    return {
      results: await anexarNotasImdbEmCache(mapeados),
      page: typeof payload.page === 'number' ? payload.page : page,
      totalPages: typeof payload.total_pages === 'number' ? payload.total_pages : 1,
    };
  }

  // filter === 'all': combina discover/movie e discover/tv respeitando filtros exclusivos de cada tipo
  const buscarFilmes =
    (!temFiltroGenero || movieGenreIds.length > 0) && !temFiltroStatusSerie;
  const buscarSeries =
    (!temFiltroGenero || tvGenreIds.length > 0) &&
    releaseStatus !== 'in_theaters' &&
    !temFiltroDuracao;

  const [payloadFilmes, payloadSeries] = await Promise.all([
    buscarFilmes
      ? buscarJsonTmdb<TmdbSearchRawResponse>(
          montarUrlDiscover({
            mediaType: 'movie',
            genreIds: movieGenreIds,
            withoutGenreIds: withoutMovieGenreIds,
            genreMode: params.genreMode,
            dateFrom,
            dateTo,
            sortBy,
            releaseStatus,
            ratingFilter,
            watchProviderIds,
            originalLanguage,
            runtimeMin,
            runtimeMax,
            tvStatus: 'any',
            page,
            agoraMs,
          }),
          token,
          fetchFn,
        )
      : Promise.resolve<TmdbSearchRawResponse>({ results: [], page, total_pages: 1 }),
    buscarSeries
      ? buscarJsonTmdb<TmdbSearchRawResponse>(
          montarUrlDiscover({
            mediaType: 'tv',
            genreIds: tvGenreIds,
            withoutGenreIds: withoutTvGenreIds,
            genreMode: params.genreMode,
            dateFrom,
            dateTo,
            sortBy,
            releaseStatus,
            ratingFilter,
            watchProviderIds,
            originalLanguage,
            runtimeMin: null,
            runtimeMax: null,
            tvStatus,
            page,
            agoraMs,
          }),
          token,
          fetchFn,
        )
      : Promise.resolve<TmdbSearchRawResponse>({ results: [], page, total_pages: 1 }),
  ]);

  const pares: { raw: TmdbSearchRawItem; item: SearchItem; data: string }[] = [];
  for (const raw of payloadFilmes.results ?? []) {
    const item = mapearItemTmdb(raw, 'movie');
    if (item) pares.push({ raw, item, data: extrairDataBrutaItem(raw, 'movie') });
  }
  for (const raw of payloadSeries.results ?? []) {
    const item = mapearItemTmdb(raw, 'tv');
    if (item) pares.push({ raw, item, data: extrairDataBrutaItem(raw, 'tv') });
  }

  const sortMesclagem: SortByTmdb =
    ratingFilter === 'unrated' && sortBy === 'top_rated' ? 'popularity' : sortBy;

  pares.sort((a, b) => {
    if (sortMesclagem === 'top_rated') {
      const diffNota = (b.raw.vote_average ?? 0) - (a.raw.vote_average ?? 0);
      if (diffNota !== 0) return diffNota;
      return (b.raw.vote_count ?? 0) - (a.raw.vote_count ?? 0);
    }
    if (sortMesclagem === 'newest') {
      if (a.data !== b.data) return b.data.localeCompare(a.data);
      return (b.raw.popularity ?? 0) - (a.raw.popularity ?? 0);
    }
    if (sortMesclagem === 'oldest' || sortMesclagem === 'upcoming_asc') {
      if (a.data && b.data && a.data !== b.data) return a.data.localeCompare(b.data);
      if (a.data && !b.data) return -1;
      if (!a.data && b.data) return 1;
      return (b.raw.popularity ?? 0) - (a.raw.popularity ?? 0);
    }
    return (b.raw.popularity ?? 0) - (a.raw.popularity ?? 0);
  });

  const results = await anexarNotasImdbEmCache(pares.map((par) => par.item));
  const totalPages = Math.max(
    typeof payloadFilmes.total_pages === 'number' ? payloadFilmes.total_pages : 1,
    typeof payloadSeries.total_pages === 'number' ? payloadSeries.total_pages : 1,
  );

  return {
    results,
    page,
    totalPages,
  };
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
    birthday:
      typeof raw.birthday === 'string' && raw.birthday.trim()
        ? raw.birthday.trim()
        : null,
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
        filter:
          typeof body.filter === 'string' ? (body.filter as SearchFilter) : undefined,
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

    if (body?.action === 'feed_page') {
      const resultado = await buscarPaginaFeed({
        category: body.category as CategoriaFeedTmdb,
        page: typeof body.page === 'number' ? body.page : undefined,
      });
      return jsonResposta(resultado, 200);
    }

    if (body?.action === 'discover') {
      const resultado = await descobrirNoTmdb({
        filter:
          typeof body.filter === 'string' ? (body.filter as SearchFilter) : undefined,
        movieGenreIds: Array.isArray(body.movieGenreIds)
          ? (body.movieGenreIds as number[])
          : undefined,
        tvGenreIds: Array.isArray(body.tvGenreIds)
          ? (body.tvGenreIds as number[])
          : undefined,
        withoutGenreIds: Array.isArray(body.withoutGenreIds)
          ? (body.withoutGenreIds as number[])
          : undefined,
        withoutMovieGenreIds: Array.isArray(body.withoutMovieGenreIds)
          ? (body.withoutMovieGenreIds as number[])
          : undefined,
        withoutTvGenreIds: Array.isArray(body.withoutTvGenreIds)
          ? (body.withoutTvGenreIds as number[])
          : undefined,
        dateFrom: typeof body.dateFrom === 'string' ? body.dateFrom : null,
        dateTo: typeof body.dateTo === 'string' ? body.dateTo : null,
        topRated: Boolean(body.topRated),
        sortBy: typeof body.sortBy === 'string' ? (body.sortBy as SortByTmdb) : undefined,
        releaseStatus:
          typeof body.releaseStatus === 'string'
            ? (body.releaseStatus as ReleaseStatusTmdb)
            : undefined,
        ratingFilter:
          typeof body.ratingFilter === 'string'
            ? (body.ratingFilter as RatingFilterTmdb)
            : undefined,
        watchProviderIds: Array.isArray(body.watchProviderIds)
          ? (body.watchProviderIds as number[])
          : undefined,
        originalLanguage:
          typeof body.originalLanguage === 'string' ? body.originalLanguage : null,
        runtimeMin: typeof body.runtimeMin === 'number' ? body.runtimeMin : null,
        runtimeMax: typeof body.runtimeMax === 'number' ? body.runtimeMax : null,
        tvStatus:
          typeof body.tvStatus === 'string' ? (body.tvStatus as TvStatusTmdb) : undefined,
        genreMode: body.genreMode === 'any' ? 'any' : undefined,
        page: typeof body.page === 'number' ? body.page : undefined,
      });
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
