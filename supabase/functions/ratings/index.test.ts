import { assertEquals, assertRejects } from 'jsr:@std/assert';
import {
  buscarNotasExternas,
  ErroFuncao,
  handler,
  type RegistroCacheRatings,
  type RepoRatingsCache,
} from './index.ts';

Deno.test(
  'parser OMDb converte "N/A", "93%", "954,120", "8.3" e Metascore / Ratings',
  async () => {
    let requestedUrl = '';
    const salvos: RegistroCacheRatings[] = [];

    const repoCache: RepoRatingsCache = {
      buscarPorImdbId: () => Promise.resolve(null),
      salvar: (registro) => {
        salvos.push(registro);
        return Promise.resolve();
      },
    };

    const fakeFetch: typeof fetch = (input) => {
      requestedUrl = String(input);
      return Promise.resolve(
        new Response(
          JSON.stringify({
            Response: 'True',
            imdbID: 'tt15398776',
            imdbRating: '8.3',
            imdbVotes: '954,120',
            Metascore: 'N/A',
            Ratings: [
              { Source: 'Internet Movie Database', Value: '8.3/10' },
              { Source: 'Rotten Tomatoes', Value: '93%' },
              { Source: 'Metacritic', Value: '90/100' },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    };

    const res = await buscarNotasExternas(
      { imdbId: 'tt15398776' },
      { apiKey: 'omdb-secret-key', allowMock: false, fetchImpl: fakeFetch, repoCache },
    );

    assertEquals(
      requestedUrl,
      'https://www.omdbapi.com/?i=tt15398776&apikey=omdb-secret-key',
    );
    assertEquals(res, {
      imdbId: 'tt15398776',
      imdbRating: 8.3,
      imdbVotes: 954120,
      rottenTomatoes: 93,
      metacritic: 90,
    });
    assertEquals(salvos.length, 1);
    assertEquals(salvos[0].imdbId, 'tt15398776');
    assertEquals(salvos[0].imdbRating, 8.3);
    assertEquals(salvos[0].imdbVotes, 954120);
    assertEquals(salvos[0].rottenTomatoes, 93);
    assertEquals(salvos[0].metacritic, 90);
  },
);

Deno.test(
  'parser OMDb converte campos "N/A" para null e prioriza Metascore numérico',
  async () => {
    const fakeFetch: typeof fetch = () =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            Response: 'True',
            imdbID: 'tt0000123',
            imdbRating: 'N/A',
            imdbVotes: 'N/A',
            Metascore: '77',
            Ratings: [{ Source: 'Rotten Tomatoes', Value: 'N/A' }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    const res = await buscarNotasExternas(
      { imdbId: 'tt0000123' },
      {
        apiKey: 'omdb-secret-key',
        allowMock: false,
        fetchImpl: fakeFetch,
        repoCache: null,
      },
    );

    assertEquals(res, {
      imdbId: 'tt0000123',
      imdbRating: null,
      imdbVotes: null,
      rottenTomatoes: null,
      metacritic: 77,
    });
  },
);

Deno.test(
  'parser OMDb salva resultado com Response="False" no cache e retorna notas nulas',
  async () => {
    const salvos: RegistroCacheRatings[] = [];
    const repoCache: RepoRatingsCache = {
      buscarPorImdbId: () => Promise.resolve(null),
      salvar: (registro) => {
        salvos.push(registro);
        return Promise.resolve();
      },
    };

    const fakeFetch: typeof fetch = () =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            Response: 'False',
            Error: 'Incorrect IMDb ID.',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    const res = await buscarNotasExternas(
      { imdbId: 'tt9999999' },
      { apiKey: 'omdb-secret-key', allowMock: false, fetchImpl: fakeFetch, repoCache },
    );

    assertEquals(res, {
      imdbId: 'tt9999999',
      imdbRating: null,
      imdbVotes: null,
      rottenTomatoes: null,
      metacritic: null,
    });
    assertEquals(salvos.length, 1);
    assertEquals((salvos[0].raw as { Response?: string })?.Response, 'False');
  },
);

Deno.test('cache hit de 7 dias retorna imediatamente sem chamar OMDb', async () => {
  let fetchChamado = false;
  let salvarChamado = false;
  const seisDiasAtras = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString();

  const repoCache: RepoRatingsCache = {
    buscarPorImdbId: () =>
      Promise.resolve({
        imdbId: 'tt15398776',
        imdbRating: 8.3,
        imdbVotes: 954120,
        rottenTomatoes: 93,
        metacritic: 90,
        raw: { Response: 'True' },
        fetchedAt: seisDiasAtras,
      }),
    salvar: () => {
      salvarChamado = true;
      return Promise.resolve();
    },
  };

  const fakeFetch: typeof fetch = () => {
    fetchChamado = true;
    return Promise.reject(new Error('fetch não deveria ser chamado em cache hit'));
  };

  const res = await buscarNotasExternas(
    { imdbId: 'tt15398776' },
    { apiKey: 'omdb-secret-key', allowMock: false, fetchImpl: fakeFetch, repoCache },
  );

  assertEquals(fetchChamado, false);
  assertEquals(salvarChamado, false);
  assertEquals(res, {
    imdbId: 'tt15398776',
    imdbRating: 8.3,
    imdbVotes: 954120,
    rottenTomatoes: 93,
    metacritic: 90,
  });
});

Deno.test('cache expirado (>= 7 dias) rebusca na OMDb e atualiza cache', async () => {
  let fetchChamado = false;
  let salvarChamado = false;
  const seteDiasAtras = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const repoCache: RepoRatingsCache = {
    buscarPorImdbId: () =>
      Promise.resolve({
        imdbId: 'tt15398776',
        imdbRating: 8.1,
        imdbVotes: 500000,
        rottenTomatoes: 90,
        metacritic: 88,
        raw: { Response: 'True' },
        fetchedAt: seteDiasAtras,
      }),
    salvar: () => {
      salvarChamado = true;
      return Promise.resolve();
    },
  };

  const fakeFetch: typeof fetch = () => {
    fetchChamado = true;
    return Promise.resolve(
      new Response(
        JSON.stringify({
          Response: 'True',
          imdbRating: '8.3',
          imdbVotes: '954,120',
          Metascore: '90',
          Ratings: [{ Source: 'Rotten Tomatoes', Value: '93%' }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
  };

  const res = await buscarNotasExternas(
    { imdbId: 'tt15398776' },
    { apiKey: 'omdb-secret-key', allowMock: false, fetchImpl: fakeFetch, repoCache },
  );

  assertEquals(fetchChamado, true);
  assertEquals(salvarChamado, true);
  assertEquals(res.imdbRating, 8.3);
});

Deno.test(
  'cache de 1 dia para não encontrado (Response="False" ou todas notas nulas): hit < 24h e expirado >= 24h',
  async () => {
    let fetchChamado = false;
    const dozeHorasAtras = new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString();

    const repoCacheFresco: RepoRatingsCache = {
      buscarPorImdbId: () =>
        Promise.resolve({
          imdbId: 'tt9999999',
          imdbRating: null,
          imdbVotes: null,
          rottenTomatoes: null,
          metacritic: null,
          raw: { Response: 'False' },
          fetchedAt: dozeHorasAtras,
        }),
      salvar: () => Promise.resolve(),
    };

    const resHit = await buscarNotasExternas(
      { imdbId: 'tt9999999' },
      {
        apiKey: 'omdb-secret-key',
        allowMock: false,
        fetchImpl: () => {
          fetchChamado = true;
          return Promise.reject(new Error('não deveria chamar OMDb dentro de 1 dia'));
        },
        repoCache: repoCacheFresco,
      },
    );
    assertEquals(fetchChamado, false);
    assertEquals(resHit.imdbRating, null);

    const vinteQuatroHorasAtras = new Date(
      Date.now() - 24 * 60 * 60 * 1000,
    ).toISOString();
    const repoCacheExpirado: RepoRatingsCache = {
      buscarPorImdbId: () =>
        Promise.resolve({
          imdbId: 'tt9999999',
          imdbRating: null,
          imdbVotes: null,
          rottenTomatoes: null,
          metacritic: null,
          raw: { Response: 'True' },
          fetchedAt: vinteQuatroHorasAtras,
        }),
      salvar: () => Promise.resolve(),
    };

    const resExpirado = await buscarNotasExternas(
      { imdbId: 'tt9999999' },
      {
        apiKey: 'omdb-secret-key',
        allowMock: false,
        fetchImpl: () => {
          fetchChamado = true;
          return Promise.resolve(
            new Response(
              JSON.stringify({
                Response: 'True',
                imdbRating: '7.5',
                imdbVotes: '1,200',
                Metascore: '70',
                Ratings: [{ Source: 'Rotten Tomatoes', Value: '80%' }],
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
          );
        },
        repoCache: repoCacheExpirado,
      },
    );
    assertEquals(fetchChamado, true);
    assertEquals(resExpirado, {
      imdbId: 'tt9999999',
      imdbRating: 7.5,
      imdbVotes: 1200,
      rottenTomatoes: 80,
      metacritic: 70,
    });
  },
);

Deno.test(
  'retorna mocks para tt15398776, tt2442560 e outro tt válido quando !apiKey e allowMock=true',
  async () => {
    const opp = await buscarNotasExternas(
      { imdbId: 'tt15398776' },
      { apiKey: '', allowMock: true, repoCache: null },
    );
    assertEquals(opp, {
      imdbId: 'tt15398776',
      imdbRating: 8.3,
      imdbVotes: 954000,
      rottenTomatoes: 93,
      metacritic: 90,
      isMock: true,
    });

    const peaky = await buscarNotasExternas(
      { imdbId: 'tt2442560' },
      { apiKey: '', allowMock: true, repoCache: null },
    );
    assertEquals(peaky, {
      imdbId: 'tt2442560',
      imdbRating: 8.7,
      imdbVotes: 710000,
      rottenTomatoes: 93,
      metacritic: 77,
      isMock: true,
    });

    const outro = await buscarNotasExternas(
      { imdbId: 'tt11280740' },
      { apiKey: '', allowMock: true, repoCache: null },
    );
    assertEquals(outro, {
      imdbId: 'tt11280740',
      imdbRating: 7.8,
      imdbVotes: 120000,
      rottenTomatoes: 84,
      metacritic: 75,
      isMock: true,
    });
  },
);

Deno.test(
  'lança ErroFuncao 503 missing_api_key quando !apiKey e allowMock=false',
  async () => {
    const err = await assertRejects(
      () =>
        buscarNotasExternas(
          { imdbId: 'tt15398776' },
          { apiKey: '', allowMock: false, repoCache: null },
        ),
      ErroFuncao,
    );
    assertEquals(err.status, 503);
    assertEquals(err.code, 'missing_api_key');
  },
);

Deno.test('lança ErroFuncao 400 invalid_imdb_id para imdbId inválido', async () => {
  for (const imdbId of [
    '',
    '123456',
    'tt1234',
    'nm15398776',
    'tt1234567890123',
    'tt1539877a',
  ]) {
    const err = await assertRejects(
      () =>
        buscarNotasExternas({ imdbId }, { apiKey: '', allowMock: true, repoCache: null }),
      ErroFuncao,
    );
    assertEquals(err.status, 400);
    assertEquals(err.code, 'invalid_imdb_id');
  }
});

Deno.test(
  'retorna 504 omdb_timeout quando fetch ou response.json() sofre AbortError',
  async () => {
    const abortingFetch: typeof fetch = (_input, init) => {
      assertEquals(init?.signal instanceof AbortSignal, true);
      return Promise.reject(new DOMException('The operation was aborted.', 'AbortError'));
    };

    const errFetch = await assertRejects(
      () =>
        buscarNotasExternas(
          { imdbId: 'tt15398776' },
          {
            apiKey: 'omdb-secret-key',
            allowMock: false,
            fetchImpl: abortingFetch,
            repoCache: null,
          },
        ),
      ErroFuncao,
    );
    assertEquals(errFetch.status, 504);
    assertEquals(errFetch.code, 'omdb_timeout');

    const fetchJsonTimeout: typeof fetch = () =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () =>
          Promise.reject(new DOMException('The operation was aborted.', 'AbortError')),
      } as Response);

    const errJson = await assertRejects(
      () =>
        buscarNotasExternas(
          { imdbId: 'tt15398776' },
          {
            apiKey: 'omdb-secret-key',
            allowMock: false,
            fetchImpl: fetchJsonTimeout,
            repoCache: null,
          },
        ),
      ErroFuncao,
    );
    assertEquals(errJson.status, 504);
    assertEquals(errJson.code, 'omdb_timeout');
  },
);

Deno.test(
  'handler responde 204 para OPTIONS, 405 para GET e 401 sem Authorization Bearer',
  async () => {
    const corsRes = await handler(
      new Request('http://localhost/functions/v1/ratings', { method: 'OPTIONS' }),
    );
    assertEquals(corsRes.status, 204);
    assertEquals(corsRes.headers.get('Access-Control-Allow-Origin'), '*');

    const getRes = await handler(
      new Request('http://localhost/functions/v1/ratings', { method: 'GET' }),
    );
    assertEquals(getRes.status, 405);
    assertEquals(await getRes.json(), { error: 'method_not_allowed' });

    const unauthRes = await handler(
      new Request('http://localhost/functions/v1/ratings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imdbId: 'tt15398776' }),
      }),
    );
    assertEquals(unauthRes.status, 401);
    assertEquals(await unauthRes.json(), { error: 'unauthorized' });
  },
);
