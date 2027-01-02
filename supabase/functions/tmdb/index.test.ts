import { assertEquals, assertRejects } from 'jsr:@std/assert';
import {
  buscarDetalhesPessoa,
  buscarDetalhesTitulo,
  buscarLancamentosSemana,
  buscarNoTmdb,
  buscarPaginaFeed,
  descobrirNoTmdb,
  type DetalhesTituloTmdb,
  ErroFuncao,
  handler,
  type RepositorioCacheTitulos,
} from './index.ts';

Deno.test(
  'retorna resultados mockados para cillian quando ALLOW_MOCK_FALLBACK=true',
  async () => {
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
      res.results.some(
        (r) => r.kind === 'movie' && r.title === 'Pequenas Coisas Como Estas',
      ),
      true,
    );
    assertEquals(
      res.results.some((r) => r.kind === 'movie' && r.title === 'Extermínio'),
      true,
    );
  },
);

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
  assertEquals(
    movies.results.every((r) => r.kind === 'movie'),
    true,
  );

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

Deno.test(
  'lança ErroFuncao 503 missing_api_key quando token vazio e allowMock=false',
  async () => {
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
  },
);

Deno.test(
  'lança ErroFuncao 400 invalid_query quando query tem menos de 2 caracteres',
  async () => {
    for (const query of ['', ' ', 'a', ' c ']) {
      const err = await assertRejects(
        () => buscarNoTmdb({ query }, { token: '', allowMock: true }),
        ErroFuncao,
      );
      assertEquals(err.status, 400);
      assertEquals(err.code, 'invalid_query');
    }
  },
);

Deno.test(
  'mapeia resposta ao vivo do TMDB (search/multi, gêneros e known_for)',
  async () => {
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
  },
);

Deno.test(
  'usa endpoint específico quando filter é movie e trata timeout (AbortError) com 504',
  async () => {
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
  },
);

Deno.test(
  'handler responde 204 para OPTIONS e 401 sem Authorization Bearer',
  async () => {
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
  },
);

function criarDetalhesExemplo(
  parcial: Partial<DetalhesTituloTmdb> = {},
): DetalhesTituloTmdb {
  return {
    mediaType: 'movie',
    tmdbId: 872585,
    imdbId: 'tt15398776',
    title: 'Oppenheimer',
    year: 2023,
    endYear: null,
    runtimeMinutes: 181,
    seasonCount: null,
    directorOrCreator: 'Christopher Nolan',
    genres: ['Drama', 'História'],
    posterPath: '/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
    backdropPath: '/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg',
    tmdbVoteAverage: 8.1,
    overview: 'Sinopse em cache.',
    overviewNeedsTranslation: false,
    cast: [],
    seasons: [],
    reviews: [],
    watchProviders: {
      link: null,
      flatrate: [],
      rent: [],
      buy: [],
      inTheaters: false,
    },
    ...parcial,
  };
}

Deno.test(
  'buscarDetalhesTitulo retorna cache quando fetched_at < 24h sem chamar fetch',
  async () => {
    let fetchChamado = false;
    let salvarChamado = false;
    const detalhesEmCache = criarDetalhesExemplo();
    const umaHoraAtras = new Date(Date.now() - 60 * 60 * 1000).toISOString();

    const repoCache: RepositorioCacheTitulos = {
      buscarPorChave: () =>
        Promise.resolve({ details: detalhesEmCache, fetchedAt: umaHoraAtras }),
      salvar: () => {
        salvarChamado = true;
        return Promise.resolve();
      },
    };

    const fakeFetch: typeof fetch = () => {
      fetchChamado = true;
      return Promise.reject(new Error('fetch não deveria ser chamado em cache hit'));
    };

    const res = await buscarDetalhesTitulo(
      { mediaType: 'movie', tmdbId: 872585 },
      { token: 'tmdb-secret-token', allowMock: false, fetchImpl: fakeFetch, repoCache },
    );

    assertEquals(fetchChamado, false);
    assertEquals(salvarChamado, false);
    assertEquals(res, detalhesEmCache);
  },
);

Deno.test(
  'buscarDetalhesTitulo rebusca no TMDB quando cache expirado (>= 24h) e atualiza cache',
  async () => {
    let requestedUrl = '';
    let salvo: DetalhesTituloTmdb | null = null;
    const vinteQuatroHorasAtras = new Date(
      Date.now() - 24 * 60 * 60 * 1000,
    ).toISOString();

    const repoCache: RepositorioCacheTitulos = {
      buscarPorChave: () =>
        Promise.resolve({
          details: criarDetalhesExemplo({ overview: 'Antigo' }),
          fetchedAt: vinteQuatroHorasAtras,
        }),
      salvar: (detalhes) => {
        salvo = detalhes;
        return Promise.resolve();
      },
    };

    const fakeFetch: typeof fetch = (input) => {
      requestedUrl = String(input);
      return Promise.resolve(
        new Response(
          JSON.stringify({
            id: 872585,
            title: 'Oppenheimer',
            release_date: '2023-07-19',
            runtime: 181,
            vote_average: 8.12,
            vote_count: 8500,
            overview: 'Nova sinopse em português.',
            poster_path: '/poster.jpg',
            backdrop_path: '/backdrop.jpg',
            genres: [
              { id: 18, name: 'Drama' },
              { id: 36, name: 'História' },
            ],
            external_ids: { imdb_id: 'tt15398776' },
            credits: {
              cast: Array.from({ length: 15 }, (_, idx) => ({
                id: 100 + idx,
                name: `Ator ${idx + 1}`,
                character: `Personagem ${idx + 1}`,
                profile_path: idx === 0 ? '/cillian.jpg' : null,
              })),
              crew: [{ job: 'Director', name: 'Christopher Nolan' }],
            },
            reviews: {
              results: [
                {
                  id: 'r1',
                  author: 'Antigo',
                  author_details: { rating: 7 },
                  content: 'Old review',
                  created_at: '2023-08-01T10:00:00.000Z',
                },
                {
                  id: 'r2',
                  author: 'Recente 1',
                  author_details: { rating: 9 },
                  content: 'Great film',
                  created_at: '2024-03-01T10:00:00.000Z',
                },
                {
                  id: 'r3',
                  author: 'Brasileiro',
                  author_details: { rating: 10 },
                  content: 'Excelente',
                  created_at: '2024-02-01T10:00:00.000Z',
                  iso_639_1: 'pt',
                },
                {
                  id: 'r4',
                  author: 'Recente 2',
                  author_details: { rating: null },
                  content: 'Very good',
                  created_at: '2024-01-01T10:00:00.000Z',
                },
              ],
            },
            translations: { translations: [] },
            'watch/providers': {
              results: {
                BR: {
                  link: 'https://www.themoviedb.org/movie/872585/watch?locale=BR',
                  flatrate: [
                    {
                      provider_id: 119,
                      provider_name: 'Prime Video',
                      logo_path: '/prime.jpg',
                      display_priority: 2,
                    },
                  ],
                  rent: [
                    {
                      provider_id: 2,
                      provider_name: 'Apple TV',
                      logo_path: '/apple.jpg',
                      display_priority: 1,
                    },
                  ],
                  buy: [
                    {
                      provider_id: 3,
                      provider_name: 'Google Play Filmes',
                      logo_path: '/gplay.jpg',
                      display_priority: 3,
                    },
                  ],
                },
              },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    };

    const res = await buscarDetalhesTitulo(
      { mediaType: 'movie', tmdbId: 872585 },
      { token: 'tmdb-secret-token', allowMock: false, fetchImpl: fakeFetch, repoCache },
    );

    assertEquals(
      requestedUrl,
      'https://api.themoviedb.org/3/movie/872585?language=pt-BR&append_to_response=credits,external_ids,reviews,translations,watch/providers,release_dates',
    );
    assertEquals(res.imdbId, 'tt15398776');
    assertEquals(res.tmdbVoteAverage, 8.1);
    assertEquals(res.directorOrCreator, 'Christopher Nolan');
    assertEquals(res.overview, 'Nova sinopse em português.');
    assertEquals(res.overviewNeedsTranslation, false);
    assertEquals(res.cast.length, 12);
    assertEquals(
      res.reviews.map((r) => r.id),
      ['r2', 'r3', 'r4'],
    );
    assertEquals(res.reviews[0].needsTranslation, true);
    assertEquals(res.reviews[1].needsTranslation, false);
    assertEquals(res.watchProviders, {
      link: 'https://www.themoviedb.org/movie/872585/watch?locale=BR',
      flatrate: [{ id: 119, name: 'Prime Video', logoPath: '/prime.jpg' }],
      rent: [{ id: 2, name: 'Apple TV', logoPath: '/apple.jpg' }],
      buy: [{ id: 3, name: 'Google Play Filmes', logoPath: '/gplay.jpg' }],
      inTheaters: false,
    });
    assertEquals(salvo, res);
  },
);

Deno.test(
  'buscarDetalhesTitulo usa fallback em inglês de translations quando overview pt-BR está vazio',
  async () => {
    const fakeFetch: typeof fetch = () =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            id: 999,
            title: 'English Only Film',
            release_date: '2021-05-10',
            runtime: 110,
            overview: '',
            genres: [],
            external_ids: { imdb_id: 'tt0000999' },
            credits: { cast: [], crew: [] },
            reviews: { results: [] },
            translations: {
              translations: [
                { iso_639_1: 'fr', data: { overview: 'En français' } },
                { iso_639_1: 'en', data: { overview: 'English synopsis fallback.' } },
              ],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    const res = await buscarDetalhesTitulo(
      { mediaType: 'movie', tmdbId: 999 },
      {
        token: 'tmdb-secret-token',
        allowMock: false,
        fetchImpl: fakeFetch,
        repoCache: null,
      },
    );

    assertEquals(res.overview, 'English synopsis fallback.');
    assertEquals(res.overviewNeedsTranslation, true);
  },
);

Deno.test(
  'buscarDetalhesTitulo para série tv/60574 devolve 6 temporadas ordenadas sem temporada 0',
  async () => {
    const fakeFetch: typeof fetch = () =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            id: 60574,
            name: 'Peaky Blinders',
            first_air_date: '2013-09-12',
            last_air_date: '2022-04-03',
            status: 'Ended',
            number_of_seasons: 6,
            vote_average: 8.5,
            overview: 'Gangsters em Birmingham.',
            genres: [
              { id: 80, name: 'Crime' },
              { id: 18, name: 'Drama' },
            ],
            created_by: [{ id: 1, name: 'Steven Knight' }],
            external_ids: { imdb_id: 'tt2442560' },
            seasons: [
              {
                season_number: 6,
                name: 'Temporada 6',
                air_date: '2022-02-27',
                episode_count: 6,
              },
              {
                season_number: 0,
                name: 'Especiais',
                air_date: '2013-01-01',
                episode_count: 3,
              },
              {
                season_number: 2,
                name: 'Temporada 2',
                air_date: '2014-10-02',
                episode_count: 6,
              },
              {
                season_number: 1,
                name: 'Temporada 1',
                air_date: '2013-09-12',
                episode_count: 6,
              },
              {
                season_number: 4,
                name: 'Temporada 4',
                air_date: '2017-11-15',
                episode_count: 6,
              },
              {
                season_number: 3,
                name: 'Temporada 3',
                air_date: '2016-05-05',
                episode_count: 6,
              },
              {
                season_number: 5,
                name: 'Temporada 5',
                air_date: '2019-08-25',
                episode_count: 6,
              },
            ],
            credits: { cast: [] },
            reviews: { results: [] },
            translations: { translations: [] },
            'watch/providers': {
              results: {
                BR: {
                  link: 'https://www.themoviedb.org/movie/872585/watch?locale=BR',
                  flatrate: [
                    {
                      provider_id: 119,
                      provider_name: 'Prime Video',
                      logo_path: '/prime.jpg',
                      display_priority: 2,
                    },
                  ],
                  rent: [
                    {
                      provider_id: 2,
                      provider_name: 'Apple TV',
                      logo_path: '/apple.jpg',
                      display_priority: 1,
                    },
                  ],
                  buy: [
                    {
                      provider_id: 3,
                      provider_name: 'Google Play Filmes',
                      logo_path: '/gplay.jpg',
                      display_priority: 3,
                    },
                  ],
                },
              },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    const res = await buscarDetalhesTitulo(
      { mediaType: 'tv', tmdbId: 60574 },
      {
        token: 'tmdb-secret-token',
        allowMock: false,
        fetchImpl: fakeFetch,
        repoCache: null,
      },
    );

    assertEquals(res.mediaType, 'tv');
    assertEquals(res.year, 2013);
    assertEquals(res.endYear, 2022);
    assertEquals(res.seasonCount, 6);
    assertEquals(res.directorOrCreator, 'Steven Knight');
    assertEquals(
      res.seasons.map((s) => s.seasonNumber),
      [1, 2, 3, 4, 5, 6],
    );
  },
);

Deno.test(
  'buscarDetalhesTitulo em modo mock retorna Oppenheimer (tt15398776 e resenha) e faz upsert no cache',
  async () => {
    let salvo: DetalhesTituloTmdb | null = null;
    const repoCache: RepositorioCacheTitulos = {
      buscarPorChave: () => Promise.resolve(null),
      salvar: (detalhes) => {
        salvo = detalhes;
        return Promise.resolve();
      },
    };

    const opp = await buscarDetalhesTitulo(
      { mediaType: 'movie', tmdbId: 872585 },
      { token: '', allowMock: true, repoCache },
    );

    assertEquals(opp.isMock, true);
    assertEquals(opp.imdbId, 'tt15398776');
    assertEquals(opp.year, 2023);
    assertEquals(opp.runtimeMinutes, 181);
    assertEquals(opp.directorOrCreator, 'Christopher Nolan');
    assertEquals(opp.tmdbVoteAverage, 8.1);
    assertEquals(
      opp.cast.some((c) => c.id === 2037 && c.name === 'Cillian Murphy'),
      true,
    );
    assertEquals(opp.reviews.length, 1);
    assertEquals(opp.reviews[0].needsTranslation, true);
    assertEquals(salvo, opp);

    const peaky = await buscarDetalhesTitulo(
      { mediaType: 'tv', tmdbId: 60574 },
      { token: '', allowMock: true, repoCache: null },
    );
    assertEquals(peaky.isMock, true);
    assertEquals(peaky.imdbId, 'tt2442560');
    assertEquals(peaky.seasons.length, 6);
    assertEquals(
      peaky.seasons.map((s) => s.seasonNumber),
      [1, 2, 3, 4, 5, 6],
    );

    const ruptura = await buscarDetalhesTitulo(
      { mediaType: 'tv', tmdbId: 95396 },
      { token: '', allowMock: true, repoCache: null },
    );
    assertEquals(ruptura.isMock, true);
    assertEquals(ruptura.title, 'Ruptura');
  },
);

Deno.test(
  'buscarDetalhesTitulo lança 503 missing_api_key quando token vazio e allowMock=false',
  async () => {
    const err = await assertRejects(
      () =>
        buscarDetalhesTitulo(
          { mediaType: 'movie', tmdbId: 872585 },
          { token: '', allowMock: false, repoCache: null },
        ),
      ErroFuncao,
    );
    assertEquals(err.status, 503);
    assertEquals(err.code, 'missing_api_key');
  },
);

Deno.test('buscarDetalhesTitulo valida mediaType e tmdbId com 400', async () => {
  const errMedia = await assertRejects(
    () =>
      buscarDetalhesTitulo(
        { mediaType: 'person' as unknown as 'movie', tmdbId: 872585 },
        { token: '', allowMock: true, repoCache: null },
      ),
    ErroFuncao,
  );
  assertEquals(errMedia.status, 400);
  assertEquals(errMedia.code, 'invalid_media_type');

  for (const tmdbId of [0, -5, 1.5, Number.NaN]) {
    const errId = await assertRejects(
      () =>
        buscarDetalhesTitulo(
          { mediaType: 'movie', tmdbId },
          { token: '', allowMock: true, repoCache: null },
        ),
      ErroFuncao,
    );
    assertEquals(errId.status, 400);
    assertEquals(errId.code, 'invalid_tmdb_id');
  }
});

Deno.test(
  'buscarDetalhesTitulo captura AbortError em response.json() como 504 tmdb_timeout',
  async () => {
    const fetchJsonTimeout: typeof fetch = () =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () =>
          Promise.reject(new DOMException('The operation was aborted.', 'AbortError')),
      } as Response);

    const err = await assertRejects(
      () =>
        buscarDetalhesTitulo(
          { mediaType: 'movie', tmdbId: 872585 },
          {
            token: 'tmdb-secret-token',
            allowMock: false,
            fetchImpl: fetchJsonTimeout,
            repoCache: null,
          },
        ),
      ErroFuncao,
    );
    assertEquals(err.status, 504);
    assertEquals(err.code, 'tmdb_timeout');
  },
);

Deno.test(
  'buscarDetalhesTitulo mock fallback cobre demais itens e retorna 404 para id inexistente',
  async () => {
    const pequenas = await buscarDetalhesTitulo(
      { mediaType: 'movie', tmdbId: 1219685 },
      { token: '', allowMock: true, repoCache: null },
    );
    assertEquals(pequenas.isMock, true);
    assertEquals(pequenas.title, 'Pequenas Coisas Como Estas');
    assertEquals(pequenas.year, 2024);

    const err = await assertRejects(
      () =>
        buscarDetalhesTitulo(
          { mediaType: 'movie', tmdbId: 99999999 },
          { token: '', allowMock: true, repoCache: null },
        ),
      ErroFuncao,
    );
    assertEquals(err.status, 404);
    assertEquals(err.code, 'title_not_found');
  },
);

Deno.test(
  'buscarLancamentosSemana busca 10 filmes, 10 séries e 10 mais bem avaliados ordenados por nota',
  async () => {
    const urlsChamadas: string[] = [];

    const filmesMock = Array.from({ length: 12 }, (_, idx) => ({
      id: 100 + idx,
      title: `Filme Lançamento ${idx}`,
      release_date: '2026-12-01',
      poster_path: `/f-${idx}.jpg`,
      genre_ids: [18],
    }));

    const seriesMock = Array.from({ length: 12 }, (_, idx) => ({
      id: 200 + idx,
      name: `Série Lançamento ${idx}`,
      first_air_date: dataRelativa(-20),
      poster_path: `/s-${idx}.jpg`,
      genre_ids: [80],
    }));

    const trendingMock = [
      { id: 999, media_type: 'person', name: 'Pessoa Ignorada', vote_average: 9.9 },
      ...Array.from({ length: 12 }, (_, idx) => ({
        id: 300 + idx,
        media_type: idx % 2 === 0 ? 'movie' : 'tv',
        title: `Top ${idx}`,
        name: `Top ${idx}`,
        release_date: '2026-11-20',
        first_air_date: '2026-11-20',
        poster_path: `/t-${idx}.jpg`,
        genre_ids: [18],
        vote_average: 6 + idx * 0.25,
        vote_count: 100 + idx,
      })),
    ];

    const fakeFetch: typeof fetch = (input) => {
      const url = String(input);
      urlsChamadas.push(url);
      if (url.includes('with_release_type=')) {
        return Promise.resolve(
          new Response(JSON.stringify({ results: filmesMock }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      if (url.includes('/discover/tv')) {
        return Promise.resolve(
          new Response(JSON.stringify({ results: seriesMock }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      if (url.includes('/discover/movie')) {
        return Promise.resolve(
          new Response(JSON.stringify({ results: [] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      if (url.includes('/trending/person/week')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              results: [
                {
                  id: 2037,
                  name: 'Cillian Murphy',
                  known_for_department: 'Acting',
                  profile_path: '/cillian.jpg',
                  known_for: [{ title: 'Oppenheimer' }],
                },
              ],
            }),
            {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            },
          ),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ results: trendingMock }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    };

    const res = await buscarLancamentosSemana({
      token: 'tmdb-secret-token',
      allowMock: false,
      fetchImpl: fakeFetch,
    });

    assertEquals(
      urlsChamadas.some((u) =>
        u.includes('/discover/movie?language=pt-BR&region=BR&with_release_type='),
      ),
      true,
    );
    assertEquals(
      urlsChamadas.some(
        (u) => u.includes('/discover/movie') && u.includes('watch_region=BR'),
      ),
      true,
    );
    assertEquals(
      urlsChamadas.some(
        (u) =>
          u.includes('/discover/tv') &&
          u.includes('watch_region=BR') &&
          u.includes('with_watch_monetization_types='),
      ),
      true,
    );
    assertEquals(
      urlsChamadas.some((u) => u.includes('/trending/all/week?language=pt-BR')),
      true,
    );
    assertEquals(
      urlsChamadas.some((u) => u.includes('/trending/person/week?language=pt-BR')),
      true,
    );

    assertEquals(res.filmes.length, 10);
    assertEquals(res.series.length, 10);
    assertEquals(res.maisBemAvaliados.length, 10);
    assertEquals(res.pessoas.length, 1);
    assertEquals(res.pessoas[0].kind, 'person');
    assertEquals(
      res.maisBemAvaliados.some((item) => item.kind === 'person'),
      false,
    );
    // Maior vote_average (idx 11 -> id 311) deve vir em primeiro
    assertEquals(res.maisBemAvaliados[0].id, 311);
  },
);

Deno.test(
  'buscarLancamentosSemana usa mock fallback e recusa 503 sem chave',
  async () => {
    const mock = await buscarLancamentosSemana({ token: '', allowMock: true });
    assertEquals(mock.isMock, true);
    assertEquals(mock.filmes.length > 0, true);
    assertEquals(mock.series.length > 0, true);
    assertEquals(mock.maisBemAvaliados.length > 0, true);
    assertEquals(mock.pessoas.length > 0, true);
    assertEquals(
      mock.maisBemAvaliados.some((item) => item.kind === 'person'),
      false,
    );

    const err = await assertRejects(
      () => buscarLancamentosSemana({ token: '', allowMock: false }),
      ErroFuncao,
    );
    assertEquals(err.status, 503);
    assertEquals(err.code, 'missing_api_key');
  },
);

Deno.test(
  'buscarDetalhesPessoa retorna mock completo de Cillian Murphy (2037) e 404 para id ausente',
  async () => {
    const cillian = await buscarDetalhesPessoa(
      { personId: 2037 },
      { token: '', allowMock: true },
    );

    assertEquals(cillian.isMock, true);
    assertEquals(cillian.id, 2037);
    assertEquals(cillian.name, 'Cillian Murphy');
    assertEquals(cillian.department, 'Ator');
    assertEquals(cillian.birthday, '1976-05-25');
    assertEquals(cillian.placeOfBirth, 'Douglas, Irlanda');
    assertEquals(cillian.biographyNeedsTranslation, false);
    assertEquals(cillian.credits.length, 6);

    const err404 = await assertRejects(
      () => buscarDetalhesPessoa({ personId: 99999999 }, { token: '', allowMock: true }),
      ErroFuncao,
    );
    assertEquals(err404.status, 404);
    assertEquals(err404.code, 'not_found');
  },
);

Deno.test(
  'buscarDetalhesPessoa usa fallback de biografia em inglês, omite vazia e mapeia cast/crew',
  async () => {
    let urlChamada = '';
    const fakeFetch: typeof fetch = (input) => {
      urlChamada = String(input);
      return Promise.resolve(
        new Response(
          JSON.stringify({
            id: 5081,
            name: 'Emily Blunt',
            gender: 1,
            known_for_department: 'Acting',
            birthday: '1983-02-23',
            place_of_birth: 'London, England, UK',
            profile_path: '/emily.jpg',
            biography: '   ',
            translations: {
              translations: [
                {
                  iso_639_1: 'en',
                  data: { biography: 'British-American actress known for Oppenheimer.' },
                },
              ],
            },
            combined_credits: {
              cast: [
                {
                  media_type: 'movie',
                  id: 872585,
                  title: 'Oppenheimer',
                  release_date: '2023-07-21',
                  character: 'Kitty Oppenheimer',
                  poster_path: '/opp.jpg',
                  popularity: 95,
                  vote_count: 8900,
                  genre_ids: [18, 36],
                  order: 1,
                },
              ],
              crew: [
                {
                  media_type: 'tv',
                  id: 1234,
                  name: 'Minissérie Teste',
                  first_air_date: '2024-01-10',
                  job: 'Producer',
                  poster_path: '/mini.jpg',
                  popularity: 20,
                  vote_count: 150,
                  genre_ids: [18],
                  episode_count: 6,
                },
              ],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    };

    const pessoa = await buscarDetalhesPessoa(
      { personId: 5081 },
      { token: 'tmdb-secret-token', allowMock: false, fetchImpl: fakeFetch },
    );

    assertEquals(
      urlChamada.includes(
        '/person/5081?language=pt-BR&append_to_response=combined_credits,translations',
      ),
      true,
    );
    assertEquals(pessoa.department, 'Atriz');
    assertEquals(pessoa.biography, 'British-American actress known for Oppenheimer.');
    assertEquals(pessoa.biographyNeedsTranslation, true);
    assertEquals(pessoa.credits.length, 2);
    assertEquals(pessoa.credits[0].role, 'Kitty Oppenheimer');
    assertEquals(pessoa.credits[0].voteCount, 8900);
    assertEquals(pessoa.credits[0].genreIds, [18, 36]);
    assertEquals(pessoa.credits[0].order, 1);
    assertEquals(pessoa.credits[0].creditType, 'cast');
    assertEquals(pessoa.credits[1].role, 'Produção');
    assertEquals(pessoa.credits[1].creditType, 'crew');
    assertEquals(pessoa.credits[1].episodeCount, 6);
  },
);

Deno.test(
  'buscarDetalhesPessoa trata biografia vazia, personId inválido, sem chave (503) e timeout (504)',
  async () => {
    const err400 = await assertRejects(
      () => buscarDetalhesPessoa({ personId: -5 }, { token: '', allowMock: true }),
      ErroFuncao,
    );
    assertEquals(err400.status, 400);
    assertEquals(err400.code, 'invalid_person_id');

    const err503 = await assertRejects(
      () => buscarDetalhesPessoa({ personId: 2037 }, { token: '', allowMock: false }),
      ErroFuncao,
    );
    assertEquals(err503.status, 503);
    assertEquals(err503.code, 'missing_api_key');

    const pessoaSemBio = await buscarDetalhesPessoa(
      { personId: 77 },
      {
        token: 'tmdb-secret-token',
        allowMock: false,
        fetchImpl: () =>
          Promise.resolve(
            new Response(
              JSON.stringify({
                id: 77,
                name: 'Sem Bio',
                known_for_department: 'Directing',
                biography: '',
                translations: { translations: [] },
                combined_credits: { cast: [], crew: [] },
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
          ),
      },
    );
    assertEquals(pessoaSemBio.biography, '');
    assertEquals(pessoaSemBio.biographyNeedsTranslation, false);

    const err504 = await assertRejects(
      () =>
        buscarDetalhesPessoa(
          { personId: 2037 },
          {
            token: 'tmdb-secret-token',
            allowMock: false,
            fetchImpl: () =>
              Promise.reject(new DOMException('Tempo esgotado', 'AbortError')),
          },
        ),
      ErroFuncao,
    );
    assertEquals(err504.status, 504);
    assertEquals(err504.code, 'tmdb_timeout');
  },
);

Deno.test(
  'filtra filmes pornográficos e atores adultos na busca, destaques, detalhes do título e página da pessoa',
  async () => {
    const fakeFetch: typeof fetch = (input) => {
      const url =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;

      if (url.includes('/search/multi')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              page: 1,
              total_pages: 1,
              results: [
                {
                  id: 1,
                  media_type: 'movie',
                  title: 'Filme Normal',
                  release_date: '2025-01-01',
                  genre_ids: [18],
                },
                {
                  id: 2,
                  media_type: 'movie',
                  adult: true,
                  title: 'Conteúdo Adulto',
                  release_date: '2025-01-01',
                },
                {
                  id: 5,
                  media_type: 'movie',
                  adult: false,
                  title: '24살윤율의섹시한젖가슴',
                  release_date: '2021-01-01',
                },
                {
                  id: 3,
                  media_type: 'person',
                  name: 'Atriz Comum',
                  known_for_department: 'Acting',
                  known_for: [{ title: 'Drama' }],
                },
                {
                  id: 4,
                  media_type: 'person',
                  name: 'Ator Adulto',
                  known_for_department: 'Acting',
                  known_for: [{ adult: true, title: 'XXX Movie' }],
                },
                {
                  id: 6,
                  media_type: 'person',
                  adult: false,
                  name: '윤율',
                  known_for_department: 'Acting',
                  known_for: [{ title: '24살윤율의섹시한젖가슴' }],
                },
                {
                  id: 7,
                  media_type: 'person',
                  adult: false,
                  name: 'Chae Seung-ha',
                  known_for_department: 'Acting',
                  known_for: [{ title: '18금 아이돌 승하의 섹스' }],
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      if (url.includes('/movie/999')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id: 999,
              adult: true,
              title: 'Filme Adulto',
              credits: { cast: [] },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      if (url.includes('/person/888')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id: 888,
              adult: false,
              name: 'Pessoa Adulta',
              biography: 'Famous pornographic actress and adult film star.',
              combined_credits: { cast: [], crew: [] },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      return Promise.resolve(
        new Response(JSON.stringify({ results: [] }), { status: 200 }),
      );
    };

    const busca = await buscarNoTmdb(
      { query: 'filme', filter: 'all' },
      { token: 'tmdb-secret-token', allowMock: false, fetchImpl: fakeFetch },
    );
    assertEquals(
      busca.results.map((r) => r.id),
      [1, 3],
    );

    const errTitulo = await assertRejects(
      () =>
        buscarDetalhesTitulo(
          { mediaType: 'movie', tmdbId: 999 },
          {
            token: 'tmdb-secret-token',
            allowMock: false,
            fetchImpl: fakeFetch,
            repoCache: null,
          },
        ),
      ErroFuncao,
    );
    assertEquals(errTitulo.status, 404);
    assertEquals(errTitulo.code, 'title_not_found');

    const errPessoa = await assertRejects(
      () =>
        buscarDetalhesPessoa(
          { personId: 888 },
          { token: 'tmdb-secret-token', allowMock: false, fetchImpl: fakeFetch },
        ),
      ErroFuncao,
    );
    assertEquals(errPessoa.status, 404);
    assertEquals(errPessoa.code, 'not_found');
  },
);

Deno.test(
  'buscarPaginaFeed carrega paginação das categorias do feed com tmdbVoteAverage e filtro adulto',
  async () => {
    const urlsChamadas: string[] = [];
    const fakeFetch: typeof fetch = (input) => {
      const url =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;
      urlsChamadas.push(url);

      if (url.includes('with_release_type=')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              page: 2,
              total_pages: 5,
              results: [
                {
                  id: 101,
                  title: 'Filme Cartaz',
                  release_date: '2026-05-01',
                  genre_ids: [18],
                  vote_average: 7.46,
                },
                {
                  id: 102,
                  adult: true,
                  title: 'Filme Adulto',
                  release_date: '2026-05-01',
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      if (url.includes('/discover/movie')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              page: 2,
              total_pages: 5,
              results: [
                {
                  id: 101,
                  title: 'Filme Cartaz',
                  release_date: '2026-05-01',
                  genre_ids: [18],
                  vote_average: 7.46,
                },
                {
                  id: 103,
                  title: 'Filme Streaming BR',
                  release_date: '2026-04-20',
                  genre_ids: [35],
                  vote_average: 8.0,
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      if (url.includes('/discover/tv')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              page: 2,
              total_pages: 4,
              results: [
                {
                  id: 301,
                  name: 'Série Streaming BR',
                  first_air_date: dataRelativa(-10),
                  genre_ids: [18],
                  vote_average: 8.2,
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      if (url.includes('/trending/all/week')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              page: 2,
              total_pages: 3,
              results: [
                {
                  id: 201,
                  media_type: 'movie',
                  title: 'Nota Menor',
                  vote_average: 7.1,
                  vote_count: 200,
                },
                {
                  id: 202,
                  media_type: 'tv',
                  name: 'Nota Maior',
                  vote_average: 8.9,
                  vote_count: 500,
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      return Promise.resolve(
        new Response(JSON.stringify({ page: 1, total_pages: 1, results: [] }), {
          status: 200,
        }),
      );
    };

    const paginaFilmes = await buscarPaginaFeed(
      { category: 'filmes', page: 2 },
      { token: 'tmdb-secret-token', allowMock: false, fetchImpl: fakeFetch },
    );
    assertEquals(
      urlsChamadas.some((u) => u.includes('with_release_type=') && u.includes('page=2')),
      true,
    );
    assertEquals(
      urlsChamadas.some(
        (u) =>
          u.includes('/discover/movie') &&
          u.includes('watch_region=BR') &&
          u.includes('page=2'),
      ),
      true,
    );
    assertEquals(paginaFilmes.page, 2);
    assertEquals(paginaFilmes.totalPages, 5);
    assertEquals(
      paginaFilmes.results.map((r) => r.id),
      [101, 103],
    );
    assertEquals(paginaFilmes.results[0].tmdbVoteAverage, 7.5);

    const paginaSeries = await buscarPaginaFeed(
      { category: 'series', page: 2 },
      { token: 'tmdb-secret-token', allowMock: false, fetchImpl: fakeFetch },
    );
    assertEquals(
      urlsChamadas.some(
        (u) =>
          u.includes('/discover/tv') &&
          u.includes('watch_region=BR') &&
          u.includes('page=2'),
      ),
      true,
    );
    assertEquals(
      paginaSeries.results.map((r) => r.id),
      [301],
    );

    const paginaTop = await buscarPaginaFeed(
      { category: 'maisBemAvaliados', page: 2 },
      { token: 'tmdb-secret-token', allowMock: false, fetchImpl: fakeFetch },
    );
    assertEquals(
      paginaTop.results.map((r) => r.id),
      [202, 201],
    );
    assertEquals(paginaTop.results[0].tmdbVoteAverage, 8.9);
  },
);

Deno.test(
  'descobrirNoTmdb suporta filtros de tipo, gêneros, melhores avaliados e pessoas populares',
  async () => {
    const urlsChamadas: string[] = [];
    const fakeFetch: typeof fetch = (input) => {
      const url =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;
      urlsChamadas.push(url);

      if (url.includes('/discover/movie')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              page: 1,
              total_pages: 4,
              results: [
                {
                  id: 10,
                  title: 'Filme A',
                  release_date: '2024-01-01',
                  genre_ids: [27],
                  vote_average: 8.1,
                  vote_count: 450,
                  popularity: 50,
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      if (url.includes('/discover/tv')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              page: 1,
              total_pages: 2,
              results: [
                {
                  id: 20,
                  name: 'Série B',
                  first_air_date: '2023-02-01',
                  genre_ids: [18],
                  vote_average: 8.6,
                  vote_count: 500,
                  popularity: 90,
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      if (url.includes('/person/popular')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              page: 1,
              total_pages: 10,
              results: [
                {
                  id: 30,
                  name: 'Cillian Murphy',
                  known_for_department: 'Acting',
                  known_for: [{ title: 'Oppenheimer' }],
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      return Promise.resolve(
        new Response(JSON.stringify({ results: [] }), { status: 200 }),
      );
    };

    const filmesTerror = await descobrirNoTmdb(
      { filter: 'movie', movieGenreIds: [27], topRated: true, page: 1 },
      { token: 'tmdb-secret-token', allowMock: false, fetchImpl: fakeFetch },
    );
    assertEquals(urlsChamadas[0].includes('/discover/movie'), true);
    assertEquals(
      urlsChamadas[0].includes('sort_by=vote_average.desc&vote_count.gte=300'),
      true,
    );
    assertEquals(urlsChamadas[0].includes('with_genres=27'), true);
    assertEquals(filmesTerror.results[0].tmdbVoteAverage, 8.1);

    const pessoas = await descobrirNoTmdb(
      { filter: 'person', page: 1 },
      { token: 'tmdb-secret-token', allowMock: false, fetchImpl: fakeFetch },
    );
    assertEquals(urlsChamadas[1].includes('/person/popular'), true);
    assertEquals(pessoas.results[0].kind, 'person');
    assertEquals(pessoas.results[0].title, 'Cillian Murphy');

    const tudo = await descobrirNoTmdb(
      { filter: 'all', topRated: false, page: 1 },
      { token: 'tmdb-secret-token', allowMock: false, fetchImpl: fakeFetch },
    );
    assertEquals(tudo.totalPages, 4);
    assertEquals(
      tudo.results.map((r) => r.id),
      [20, 10],
    );

    await descobrirNoTmdb(
      {
        filter: 'movie',
        movieGenreIds: [10749],
        withoutGenreIds: [16],
        dateFrom: '2020-01-01',
        dateTo: '2025-12-31',
        page: 1,
      },
      { token: 'tmdb-secret-token', allowMock: false, fetchImpl: fakeFetch },
    );
    const urlFilmeFiltro = urlsChamadas[urlsChamadas.length - 1];
    assertEquals(urlFilmeFiltro.includes('with_genres=10749'), true);
    assertEquals(urlFilmeFiltro.includes('without_genres=16'), true);
    assertEquals(urlFilmeFiltro.includes('primary_release_date.gte=2020-01-01'), true);
    assertEquals(urlFilmeFiltro.includes('primary_release_date.lte=2025-12-31'), true);

    await descobrirNoTmdb(
      {
        filter: 'tv',
        tvGenreIds: [18],
        withoutGenreIds: [16],
        dateFrom: '2021-01-01',
        dateTo: '2026-12-31',
        page: 1,
      },
      { token: 'tmdb-secret-token', allowMock: false, fetchImpl: fakeFetch },
    );
    const urlSerieFiltro = urlsChamadas[urlsChamadas.length - 1];
    assertEquals(urlSerieFiltro.includes('with_genres=18'), true);
    assertEquals(urlSerieFiltro.includes('without_genres=16'), true);
    assertEquals(urlSerieFiltro.includes('first_air_date.gte=2021-01-01'), true);
    assertEquals(urlSerieFiltro.includes('first_air_date.lte=2026-12-31'), true);
  },
);

Deno.test(
  'buscarDetalhesTitulo sinaliza inTheaters=true quando filme sem streaming estreou nos cinemas há até 75 dias',
  async () => {
    const dezDiasAtras = new Date(Date.now() - 10 * 86_400_000).toISOString();
    const fakeFetch: typeof fetch = () =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            id: 555001,
            title: 'Estreia Nos Cinemas',
            release_date: dezDiasAtras.slice(0, 10),
            overview: 'Sinopse do filme em cartaz.',
            genres: [{ id: 18, name: 'Drama' }],
            credits: { cast: [], crew: [] },
            reviews: { results: [] },
            translations: { translations: [] },
            'watch/providers': { results: {} },
            release_dates: {
              results: [
                {
                  iso_3166_1: 'BR',
                  release_dates: [{ type: 3, release_date: dezDiasAtras }],
                },
              ],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    const res = await buscarDetalhesTitulo(
      { mediaType: 'movie', tmdbId: 555001 },
      {
        token: 'tmdb-secret-token',
        allowMock: false,
        fetchImpl: fakeFetch,
        repoCache: null,
      },
    );

    assertEquals(res.watchProviders, {
      link: null,
      flatrate: [],
      rent: [],
      buy: [],
      inTheaters: true,
    });
  },
);

Deno.test(
  'buscarDetalhesTitulo rebusca no TMDB quando cache antigo não tem inTheaters em watchProviders',
  async () => {
    let fetchChamado = false;
    const umaHoraAtras = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const cincoDiasAtras = new Date(Date.now() - 5 * 86_400_000).toISOString();

    const repoCache: RepositorioCacheTitulos = {
      buscarPorChave: () =>
        Promise.resolve({
          details: criarDetalhesExemplo({ watchProviders: null }),
          fetchedAt: umaHoraAtras,
        }),
      salvar: () => Promise.resolve(),
    };

    const fakeFetch: typeof fetch = () => {
      fetchChamado = true;
      return Promise.resolve(
        new Response(
          JSON.stringify({
            id: 555002,
            title: 'Filme Revalidado',
            release_date: cincoDiasAtras.slice(0, 10),
            overview: 'Sinopse atualizada.',
            genres: [{ id: 18, name: 'Drama' }],
            credits: { cast: [], crew: [] },
            reviews: { results: [] },
            translations: { translations: [] },
            'watch/providers': { results: {} },
            release_dates: {
              results: [],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    };

    const res = await buscarDetalhesTitulo(
      { mediaType: 'movie', tmdbId: 555002 },
      { token: 'tmdb-secret-token', allowMock: false, fetchImpl: fakeFetch, repoCache },
    );

    assertEquals(fetchChamado, true);
    assertEquals(res.watchProviders?.inTheaters, true);
  },
);

/** Data ISO (`YYYY-MM-DD`) deslocada em dias a partir de hoje. */
function dataRelativa(dias: number): string {
  return new Date(Date.now() + dias * 86_400_000).toISOString().slice(0, 10);
}

/** Simula o TMDB para o feed de séries: páginas do discover e detalhes por id. */
function criarFetchSeries(
  paginas: Record<number, unknown[]>,
  detalhes: Record<number, unknown>,
  urlsChamadas: string[] = [],
): typeof fetch {
  return (input) => {
    const url = new URL(String(input));
    urlsChamadas.push(url.toString());
    const idDetalhe = url.pathname.match(/\/tv\/(\d+)$/)?.[1];
    if (idDetalhe) {
      const corpo = detalhes[Number(idDetalhe)];
      return Promise.resolve(
        corpo
          ? new Response(JSON.stringify(corpo), { status: 200 })
          : new Response('{}', { status: 429 }),
      );
    }
    const page = Number(url.searchParams.get('page') ?? '1');
    const results = url.pathname.endsWith('/discover/tv') ? (paginas[page] ?? []) : [];
    return Promise.resolve(
      new Response(
        JSON.stringify({ page, total_pages: Object.keys(paginas).length || 1, results }),
        { status: 200 },
      ),
    );
  };
}

Deno.test(
  'lançamentos de filmes nos cinemas exigem estreia original nos últimos 12 meses',
  async () => {
    const urlsChamadas: string[] = [];
    await buscarPaginaFeed(
      { category: 'filmes', page: 1 },
      {
        token: 'tmdb-secret-token',
        allowMock: false,
        fetchImpl: criarFetchSeries({}, {}, urlsChamadas),
      },
    );

    const urlCinemas = urlsChamadas.find((u) => u.includes('with_release_type='));
    assertEquals(urlCinemas !== undefined, true);
    const params = new URL(urlCinemas as string).searchParams;
    assertEquals(params.get('region'), 'BR');
    assertEquals(params.get('with_release_type'), '2|3');
    assertEquals(params.get('release_date.gte'), dataRelativa(-45));
    assertEquals(params.get('release_date.lte'), dataRelativa(0));
    assertEquals(params.get('primary_release_date.gte'), dataRelativa(-365));
    assertEquals(
      urlsChamadas.some((u) => u.includes('/movie/now_playing')),
      false,
    );
  },
);

Deno.test(
  'lançamentos de séries só incluem estreia de série ou de temporada na janela',
  async () => {
    const antiga = '1971-04-03';
    const fetchImpl = criarFetchSeries(
      {
        1: [
          { id: 1, name: 'Série nova', first_air_date: dataRelativa(-5) },
          { id: 2, name: 'Só episódio novo', first_air_date: antiga },
          { id: 3, name: 'Temporada nova', first_air_date: antiga },
          { id: 4, name: 'Só especial novo', first_air_date: antiga },
          { id: 5, name: 'Detalhe indisponível', first_air_date: antiga },
          { id: 6, name: 'Temporada em breve', first_air_date: antiga },
          { id: 7, name: 'Temporada distante', first_air_date: antiga },
        ],
      },
      {
        2: { seasons: [{ season_number: 37, air_date: dataRelativa(-107) }] },
        3: {
          seasons: [
            { season_number: 1, air_date: antiga },
            { season_number: 2, air_date: dataRelativa(-30) },
          ],
        },
        4: {
          seasons: [
            { season_number: 0, air_date: dataRelativa(-10) },
            { season_number: 1, air_date: null },
          ],
        },
        6: { seasons: [{ season_number: 5, air_date: dataRelativa(15) }] },
        7: { seasons: [{ season_number: 5, air_date: dataRelativa(60) }] },
      },
    );

    const pagina = await buscarPaginaFeed(
      { category: 'series', page: 1 },
      { token: 'tmdb-secret-token', allowMock: false, fetchImpl },
    );
    assertEquals(
      pagina.results.map((r) => r.id),
      [1, 3, 6],
    );
  },
);

Deno.test(
  'buscarLancamentosSemana busca mais páginas de séries quando a primeira não completa 10',
  async () => {
    const nova = (id: number) => ({
      id,
      name: `Série ${id}`,
      first_air_date: dataRelativa(-5),
    });
    const res = await buscarLancamentosSemana({
      token: 'tmdb-secret-token',
      allowMock: false,
      fetchImpl: criarFetchSeries(
        {
          1: [{ id: 99, name: 'Antiga', first_air_date: '1971-04-03' }, nova(1)],
          2: Array.from({ length: 12 }, (_, idx) => nova(idx + 1)),
        },
        { 99: { seasons: [] } },
      ),
    });
    assertEquals(
      res.series.map((r) => r.id),
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    );
  },
);

Deno.test(
  'mais bem avaliados usam nota ponderada por votos no carrossel e na paginação',
  async () => {
    const results = [
      { id: 1, media_type: 'movie', title: 'A', vote_average: 10, vote_count: 3 },
      { id: 2, media_type: 'tv', name: 'B', vote_average: 8.5, vote_count: 2000 },
      { id: 3, media_type: 'movie', title: 'C', vote_average: 8.6, vote_count: 400 },
      { id: 4, media_type: 'movie', title: 'Sem votos' },
      { id: 5, media_type: 'movie', title: 'Ruim', vote_average: 3, vote_count: 5000 },
    ];
    const opcoes = {
      token: 'tmdb-secret-token',
      allowMock: false,
      fetchImpl: ((input) =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              results: String(input).includes('/trending/all/week') ? results : [],
            }),
            { status: 200 },
          ),
        )) as typeof fetch,
    };

    const inicial = await buscarLancamentosSemana(opcoes);
    const pagina = await buscarPaginaFeed(
      { category: 'maisBemAvaliados', page: 1 },
      opcoes,
    );
    const esperado = [2, 3, 1, 5, 4];
    assertEquals(
      inicial.maisBemAvaliados.map((r) => r.id),
      esperado,
    );
    assertEquals(
      pagina.results.map((r) => r.id),
      esperado,
    );
    assertEquals(pagina.results.find((r) => r.id === 1)?.tmdbVoteAverage, 10);
  },
);

Deno.test(
  'discover une os gêneros com "|" só quando genreMode é any, e sem série não busca séries',
  async () => {
    const urls: string[] = [];
    const fakeFetch: typeof fetch = (input) => {
      urls.push(String(input));
      return Promise.resolve(
        new Response(JSON.stringify({ results: [] }), { status: 200 }),
      );
    };
    const opcoes = { token: 'segredo', allowMock: false, fetchImpl: fakeFetch };

    await descobrirNoTmdb(
      { filter: 'movie', movieGenreIds: [27, 35], genreMode: 'any' },
      opcoes,
    );
    await descobrirNoTmdb({ filter: 'movie', movieGenreIds: [27, 35] }, opcoes);
    await descobrirNoTmdb(
      { filter: 'all', movieGenreIds: [27], genreMode: 'any' },
      opcoes,
    );

    assertEquals(urls[0].includes('with_genres=27%7C35'), true);
    assertEquals(urls[1].includes('with_genres=27,35'), true);
    assertEquals(urls.length, 3);
    assertEquals(
      urls.some((u) => u.includes('/discover/tv')),
      false,
    );
  },
);

Deno.test(
  'descobrirNoTmdb suporta nos cinemas, em breve, sem nota, streaming, idioma, duração e status de série',
  async () => {
    const urls: string[] = [];
    const fakeFetch: typeof fetch = (input) => {
      urls.push(String(input));
      return Promise.resolve(
        new Response(JSON.stringify({ page: 1, total_pages: 1, results: [] }), {
          status: 200,
        }),
      );
    };
    const agoraMs = Date.UTC(2027, 0, 1, 12, 0, 0);
    const opcoes = { token: 'segredo', allowMock: false, fetchImpl: fakeFetch, agoraMs };

    // 1) Nos cinemas com filter=all deve buscar só filmes com release_type 2|3
    await descobrirNoTmdb({ filter: 'all', releaseStatus: 'in_theaters' }, opcoes);
    assertEquals(urls.length, 1);
    assertEquals(urls[0].includes('/discover/movie'), true);
    assertEquals(urls[0].includes('with_release_type=2%7C3'), true);
    assertEquals(urls[0].includes('release_date.lte=2027-01-01'), true);

    // 2) Em breve + sem nota + top_rated deve usar vote_count.lte=0 e cair para popularity.desc
    urls.length = 0;
    await descobrirNoTmdb(
      {
        filter: 'all',
        releaseStatus: 'upcoming',
        ratingFilter: 'unrated',
        sortBy: 'top_rated',
      },
      opcoes,
    );
    assertEquals(urls.length, 2);
    assertEquals(urls[0].includes('primary_release_date.gte=2027-01-02'), true);
    assertEquals(urls[0].includes('vote_count.lte=0'), true);
    assertEquals(urls[0].includes('sort_by=popularity.desc'), true);
    assertEquals(urls[0].includes('vote_count.gte='), false);
    assertEquals(urls[1].includes('first_air_date.gte=2027-01-02'), true);

    // 3) Streaming + nota mínima 7+ + idioma + duração curta + exclusão de gênero
    urls.length = 0;
    await descobrirNoTmdb(
      {
        filter: 'movie',
        ratingFilter: '7',
        watchProviderIds: [8, 1899],
        originalLanguage: 'ko',
        runtimeMax: 90,
        withoutMovieGenreIds: [27],
        sortBy: 'newest',
      },
      opcoes,
    );
    assertEquals(urls.length, 1);
    assertEquals(urls[0].includes('sort_by=primary_release_date.desc'), true);
    assertEquals(urls[0].includes('vote_average.gte=7'), true);
    assertEquals(urls[0].includes('vote_count.gte=100'), true);
    assertEquals(urls[0].includes('watch_region=BR'), true);
    assertEquals(urls[0].includes('with_watch_providers=8%7C1899'), true);
    assertEquals(urls[0].includes('with_original_language=ko'), true);
    assertEquals(urls[0].includes('with_runtime.lte=90'), true);
    assertEquals(urls[0].includes('without_genres=27'), true);

    // 4) Status de série finalizada com filter=all consulta só /discover/tv
    urls.length = 0;
    await descobrirNoTmdb(
      {
        filter: 'all',
        tvStatus: 'ended',
        releaseStatus: 'released',
      },
      opcoes,
    );
    assertEquals(urls.length, 1);
    assertEquals(urls[0].includes('/discover/tv'), true);
    assertEquals(urls[0].includes('with_status=3'), true);
    assertEquals(urls[0].includes('first_air_date.lte=2027-01-01'), true);
  },
);
