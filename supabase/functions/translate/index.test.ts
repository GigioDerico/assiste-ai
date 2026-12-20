import { assertEquals, assertRejects } from 'jsr:@std/assert';
import {
  ErroFuncao,
  handler,
  type RegistroCacheTranslation,
  type RepoTranslationsCache,
  traduzirTexto,
} from './index.ts';

async function sha256PtBrHex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(`${text}::pt-BR`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.test(
  'validação rejeita texto vazio (400 invalid_text) e texto > 5000 chars (400 text_too_long)',
  async () => {
    for (const text of ['', '   ', '\n\t  ']) {
      const err = await assertRejects(
        () =>
          traduzirTexto(
            { text },
            { apiKey: 'or-key', allowMock: false, repoCache: null },
          ),
        ErroFuncao,
      );
      assertEquals(err.status, 400);
      assertEquals(err.code, 'invalid_text');
    }

    const longo = 'a'.repeat(5001);
    const errLongo = await assertRejects(
      () =>
        traduzirTexto(
          { text: longo },
          { apiKey: 'or-key', allowMock: false, repoCache: null },
        ),
      ErroFuncao,
    );
    assertEquals(errLongo.status, 400);
    assertEquals(errLongo.code, 'text_too_long');
  },
);

Deno.test(
  'cache hit por SHA-256 ignora limite diário e não chama OpenRouter',
  async () => {
    const texto = 'An ordinary man faces an extraordinary dilemma.';
    const hashEsperado = await sha256PtBrHex(texto);
    let hashConsultado = '';
    let contagemChamada = false;
    let fetchChamado = false;
    let salvarChamado = false;

    const repoCache: RepoTranslationsCache = {
      buscarPorHash: (sourceHash) => {
        hashConsultado = sourceHash;
        return Promise.resolve({
          sourceHash,
          sourceText: texto,
          translatedText: 'Um homem comum enfrenta um dilema extraordinário.',
          model: 'google/gemini-2.5-flash',
          createdAt: '2026-01-01T00:00:00.000Z',
        });
      },
      contarTraducoesHoje: () => {
        contagemChamada = true;
        return Promise.resolve(999);
      },
      salvar: () => {
        salvarChamado = true;
        return Promise.resolve();
      },
    };

    const fakeFetch: typeof fetch = () => {
      fetchChamado = true;
      return Promise.reject(new Error('OpenRouter não deveria ser chamado em cache hit'));
    };

    const res = await traduzirTexto(
      { text: texto },
      {
        apiKey: 'or-key',
        dailyLimit: 100,
        allowMock: false,
        fetchImpl: fakeFetch,
        repoCache,
      },
    );

    assertEquals(hashConsultado, hashEsperado);
    assertEquals(contagemChamada, false);
    assertEquals(fetchChamado, false);
    assertEquals(salvarChamado, false);
    assertEquals(res, {
      translatedText: 'Um homem comum enfrenta um dilema extraordinário.',
      cached: true,
    });
  },
);

Deno.test(
  'limite diário excedido retorna 429 daily_limit_exceeded sem chamar OpenRouter',
  async () => {
    let fetchChamado = false;
    let inicioDiaRecebido = '';

    const repoCache: RepoTranslationsCache = {
      buscarPorHash: () => Promise.resolve(null),
      contarTraducoesHoje: (inicioDiaUtc) => {
        inicioDiaRecebido = inicioDiaUtc;
        return Promise.resolve(100);
      },
      salvar: () => Promise.resolve(),
    };

    const fakeFetch: typeof fetch = () => {
      fetchChamado = true;
      return Promise.reject(
        new Error('OpenRouter não deveria ser chamado acima do limite diário'),
      );
    };

    const err = await assertRejects(
      () =>
        traduzirTexto(
          { text: 'New review text to translate' },
          {
            apiKey: 'or-key',
            dailyLimit: 100,
            allowMock: false,
            fetchImpl: fakeFetch,
            repoCache,
          },
        ),
      ErroFuncao,
    );

    assertEquals(err.status, 429);
    assertEquals(err.code, 'daily_limit_exceeded');
    assertEquals(fetchChamado, false);
    assertEquals(inicioDiaRecebido.endsWith('T00:00:00.000Z'), true);
  },
);

Deno.test(
  'OpenRouter live com fetchImpl traduz, envia prompt/modelo corretos e grava em cache',
  async () => {
    const texto = 'Three hours that fly by.';
    const hashEsperado = await sha256PtBrHex(texto);
    const salvos: RegistroCacheTranslation[] = [];
    let capturedUrl = '';
    const captured: { headers?: Headers; body?: Record<string, unknown> } = {};

    const repoCache: RepoTranslationsCache = {
      buscarPorHash: () => Promise.resolve(null),
      contarTraducoesHoje: () => Promise.resolve(42),
      salvar: (registro) => {
        salvos.push(registro);
        return Promise.resolve();
      },
    };

    const fakeFetch: typeof fetch = (input, init) => {
      capturedUrl = String(input);
      captured.headers = new Headers(init?.headers);
      captured.body = JSON.parse(String(init?.body)) as Record<string, unknown>;
      assertEquals(init?.method, 'POST');
      assertEquals(init?.signal instanceof AbortSignal, true);

      return Promise.resolve(
        new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: 'Três horas que passam voando.',
                },
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    };

    const res = await traduzirTexto(
      { text: texto },
      {
        apiKey: 'or-secret-123',
        model: 'google/gemini-2.5-flash',
        dailyLimit: 100,
        allowMock: false,
        fetchImpl: fakeFetch,
        repoCache,
      },
    );

    assertEquals(capturedUrl, 'https://openrouter.ai/api/v1/chat/completions');
    assertEquals(captured.headers?.get('Authorization'), 'Bearer or-secret-123');
    assertEquals(captured.headers?.get('Content-Type'), 'application/json');
    assertEquals(captured.body?.model, 'google/gemini-2.5-flash');
    assertEquals(captured.body?.temperature, 0.2);
    assertEquals(captured.body?.messages, [
      {
        role: 'system',
        content:
          'Traduza o texto a seguir para português do Brasil natural. Mantenha nomes próprios de títulos, pessoas e personagens sem alterar. Devolva apenas o texto traduzido.',
      },
      {
        role: 'user',
        content: texto,
      },
    ]);

    assertEquals(res, {
      translatedText: 'Três horas que passam voando.',
      cached: false,
    });

    assertEquals(salvos.length, 1);
    assertEquals(salvos[0], {
      sourceHash: hashEsperado,
      sourceText: texto,
      translatedText: 'Três horas que passam voando.',
      model: 'google/gemini-2.5-flash',
    });
  },
);

Deno.test(
  'mock fallback retorna tradução exata de Oppenheimer e fallback limpo sem gravar no cache',
  async () => {
    let salvarChamado = false;
    const repoCache: RepoTranslationsCache = {
      buscarPorHash: () => Promise.resolve(null),
      contarTraducoesHoje: () => Promise.resolve(0),
      salvar: () => {
        salvarChamado = true;
        return Promise.resolve();
      },
    };

    const resOppenheimer = await traduzirTexto(
      {
        text: 'Three hours that fly by. Cillian Murphy carries the film, and the final stretch with the hearings gripped me more than the bomb test itself.',
      },
      { apiKey: '', allowMock: true, repoCache },
    );

    assertEquals(resOppenheimer, {
      translatedText:
        'Três horas que passam rápido. Cillian Murphy carrega o filme, e a parte final, com as audiências, me prendeu mais do que o teste da bomba.',
      cached: false,
      isMock: true,
    });

    const resOutro = await traduzirTexto(
      { text: 'Irish actor known for Peaky Blinders.' },
      { apiKey: '', allowMock: true, repoCache },
    );

    assertEquals(resOutro, {
      translatedText: '[Traduzido (modo teste)] Irish actor known for Peaky Blinders.',
      cached: false,
      isMock: true,
    });
    assertEquals(salvarChamado, false);
  },
);

Deno.test(
  'lança ErroFuncao 503 missing_api_key quando !apiKey e allowMock=false',
  async () => {
    const err = await assertRejects(
      () =>
        traduzirTexto(
          { text: 'Some text in English' },
          { apiKey: '', allowMock: false, repoCache: null },
        ),
      ErroFuncao,
    );
    assertEquals(err.status, 503);
    assertEquals(err.code, 'missing_api_key');
  },
);

Deno.test(
  'retorna 504 openrouter_timeout quando fetch ou response.json() sofre AbortError',
  async () => {
    const abortingFetch: typeof fetch = (_input, init) => {
      assertEquals(init?.signal instanceof AbortSignal, true);
      return Promise.reject(new DOMException('The operation was aborted.', 'AbortError'));
    };

    const errFetch = await assertRejects(
      () =>
        traduzirTexto(
          { text: 'Timeout test text' },
          {
            apiKey: 'or-key',
            allowMock: false,
            fetchImpl: abortingFetch,
            repoCache: null,
          },
        ),
      ErroFuncao,
    );
    assertEquals(errFetch.status, 504);
    assertEquals(errFetch.code, 'openrouter_timeout');

    const fetchJsonTimeout: typeof fetch = () =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () =>
          Promise.reject(new DOMException('The operation was aborted.', 'AbortError')),
      } as Response);

    const errJson = await assertRejects(
      () =>
        traduzirTexto(
          { text: 'Timeout test json' },
          {
            apiKey: 'or-key',
            allowMock: false,
            fetchImpl: fetchJsonTimeout,
            repoCache: null,
          },
        ),
      ErroFuncao,
    );
    assertEquals(errJson.status, 504);
    assertEquals(errJson.code, 'openrouter_timeout');
  },
);

Deno.test(
  'handler responde 204 para OPTIONS, 405 para GET e 401 sem Authorization Bearer',
  async () => {
    const corsRes = await handler(
      new Request('http://localhost/functions/v1/translate', { method: 'OPTIONS' }),
    );
    assertEquals(corsRes.status, 204);
    assertEquals(corsRes.headers.get('Access-Control-Allow-Origin'), '*');

    const getRes = await handler(
      new Request('http://localhost/functions/v1/translate', { method: 'GET' }),
    );
    assertEquals(getRes.status, 405);
    assertEquals(await getRes.json(), { error: 'method_not_allowed' });

    const unauthRes = await handler(
      new Request('http://localhost/functions/v1/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'Hello' }),
      }),
    );
    assertEquals(unauthRes.status, 401);
    assertEquals(await unauthRes.json(), { error: 'unauthorized' });
  },
);

Deno.test(
  'respeita OPENROUTER_MODEL e TRANSLATE_DAILY_LIMIT de variáveis de ambiente',
  async () => {
    const modelAnterior = Deno.env.get('OPENROUTER_MODEL');
    const limitAnterior = Deno.env.get('TRANSLATE_DAILY_LIMIT');

    try {
      Deno.env.set('OPENROUTER_MODEL', 'openai/gpt-4o-mini');
      Deno.env.set('TRANSLATE_DAILY_LIMIT', '5');

      let modeloEnviado = '';
      const fakeFetch: typeof fetch = (_input, init) => {
        const body = JSON.parse(String(init?.body)) as { model?: string };
        modeloEnviado = body.model ?? '';
        return Promise.resolve(
          new Response(
            JSON.stringify({ choices: [{ message: { content: 'Olá mundo' } }] }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      };

      const repoPermitido: RepoTranslationsCache = {
        buscarPorHash: () => Promise.resolve(null),
        contarTraducoesHoje: () => Promise.resolve(4),
        salvar: () => Promise.resolve(),
      };

      const okRes = await traduzirTexto(
        { text: 'Hello world' },
        {
          apiKey: 'or-key',
          allowMock: false,
          fetchImpl: fakeFetch,
          repoCache: repoPermitido,
        },
      );
      assertEquals(modeloEnviado, 'openai/gpt-4o-mini');
      assertEquals(okRes, { translatedText: 'Olá mundo', cached: false });

      const repoBloqueado: RepoTranslationsCache = {
        buscarPorHash: () => Promise.resolve(null),
        contarTraducoesHoje: () => Promise.resolve(5),
        salvar: () => Promise.resolve(),
      };

      const err = await assertRejects(
        () =>
          traduzirTexto(
            { text: 'Another text' },
            {
              apiKey: 'or-key',
              allowMock: false,
              fetchImpl: fakeFetch,
              repoCache: repoBloqueado,
            },
          ),
        ErroFuncao,
      );
      assertEquals(err.status, 429);
      assertEquals(err.code, 'daily_limit_exceeded');
    } finally {
      if (modelAnterior === undefined) Deno.env.delete('OPENROUTER_MODEL');
      else Deno.env.set('OPENROUTER_MODEL', modelAnterior);

      if (limitAnterior === undefined) Deno.env.delete('TRANSLATE_DAILY_LIMIT');
      else Deno.env.set('TRANSLATE_DAILY_LIMIT', limitAnterior);
    }
  },
);

Deno.test(
  'mapeia erros upstream do OpenRouter (429 -> 429, 500 -> 502, resposta vazia -> 502)',
  async () => {
    const fetch429: typeof fetch = () =>
      Promise.resolve(new Response('rate limit', { status: 429 }));
    const err429 = await assertRejects(
      () =>
        traduzirTexto(
          { text: 'Rate limited' },
          { apiKey: 'or-key', allowMock: false, fetchImpl: fetch429, repoCache: null },
        ),
      ErroFuncao,
    );
    assertEquals(err429.status, 429);
    assertEquals(err429.code, 'openrouter_rate_limited');

    const fetch500: typeof fetch = () =>
      Promise.resolve(new Response('server err', { status: 500 }));
    const err500 = await assertRejects(
      () =>
        traduzirTexto(
          { text: 'Server error' },
          { apiKey: 'or-key', allowMock: false, fetchImpl: fetch500, repoCache: null },
        ),
      ErroFuncao,
    );
    assertEquals(err500.status, 502);
    assertEquals(err500.code, 'openrouter_upstream_error');

    const fetchVazio: typeof fetch = () =>
      Promise.resolve(
        new Response(JSON.stringify({ choices: [{ message: { content: '   ' } }] }), {
          status: 200,
        }),
      );
    const errVazio = await assertRejects(
      () =>
        traduzirTexto(
          { text: 'Empty choice' },
          { apiKey: 'or-key', allowMock: false, fetchImpl: fetchVazio, repoCache: null },
        ),
      ErroFuncao,
    );
    assertEquals(errVazio.status, 502);
    assertEquals(errVazio.code, 'openrouter_upstream_error');
  },
);
