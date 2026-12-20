import { criarClienteAdmin, exigirUsuario } from '../_shared/auth.ts';
import {
  ErroFuncao,
  erroResposta,
  jsonResposta,
  responderCors,
} from '../_shared/cors.ts';

export { ErroFuncao };

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_MODEL = 'google/gemini-2.5-flash';
const DEFAULT_DAILY_LIMIT = 100;
const MAX_TEXT_LENGTH = 5000;
const TIMEOUT_MS = 8000;
const SYSTEM_PROMPT =
  'Traduza o texto a seguir para português do Brasil natural. Mantenha nomes próprios de títulos, pessoas e personagens sem alterar. Devolva apenas o texto traduzido.';
const OPPENHEIMER_REVIEW_SNIPPET = 'Three hours that fly by';
const OPPENHEIMER_REVIEW_PT_BR =
  'Três horas que passam rápido. Cillian Murphy carrega o filme, e a parte final, com as audiências, me prendeu mais do que o teste da bomba.';

export type RespostaTranslate = {
  translatedText: string;
  cached: boolean;
  isMock?: boolean;
};

export type RegistroCacheTranslation = {
  sourceHash: string;
  sourceText: string;
  translatedText: string;
  model: string;
  createdAt?: string;
};

export type RepoTranslationsCache = {
  buscarPorHash(sourceHash: string): Promise<RegistroCacheTranslation | null>;
  contarTraducoesHoje(inicioDiaUtc: string): Promise<number>;
  salvar(registro: RegistroCacheTranslation): Promise<void>;
};

export type OpcoesTraducao = {
  apiKey?: string;
  model?: string;
  dailyLimit?: number;
  allowMock?: boolean;
  fetchImpl?: typeof fetch;
  repoCache?: RepoTranslationsCache | null;
};

type OpenRouterChoice = {
  message?: {
    content?: unknown;
  };
};

type OpenRouterResponseRaw = {
  choices?: unknown;
};

function parseDailyLimit(raw: string | undefined): number {
  const limpo = raw?.trim() ?? '';
  if (!limpo || !/^\d+$/.test(limpo)) {
    return DEFAULT_DAILY_LIMIT;
  }
  const parsed = Number.parseInt(limpo, 10);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : DEFAULT_DAILY_LIMIT;
}

function resolverConfiguracao(opcoes?: OpcoesTraducao) {
  const apiKey =
    opcoes?.apiKey !== undefined
      ? opcoes.apiKey
      : (Deno.env.get('OPENROUTER_API_KEY') ?? '');
  const modelEnv = Deno.env.get('OPENROUTER_MODEL')?.trim();
  const model = opcoes?.model?.trim() || modelEnv || DEFAULT_MODEL;
  const dailyLimit =
    opcoes?.dailyLimit !== undefined
      ? opcoes.dailyLimit
      : parseDailyLimit(Deno.env.get('TRANSLATE_DAILY_LIMIT'));
  const allowMock =
    opcoes?.allowMock !== undefined
      ? opcoes.allowMock
      : Deno.env.get('ALLOW_MOCK_FALLBACK') === 'true';

  return { apiKey, model, dailyLimit, allowMock };
}

function inicioDoDiaUtc(agora = new Date()): string {
  return new Date(
    Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), agora.getUTCDate(), 0, 0, 0, 0),
  ).toISOString();
}

/**
 * Calcula o hash SHA-256 em hexadecimal minúsculo de `${text}::pt-BR`.
 */
export async function calcularSourceHash(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(`${text}::pt-BR`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function criarRepoCachePadrao(): RepoTranslationsCache | null {
  const url = Deno.env.get('SUPABASE_URL')?.trim() ?? '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim() ?? '';
  if (!url || !serviceRoleKey) {
    return null;
  }

  const adminClient = criarClienteAdmin();
  return {
    async buscarPorHash(sourceHash) {
      const { data, error } = await adminClient
        .from('translations')
        .select('source_hash, source_text, translated_text, model, created_at')
        .eq('source_hash', sourceHash)
        .maybeSingle();

      if (error) {
        console.error('Erro ao consultar cache de translations:', error);
        return null;
      }
      if (!data) {
        return null;
      }

      return {
        sourceHash: String(data.source_hash),
        sourceText: String(data.source_text),
        translatedText: String(data.translated_text),
        model: String(data.model),
        createdAt: String(data.created_at),
      };
    },
    async contarTraducoesHoje(inicioDiaUtc) {
      const { count, error } = await adminClient
        .from('translations')
        .select('source_hash', { count: 'exact', head: true })
        .gte('created_at', inicioDiaUtc);

      if (error) {
        console.error('Erro ao contar traduções diárias em translations:', error);
        throw new ErroFuncao('daily_limit_check_failed', 500);
      }
      return count ?? 0;
    },
    async salvar(registro) {
      const { error } = await adminClient.from('translations').upsert(
        {
          source_hash: registro.sourceHash,
          source_text: registro.sourceText,
          translated_text: registro.translatedText,
          model: registro.model,
        },
        { onConflict: 'source_hash' },
      );

      if (error) {
        console.error('Erro ao gravar tradução em translations:', error);
      }
    },
  };
}

async function lerCacheComSeguranca(
  repoCache: RepoTranslationsCache,
  sourceHash: string,
): Promise<RegistroCacheTranslation | null> {
  try {
    return await repoCache.buscarPorHash(sourceHash);
  } catch (err) {
    console.error('Falha inesperada ao ler cache de translations:', err);
    return null;
  }
}

async function salvarCacheComSeguranca(
  repoCache: RepoTranslationsCache,
  registro: RegistroCacheTranslation,
): Promise<void> {
  try {
    await repoCache.salvar(registro);
  } catch (err) {
    console.error('Falha inesperada ao salvar cache em translations:', err);
  }
}

function traduzirMock(text: string): RespostaTranslate {
  if (text.includes(OPPENHEIMER_REVIEW_SNIPPET)) {
    return {
      translatedText: OPPENHEIMER_REVIEW_PT_BR,
      cached: false,
      isMock: true,
    };
  }
  return {
    translatedText: `[Traduzido (modo teste)] ${text}`,
    cached: false,
    isMock: true,
  };
}

async function chamarOpenRouter(
  text: string,
  params: { apiKey: string; model: string; fetchImpl: typeof fetch },
): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const resposta = await params.fetchImpl(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: params.model,
        temperature: 0.2,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: text },
        ],
      }),
      signal: controller.signal,
    });

    if (!resposta.ok) {
      if (resposta.status === 429) {
        throw new ErroFuncao('openrouter_rate_limited', 429);
      }
      if (resposta.status === 401 || resposta.status === 403) {
        throw new ErroFuncao('openrouter_unauthorized', 502);
      }
      throw new ErroFuncao('openrouter_upstream_error', 502);
    }

    const dados = (await resposta.json()) as OpenRouterResponseRaw;
    if (!dados || typeof dados !== 'object' || !Array.isArray(dados.choices)) {
      throw new ErroFuncao('openrouter_upstream_error', 502);
    }

    const primeira = dados.choices[0] as OpenRouterChoice | undefined;
    const conteudo = primeira?.message?.content;
    if (typeof conteudo !== 'string' || conteudo.trim().length === 0) {
      throw new ErroFuncao('openrouter_upstream_error', 502);
    }

    return conteudo.trim();
  } catch (err) {
    if (err instanceof ErroFuncao) {
      throw err;
    }
    if (
      (err instanceof DOMException || err instanceof Error) &&
      err.name === 'AbortError'
    ) {
      throw new ErroFuncao('openrouter_timeout', 504);
    }
    if (err instanceof SyntaxError) {
      throw new ErroFuncao('openrouter_upstream_error', 502);
    }
    throw new ErroFuncao('openrouter_network_error', 502);
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Traduz texto para português do Brasil com cache permanente em `translations`
 * (SHA-256 de `text + '::pt-BR'`) e limite diário de novas traduções.
 */
export async function traduzirTexto(
  params: { text: string },
  opcoes?: OpcoesTraducao,
): Promise<RespostaTranslate> {
  const textoBruto = typeof params.text === 'string' ? params.text : '';
  const texto = textoBruto.trim();
  if (texto.length === 0) {
    throw new ErroFuncao('invalid_text', 400);
  }
  if (textoBruto.length > MAX_TEXT_LENGTH || texto.length > MAX_TEXT_LENGTH) {
    throw new ErroFuncao('text_too_long', 400);
  }

  const sourceHash = await calcularSourceHash(texto);
  const repoCache =
    opcoes?.repoCache !== undefined ? opcoes.repoCache : criarRepoCachePadrao();

  if (repoCache) {
    const emCache = await lerCacheComSeguranca(repoCache, sourceHash);
    if (emCache) {
      return {
        translatedText: emCache.translatedText,
        cached: true,
      };
    }
  }

  const { apiKey, model, dailyLimit, allowMock } = resolverConfiguracao(opcoes);
  const chaveLimpa = apiKey.trim();

  if (!chaveLimpa && !allowMock) {
    throw new ErroFuncao('missing_api_key', 503);
  }

  if (repoCache) {
    const traducoesHoje = await repoCache.contarTraducoesHoje(inicioDoDiaUtc());
    if (traducoesHoje >= dailyLimit) {
      throw new ErroFuncao('daily_limit_exceeded', 429);
    }
  }

  if (!chaveLimpa) {
    return traduzirMock(texto);
  }

  const translatedText = await chamarOpenRouter(texto, {
    apiKey: chaveLimpa,
    model,
    fetchImpl: opcoes?.fetchImpl ?? fetch,
  });

  if (repoCache) {
    await salvarCacheComSeguranca(repoCache, {
      sourceHash,
      sourceText: texto,
      translatedText,
      model,
    });
  }

  return {
    translatedText,
    cached: false,
  };
}

/**
 * Handler HTTP principal da Edge Function `translate`.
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

    const resultado = await traduzirTexto({
      text: typeof body.text === 'string' ? body.text : '',
    });
    return jsonResposta(resultado, 200);
  } catch (err) {
    if (err instanceof ErroFuncao) {
      return erroResposta(err.code, err.status);
    }
    console.error('Erro inesperado na Edge Function translate:', err);
    return erroResposta('internal_error', 500);
  }
}

if (import.meta.main) {
  Deno.serve(handler);
}
