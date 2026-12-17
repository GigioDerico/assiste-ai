import { assertEquals, assertRejects } from 'jsr:@std/assert';
import { buscarNoTmdb, ErroFuncao, handler } from './index.ts';

Deno.test('retorna resultados mockados para cillian quando ALLOW_MOCK_FALLBACK=true', async () => {
  const res = await buscarNoTmdb(
    { query: 'cillian', filter: 'all', page: 1 },
    { token: '', allowMock: true },
  );

  assertEquals(res.isMock, true);
  assertEquals(res.page, 1);
  assertEquals(
    res.results.some((r) => r.kind === 'person' && r.title === 'Cillian Murphy'),
    true,
  );
  assertEquals(
    res.results.some((r) => r.kind === 'movie' && r.title === 'Oppenheimer'),
    true,
  );
  assertEquals(
    res.results.some((r) => r.kind === 'tv' && r.title === 'Peaky Blinders'),
    true,
  );
  assertEquals(
    res.results.some((r) => r.kind === 'movie' && r.title === 'Pequenas Coisas Como Estas'),
    true,
  );
  assertEquals(
    res.results.some((r) => r.kind === 'movie' && r.title === 'Extermínio'),
    true,
  );
});

Deno.test('retorna resultados mockados para oppenheimer', async () => {
  const res = await buscarNoTmdb(
    { query: 'oppenheimer', filter: 'all', page: 1 },
    { token: '', allowMock: true },
  );

  assertEquals(res.isMock, true);
  assertEquals(res.results.length >= 1, true);
  assertEquals(res.results[0], {
    kind: 'movie',
    id: 872585,
    title: 'Oppenheimer',
    year: 2023,
    posterOrProfilePath: null,
    genresOrKnownFor: ['Drama', 'História'],
  });
});

Deno.test('filtra resultados mockados por movie e person', async () => {
  const movies = await buscarNoTmdb(
    { query: 'cillian', filter: 'movie', page: 1 },
    { token: '', allowMock: true },
  );
  assertEquals(movies.results.length > 0, true);
  assertEquals(movies.results.every((r) => r.kind === 'movie'), true);

  const people = await buscarNoTmdb(
    { query: 'cillian', filter: 'person', page: 1 },
    { token: '', allowMock: true },
  );
  assertEquals(people.results, [
    {
      kind: 'person',
      id: 2037,
      title: 'Cillian Murphy',
      year: null,
      posterOrProfilePath: null,
      knownForDepartment: 'Ator',
      genresOrKnownFor: ['Oppenheimer', 'Peaky Blinders'],
    },
  ]);
});

Deno.test('lança ErroFuncao 503 missing_api_key quando token vazio e allowMock=false', async () => {
  const err = await assertRejects(
    () =>
      buscarNoTmdb(
        { query: 'oppenheimer', filter: 'all', page: 1 },
        { token: '', allowMock: false },
      ),
    ErroFuncao,
  );
  assertEquals(err.status, 503);
  assertEquals(err.code, 'missing_api_key');
});

Deno.test('lança ErroFuncao 400 invalid_query quando query tem menos de 2 caracteres', async () => {
  for (const query of ['', ' ', 'a', ' c ']) {
    const err = await assertRejects(
      () => buscarNoTmdb({ query }, { token: '', allowMock: true }),
      ErroFuncao,
    );
    assertEquals(err.status, 400);
    assertEquals(err.code, 'invalid_query');
  }
});

Deno.test('mapeia resposta ao vivo do TMDB (search/multi, gêneros e known_for)', async () => {
  let requestedUrl = '';
  let authHeader = '';

  const fakeFetch: typeof fetch = (input, init) => {
    requestedUrl = String(input);
    const headers = new Headers(init?.headers);
    authHeader = headers.get('Authorization') ?? '';

    return Promise.resolve(
      new Response(
        JSON.stringify({
          page: 1,
          total_pages: 3,
          results: [
            {
              media_type: 'person',
              id: 2037,
              name: 'Cillian Murphy',
              profile_path: '/dm6V24NjjvjMiCtbMkc8Y2WPm2e.jpg',
              known_for_department: 'Acting',
              known_for: [
                { title: 'Oppenheimer' },
                { name: 'Peaky Blinders' },
                { title: 'A Origem' },
              ],
            },
            {
              media_type: 'movie',
              id: 872585,
              title: 'Oppenheimer',
              release_date: '2023-07-19',
              poster_path: '/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
              genre_ids: [18, 36],
            },
            {
              media_type: 'tv',
              id: 60574,
              name: 'Peaky Blinders',
              first_air_date: '2013-09-12',
              poster_path: '/vUUqzWa2LnHIVqkaKVlVGkVcZIW.jpg',
              genre_ids: [80, 18],
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
  };

  const res = await buscarNoTmdb(
    { query: 'cillian', filter: 'all', page: 1 },
    { token: 'tmdb-secret-token', allowMock: false, fetchImpl: fakeFetch },
  );

  assertEquals(
    requestedUrl,
    'https://api.themoviedb.org/3/search/multi?query=cillian&language=pt-BR&page=1&include_adult=false',
  );
  assertEquals(authHeader, 'Bearer tmdb-secret-token');
  assertEquals(res.page, 1);
  assertEquals(res.totalPages, 3);
  assertEquals(res.isMock, undefined);
  assertEquals(res.results, [
    {
      kind: 'person',
      id: 2037,
      title: 'Cillian Murphy',
      year: null,
      posterOrProfilePath: '/dm6V24NjjvjMiCtbMkc8Y2WPm2e.jpg',
      knownForDepartment: 'Ator',
      genresOrKnownFor: ['Oppenheimer', 'Peaky Blinders'],
    },
    {
      kind: 'movie',
      id: 872585,
      title: 'Oppenheimer',
      year: 2023,
      posterOrProfilePath: '/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
      genresOrKnownFor: ['Drama', 'História'],
    },
    {
      kind: 'tv',
      id: 60574,
      title: 'Peaky Blinders',
      year: 2013,
      posterOrProfilePath: '/vUUqzWa2LnHIVqkaKVlVGkVcZIW.jpg',
      genresOrKnownFor: ['Crime', 'Drama'],
    },
  ]);
});

Deno.test('usa endpoint específico quando filter é movie e trata timeout (AbortError) com 504', async () => {
  let requestedUrl = '';
  const abortingFetch: typeof fetch = (input, init) => {
    requestedUrl = String(input);
    assertEquals(init?.signal instanceof AbortSignal, true);
    return Promise.reject(new DOMException('The operation was aborted.', 'AbortError'));
  };

  const err = await assertRejects(
    () =>
      buscarNoTmdb(
        { query: 'oppenheimer', filter: 'movie', page: 2 },
        { token: 'tmdb-secret-token', allowMock: false, fetchImpl: abortingFetch },
      ),
    ErroFuncao,
  );

  assertEquals(
    requestedUrl,
    'https://api.themoviedb.org/3/search/movie?query=oppenheimer&language=pt-BR&page=2&include_adult=false',
  );
  assertEquals(err.status, 504);
  assertEquals(err.code, 'tmdb_timeout');
});

Deno.test('handler responde 204 para OPTIONS e 401 sem Authorization Bearer', async () => {
  const corsRes = await handler(
    new Request('http://localhost/functions/v1/tmdb', { method: 'OPTIONS' }),
  );
  assertEquals(corsRes.status, 204);
  assertEquals(corsRes.headers.get('Access-Control-Allow-Origin'), '*');

  const unauthRes = await handler(
    new Request('http://localhost/functions/v1/tmdb', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'search', query: 'cillian' }),
    }),
  );
  assertEquals(unauthRes.status, 401);
  assertEquals(await unauthRes.json(), { error: 'unauthorized' });
});
