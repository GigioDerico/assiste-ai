import { criarClienteAdmin, exigirUsuario } from '../_shared/auth.ts';
import {
  ErroFuncao,
  erroResposta,
  jsonResposta,
  responderCors,
} from '../_shared/cors.ts';

export { ErroFuncao };

const OMDB_BASE_URL = 'https://www.omdbapi.com/';
const TIMEOUT_MS = 8000;
const CACHE_TTL_ENCONTRADO_MS = 7 * 24 * 60 * 60 * 1000;
const CACHE_TTL_NAO_ENCONTRADO_MS = 24 * 60 * 60 * 1000;
const IMDB_ID_REGEX = /^tt\d{5,12}$/;

export type RespostaRatings = {
  imdbId: string;
  imdbRating: number | null;
  imdbVotes: number | null;
  rottenTomatoes: number | null;
  metacritic: number | null;
  isMock?: boolean;
};

export type RegistroCacheRatings = {
  imdbId: string;
  imdbRating: number | null;
  imdbVotes: number | null;
  rottenTomatoes: number | null;
  metacritic: number | null;
  raw: unknown;
  fetchedAt: string;
};

export type RepoRatingsCache = {
  buscarPorImdbId(imdbId: string): Promise<RegistroCacheRatings | null>;
  salvar(registro: RegistroCacheRatings): Promise<void>;
};

type OmdbRatingItemRaw = {
  Source?: unknown;
  Value?: unknown;
};

type OmdbResponseRaw = {
  Response?: unknown;
  Error?: unknown;
  imdbRating?: unknown;
  imdbVotes?: unknown;
  Metascore?: unknown;
  Ratings?: unknown;
};

const MOCK_RATINGS: Record<string, Omit<RespostaRatings, 'imdbId' | 'isMock'>> = {
  tt15398776: {
    imdbRating: 8.3,
    imdbVotes: 954000,
    rottenTomatoes: 93,
    metacritic: 90,
  },
  tt2442560: {
    imdbRating: 8.7,
    imdbVotes: 710000,
    rottenTomatoes: 93,
    metacritic: 77,
  },
};

function buscarRatingsMock(imdbId: string): RespostaRatings {
  const especifico = MOCK_RATINGS[imdbId];
  if (especifico) {
    return {
      imdbId,
      ...especifico,
      isMock: true,
    };
  }
  return {
    imdbId,
    imdbRating: 7.8,
    imdbVotes: 120000,
    rottenTomatoes: 84,
    metacritic: 75,
    isMock: true,
  };
}

function resolverCredenciaisOmdb(opcoes?: { apiKey?: string; allowMock?: boolean }) {
  const apiKey =
    opcoes?.apiKey !== undefined ? opcoes.apiKey : (Deno.env.get('OMDB_API_KEY') ?? '');
  const allowMock =
    opcoes?.allowMock !== undefined
      ? opcoes.allowMock
      : Deno.env.get('ALLOW_MOCK_FALLBACK') === 'true';
  return { apiKey, allowMock };
}

function normalizarNumeroBanco(valor: unknown): number | null {
  if (typeof valor === 'number') {
    return Number.isFinite(valor) ? valor : null;
  }
  if (typeof valor === 'string' && valor.trim().length > 0) {
    const n = Number(valor);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function criarRepoCachePadrao(): RepoRatingsCache | null {
  const url = Deno.env.get('SUPABASE_URL')?.trim() ?? '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim() ?? '';
  if (!url || !serviceRoleKey) {
    return null;
  }

  const adminClient = criarClienteAdmin();
  return {
    async buscarPorImdbId(imdbId) {
      const { data, error } = await adminClient
        .from('external_ratings')
        .select(
          'imdb_id, imdb_rating, imdb_votes, rotten_tomatoes, metacritic, raw, fetched_at',
        )
        .eq('imdb_id', imdbId)
        .maybeSingle();

      if (error) {
        console.error('Erro ao consultar cache de external_ratings:', error);
        return null;
      }
      if (!data) {
        return null;
      }

      return {
        imdbId: String(data.imdb_id),
        imdbRating: normalizarNumeroBanco(data.imdb_rating),
        imdbVotes: normalizarNumeroBanco(data.imdb_votes),
        rottenTomatoes: normalizarNumeroBanco(data.rotten_tomatoes),
        metacritic: normalizarNumeroBanco(data.metacritic),
        raw: data.raw,
        fetchedAt: String(data.fetched_at),
      };
    },
    async salvar(registro) {
      const { error } = await adminClient.from('external_ratings').upsert(
        {
          imdb_id: registro.imdbId,
          imdb_rating: registro.imdbRating,
          imdb_votes: registro.imdbVotes,
          rotten_tomatoes: registro.rottenTomatoes,
          metacritic: registro.metacritic,
          raw: registro.raw ?? {},
          fetched_at: registro.fetchedAt,
        },
        { onConflict: 'imdb_id' },
      );

      if (error) {
        console.error('Erro ao gravar cache em external_ratings:', error);
      }
    },
  };
}

function cacheEstaFresco(registro: RegistroCacheRatings, agoraMs = Date.now()): boolean {
  const timestamp = Date.parse(registro.fetchedAt);
  if (!Number.isFinite(timestamp)) {
    return false;
  }

  const rawObj =
    registro.raw && typeof registro.raw === 'object'
      ? (registro.raw as Record<string, unknown>)
      : null;
  const responseFalse = rawObj?.Response === 'False';
  const algumaNotaExiste =
    registro.imdbRating !== null ||
    registro.rottenTomatoes !== null ||
    registro.metacritic !== null;

  const ttlMs =
    !responseFalse && algumaNotaExiste
      ? CACHE_TTL_ENCONTRADO_MS
      : CACHE_TTL_NAO_ENCONTRADO_MS;

  return agoraMs - timestamp < ttlMs;
}

async function lerCacheComSeguranca(
  repoCache: RepoRatingsCache,
  imdbId: string,
): Promise<RespostaRatings | null> {
  try {
    const registro = await repoCache.buscarPorImdbId(imdbId);
    if (!registro || !cacheEstaFresco(registro)) {
      return null;
    }
    return {
      imdbId: registro.imdbId,
      imdbRating: registro.imdbRating,
      imdbVotes: registro.imdbVotes,
      rottenTomatoes: registro.rottenTomatoes,
      metacritic: registro.metacritic,
    };
  } catch (err) {
    console.error('Falha inesperada ao ler cache de external_ratings:', err);
    return null;
  }
}

async function salvarCacheComSeguranca(
  repoCache: RepoRatingsCache,
  registro: RegistroCacheRatings,
): Promise<void> {
  try {
    await repoCache.salvar(registro);
  } catch (err) {
    console.error('Falha inesperada ao salvar cache em external_ratings:', err);
  }
}

function parseImdbRating(valor: unknown): number | null {
  if (typeof valor !== 'string') return null;
  const limpo = valor.trim();
  if (!limpo || limpo.toUpperCase() === 'N/A') return null;
  if (!/^\d+(?:\.\d+)?$/.test(limpo)) return null;
  const parsed = Number.parseFloat(limpo);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 10) return null;
  return Math.round(parsed * 10) / 10;
}

function parseImdbVotes(valor: unknown): number | null {
  if (typeof valor !== 'string') return null;
  const limpo = valor.trim();
  if (!limpo || limpo.toUpperCase() === 'N/A') return null;
  const semVirgulas = limpo.replaceAll(',', '');
  if (!/^\d+$/.test(semVirgulas)) return null;
  const parsed = Number.parseInt(semVirgulas, 10);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
}

function obterRatingsLista(raw: OmdbResponseRaw): OmdbRatingItemRaw[] {
  return Array.isArray(raw.Ratings) ? (raw.Ratings as OmdbRatingItemRaw[]) : [];
}

function parseRottenTomatoes(ratings: OmdbRatingItemRaw[]): number | null {
  const item = ratings.find((r) => r?.Source === 'Rotten Tomatoes');
  if (!item || typeof item.Value !== 'string') return null;
  const limpo = item.Value.trim();
  if (!limpo || limpo.toUpperCase() === 'N/A') return null;
  const semPorcento = limpo.replace('%', '').trim();
  if (!/^\d+$/.test(semPorcento)) return null;
  const parsed = Number.parseInt(semPorcento, 10);
  return Number.isInteger(parsed) && parsed >= 0 && parsed <= 100 ? parsed : null;
}

function parseMetacritic(
  metascore: unknown,
  ratings: OmdbRatingItemRaw[],
): number | null {
  if (typeof metascore === 'string') {
    const limpo = metascore.trim();
    if (limpo && limpo.toUpperCase() !== 'N/A' && /^\d+$/.test(limpo)) {
      const parsed = Number.parseInt(limpo, 10);
      if (Number.isInteger(parsed) && parsed >= 0 && parsed <= 100) {
        return parsed;
      }
    }
  }

  const item = ratings.find((r) => r?.Source === 'Metacritic');
  if (!item || typeof item.Value !== 'string') return null;
  const limpo = item.Value.trim();
  if (!limpo || limpo.toUpperCase() === 'N/A') return null;
  const match = limpo.match(/^(\d+)\s*\/\s*100$/);
  if (!match) return null;
  const parsed = Number.parseInt(match[1], 10);
  return Number.isInteger(parsed) && parsed >= 0 && parsed <= 100 ? parsed : null;
}

function mapearRespostaOmdb(imdbId: string, raw: OmdbResponseRaw): RespostaRatings {
  if (raw.Response === 'False') {
    return {
      imdbId,
      imdbRating: null,
      imdbVotes: null,
      rottenTomatoes: null,
      metacritic: null,
    };
  }

  const ratings = obterRatingsLista(raw);
  return {
    imdbId,
    imdbRating: parseImdbRating(raw.imdbRating),
    imdbVotes: parseImdbVotes(raw.imdbVotes),
    rottenTomatoes: parseRottenTomatoes(ratings),
    metacritic: parseMetacritic(raw.Metascore, ratings),
  };
}

async function buscarJsonOmdb(
  url: string,
  fetchFn: typeof fetch,
): Promise<OmdbResponseRaw> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const resposta = await fetchFn(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    if (!resposta.ok) {
      if (resposta.status === 429) {
        throw new ErroFuncao('omdb_rate_limited', 429);
      }
      if (resposta.status === 401 || resposta.status === 403) {
        throw new ErroFuncao('omdb_unauthorized', 502);
      }
      throw new ErroFuncao('omdb_upstream_error', 502);
    }

    const dados = await resposta.json();
    if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
      throw new ErroFuncao('omdb_upstream_error', 502);
    }
    return dados as OmdbResponseRaw;
  } catch (err) {
    if (err instanceof ErroFuncao) {
      throw err;
    }
    if (
      (err instanceof DOMException || err instanceof Error) &&
      err.name === 'AbortError'
    ) {
      throw new ErroFuncao('omdb_timeout', 504);
    }
    if (err instanceof SyntaxError) {
      throw new ErroFuncao('omdb_upstream_error', 502);
    }
    throw new ErroFuncao('omdb_network_error', 502);
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Busca notas externas (IMDb, Rotten Tomatoes, Metacritic) via cache em
 * `external_ratings` (7 dias encontrado, 1 dia não encontrado) ou OMDb API.
 */
export async function buscarNotasExternas(
  params: { imdbId: string },
  opcoes?: {
    apiKey?: string;
    allowMock?: boolean;
    fetchImpl?: typeof fetch;
    repoCache?: RepoRatingsCache | null;
  },
): Promise<RespostaRatings> {
  const imdbId = typeof params.imdbId === 'string' ? params.imdbId.trim() : '';
  if (!IMDB_ID_REGEX.test(imdbId)) {
    throw new ErroFuncao('invalid_imdb_id', 400);
  }

  const { apiKey, allowMock } = resolverCredenciaisOmdb(opcoes);
  if (!apiKey.trim()) {
    if (allowMock) {
      return buscarRatingsMock(imdbId);
    }
    throw new ErroFuncao('missing_api_key', 503);
  }

  const repoCache =
    opcoes?.repoCache !== undefined ? opcoes.repoCache : criarRepoCachePadrao();

  if (repoCache) {
    const emCache = await lerCacheComSeguranca(repoCache, imdbId);
    if (emCache) {
      return emCache;
    }
  }

  const url = `${OMDB_BASE_URL}?i=${encodeURIComponent(imdbId)}&apikey=${encodeURIComponent(
    apiKey.trim(),
  )}`;
  const raw = await buscarJsonOmdb(url, opcoes?.fetchImpl ?? fetch);
  const resultado = mapearRespostaOmdb(imdbId, raw);

  if (repoCache) {
    await salvarCacheComSeguranca(repoCache, {
      ...resultado,
      raw,
      fetchedAt: new Date().toISOString(),
    });
  }

  return resultado;
}

/**
 * Handler HTTP principal da Edge Function `ratings`.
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
      const parsed = await req.json();
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new ErroFuncao('invalid_json', 400);
      }
      body = parsed as Record<string, unknown>;
    } catch (err) {
      if (err instanceof ErroFuncao) throw err;
      throw new ErroFuncao('invalid_json', 400);
    }

    const resultado = await buscarNotasExternas({
      imdbId: typeof body.imdbId === 'string' ? body.imdbId : '',
    });
    return jsonResposta(resultado, 200);
  } catch (err) {
    if (err instanceof ErroFuncao) {
      return erroResposta(err.code, err.status);
    }
    console.error('Erro inesperado na Edge Function ratings:', err);
    return erroResposta('internal_error', 500);
  }
}

if (import.meta.main) {
  Deno.serve(handler);
}
