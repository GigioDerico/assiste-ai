import { exigirUsuario } from '../_shared/auth.ts';
import { ErroFuncao, erroResposta, jsonResposta, responderCors } from '../_shared/cors.ts';
import {
  buscarMockTmdb,
  type SearchFilter,
  type SearchItem,
  type SearchResponse,
} from '../_shared/mockTmdb.ts';

export { ErroFuncao };
export type { SearchFilter, SearchItem, SearchResponse };

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TIMEOUT_MS = 8000;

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

type TmdbKnownForRaw = {
  title?: string;
  name?: string;
};

type TmdbSearchRawItem = {
  media_type?: string;
  id: number;
  title?: string;
  original_title?: string;
  name?: string;
  original_name?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path?: string | null;
  profile_path?: string | null;
  genre_ids?: number[];
  known_for_department?: string;
  known_for?: TmdbKnownForRaw[];
};

type TmdbSearchRawResponse = {
  page?: number;
  total_pages?: number;
  results?: TmdbSearchRawItem[];
};

function extrairAno(data?: string): number | null {
  if (!data || data.length < 4) return null;
  const ano = Number.parseInt(data.slice(0, 4), 10);
  return Number.isFinite(ano) ? ano : null;
}

function mapearGeneros(ids?: number[]): string[] {
  if (!Array.isArray(ids)) return [];
  return ids
    .map((id) => GENEROS_TMDB_PT_BR[id])
    .filter((nome): nome is string => Boolean(nome));
}

function mapearDepartamento(departamento?: string): string {
  if (!departamento) return 'Artista';
  return DEPARTAMENTOS_PT_BR[departamento] ?? departamento;
}

function mapearItemTmdb(raw: TmdbSearchRawItem, filter: SearchFilter): SearchItem | null {
  const kind = filter === 'all' ? raw.media_type : filter;
  if (kind !== 'movie' && kind !== 'tv' && kind !== 'person') {
    return null;
  }

  if (kind === 'person') {
    const knownFor = Array.isArray(raw.known_for)
      ? raw.known_for
          .map((obra) => obra.title ?? obra.name ?? '')
          .filter((titulo) => titulo.length > 0)
          .slice(0, 2)
      : [];

    return {
      kind: 'person',
      id: raw.id,
      title: raw.name ?? raw.original_name ?? '',
      year: null,
      posterOrProfilePath: raw.profile_path ?? null,
      knownForDepartment: mapearDepartamento(raw.known_for_department),
      genresOrKnownFor: knownFor,
    };
  }

  if (kind === 'movie') {
    return {
      kind: 'movie',
      id: raw.id,
      title: raw.title ?? raw.original_title ?? '',
      year: extrairAno(raw.release_date),
      posterOrProfilePath: raw.poster_path ?? null,
      genresOrKnownFor: mapearGeneros(raw.genre_ids),
    };
  }

  return {
    kind: 'tv',
    id: raw.id,
    title: raw.name ?? raw.original_name ?? '',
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

  const token =
    opcoes?.token !== undefined ? opcoes.token : (Deno.env.get('TMDB_READ_TOKEN') ?? '');
  const allowMock =
    opcoes?.allowMock !== undefined
      ? opcoes.allowMock
      : Deno.env.get('ALLOW_MOCK_FALLBACK') === 'true';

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

  const fetchFn = opcoes?.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let resposta: Response;
  try {
    resposta = await fetchFn(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token.trim()}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
  } catch (err) {
    if ((err instanceof DOMException || err instanceof Error) && err.name === 'AbortError') {
      throw new ErroFuncao('tmdb_timeout', 504);
    }
    throw new ErroFuncao('tmdb_network_error', 502);
  } finally {
    clearTimeout(timeoutId);
  }

  if (!resposta.ok) {
    if (resposta.status === 429) {
      throw new ErroFuncao('tmdb_rate_limited', 429);
    }
    if (resposta.status === 401 || resposta.status === 403) {
      throw new ErroFuncao('tmdb_unauthorized', 502);
    }
    throw new ErroFuncao('tmdb_upstream_error', 502);
  }

  const payload = (await resposta.json()) as TmdbSearchRawResponse;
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
