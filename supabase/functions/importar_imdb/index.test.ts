import { assert, assertEquals } from 'jsr:@std/assert';
import { handler } from './index.ts';

Deno.env.set('SUPABASE_URL', 'http://supabase.test');
Deno.env.set('SUPABASE_ANON_KEY', 'anon');
Deno.env.set('SUPABASE_SERVICE_ROLE_KEY', 'service');
Deno.env.set('TMDB_READ_TOKEN', 'token');

const USUARIO = '11111111-1111-1111-1111-111111111111';
const IMPORTACAO = '33333333-3333-3333-3333-333333333333';
const linha = (imdbId: string, nota: number | null = 8) => ({
  imdbId,
  titulo: `T ${imdbId}`,
  nota,
  data: nota === null ? null : '2025-01-02',
});

interface Cenario {
  destino?: 'watched' | 'watchlist';
  dono?: boolean;
  cache?: Record<string, unknown>[];
  entradas?: Record<string, unknown>[];
  tmdb?: Record<string, unknown>;
  cota?: boolean;
}

interface Chamada {
  method: string;
  url: URL;
  body: any;
  prefer: string;
  autorizacao: string;
}

async function chamar(corpo: Record<string, unknown>, cenario: Cenario = {}) {
  const chamadas: Chamada[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const req = new Request(input, init);
    const url = new URL(req.url);
    const texto = req.method === 'GET' ? '' : await req.text();
    const body = texto ? JSON.parse(texto) : null;
    chamadas.push({
      method: req.method,
      url,
      body,
      prefer: req.headers.get('Prefer') ?? '',
      autorizacao: req.headers.get('Authorization') ?? '',
    });
    const responder = (dados: unknown) =>
      new Response(JSON.stringify(dados), {
        headers: { 'Content-Type': 'application/json' },
      });

    if (url.host === 'api.themoviedb.org') {
      const id = url.pathname.split('/').pop()!;
      return responder(cenario.tmdb?.[id] ?? { movie_results: [], tv_results: [] });
    }
    if (url.pathname === '/auth/v1/user') return responder({ id: USUARIO });
    const tabela = url.pathname.split('/').pop();
    if (tabela === 'consumir_cota_importacao') return responder(cenario.cota ?? true);
    const umSo = req.headers.get('Accept')?.includes('pgrst.object');
    if (req.method === 'GET' && tabela === 'imdb_imports') {
      const registro = {
        destination: cenario.destino ?? 'watched',
        imported: 0,
        skipped: 0,
        failed: [],
      };
      const dados = cenario.dono === false ? [] : [registro];
      return responder(umSo ? (dados[0] ?? null) : dados);
    }
    if (req.method === 'GET' && tabela === 'imdb_map') {
      return responder(cenario.cache ?? []);
    }
    if (req.method === 'GET' && tabela === 'watch_entries') {
      return responder(cenario.entradas ?? []);
    }
    if (tabela === 'watch_entries' || tabela === 'watchlist') return responder(body);
    return responder([]);
  };

  try {
    const res = await handler(
      new Request('http://funcao.test', {
        method: 'POST',
        headers: { Authorization: 'Bearer jwt' },
        body: JSON.stringify({ importId: IMPORTACAO, substituir: false, ...corpo }),
      }),
    );
    return { status: res.status, dados: await res.json(), chamadas };
  } finally {
    globalThis.fetch = original;
  }
}

const gravacoes = (chamadas: Chamada[], tabela: string) =>
  chamadas.filter((c) => c.method !== 'GET' && c.url.pathname.endsWith(`/${tabela}`));
const tmdb = (chamadas: Chamada[]) =>
  chamadas.filter((c) => c.url.host === 'api.themoviedb.org');
const filme = (imdbId: string, tmdbId: number) => ({
  imdb_id: imdbId,
  media_type: 'movie',
  tmdb_id: tmdbId,
  kind: 'movie',
});

Deno.test('sem login responde 401', async () => {
  const res = await handler(
    new Request('http://funcao.test', { method: 'POST', body: '{}' }),
  );
  assertEquals(res.status, 401);
});

Deno.test('importação de outra pessoa responde 404 sem gravar', async () => {
  const r = await chamar({ linhas: [linha('tt1')] }, { dono: false });
  assertEquals(r.status, 404);
  assertEquals(gravacoes(r.chamadas, 'watch_entries').length, 0);
});

Deno.test('mais de 50 linhas responde 400', async () => {
  const r = await chamar({
    linhas: Array.from({ length: 51 }, (_, i) => linha(`tt${i}`)),
  });
  assertEquals(r.status, 400);
});

Deno.test('resolve no TMDB, guarda no mapa e grava com o token da pessoa', async () => {
  const r = await chamar(
    { linhas: [linha('tt1'), linha('tt2'), linha('tt3'), linha('tt4')] },
    {
      cache: [filme('tt1', 10)],
      tmdb: {
        tt2: { movie_results: [], tv_results: [{ id: 20 }] },
        tt3: { movie_results: [], tv_results: [], tv_episode_results: [{ id: 30 }] },
      },
    },
  );

  assertEquals(r.status, 200);
  assertEquals(tmdb(r.chamadas).length, 3);
  assertEquals(r.dados.importados, [
    { mediaType: 'movie', tmdbId: 10 },
    { mediaType: 'tv', tmdbId: 20 },
  ]);
  assertEquals(r.dados.pulados, 1);
  assertEquals(r.dados.falhas, [
    { imdbId: 'tt4', titulo: 'T tt4', motivo: 'Não encontrado no TMDB' },
  ]);
  const [gravacao] = gravacoes(r.chamadas, 'watch_entries');
  assertEquals(gravacao.autorizacao, 'Bearer jwt');
  assert(gravacao.prefer.includes('ignore-duplicates'));
  assertEquals(gravacao.body[0], {
    user_id: USUARIO,
    media_type: 'movie',
    tmdb_id: 10,
    season_number: null,
    score: 8,
    watched_on: '2025-01-02',
  });
});

Deno.test('título que já tem nota fica como está', async () => {
  const r = await chamar(
    { linhas: [linha('tt1')] },
    {
      cache: [filme('tt1', 10)],
      entradas: [{ media_type: 'movie', tmdb_id: 10, score: 5, season_number: null }],
    },
  );
  assertEquals(r.dados.pulados, 1);
  assertEquals(gravacoes(r.chamadas, 'watch_entries').length, 0);
});

Deno.test('substituir envia só nota e data', async () => {
  const r = await chamar(
    { substituir: true, linhas: [linha('tt1')] },
    {
      cache: [filme('tt1', 10)],
      entradas: [{ media_type: 'movie', tmdb_id: 10, score: 5, season_number: null }],
    },
  );
  const [gravacao] = gravacoes(r.chamadas, 'watch_entries');
  assert(gravacao.prefer.includes('merge-duplicates'));
  assertEquals(Object.keys(gravacao.body[0]).sort(), [
    'media_type',
    'score',
    'season_number',
    'tmdb_id',
    'user_id',
    'watched_on',
  ]);
});

Deno.test('lista sem nota nunca apaga nota, mesmo com substituir', async () => {
  const r = await chamar(
    { substituir: true, linhas: [linha('tt1', null)] },
    {
      cache: [filme('tt1', 10)],
      entradas: [{ media_type: 'movie', tmdb_id: 10, score: 5, season_number: null }],
    },
  );
  assertEquals(gravacoes(r.chamadas, 'watch_entries').length, 0);
});

Deno.test('watchlist pula o que já foi assistido', async () => {
  const r = await chamar(
    { linhas: [linha('tt1', null), linha('tt2', null)] },
    {
      destino: 'watchlist',
      cache: [filme('tt1', 10), filme('tt2', 11)],
      entradas: [{ media_type: 'movie', tmdb_id: 10, score: null, season_number: null }],
    },
  );
  const [gravacao] = gravacoes(r.chamadas, 'watchlist');
  assertEquals(gravacao.body, [{ user_id: USUARIO, media_type: 'movie', tmdb_id: 11 }]);
  assertEquals(r.dados.pulados, 1);
});

Deno.test('o último lote fecha a importação', async () => {
  const r = await chamar(
    { ultimo: true, linhas: [linha('tt1')] },
    { cache: [filme('tt1', 10)] },
  );
  const [fim] = gravacoes(r.chamadas, 'imdb_imports');
  assertEquals(fim.body.status, 'done');
  assertEquals(fim.body.imported, 1);
});

Deno.test('assistido sem nota recebe a nota e mantém a data do app', async () => {
  const r = await chamar(
    { linhas: [linha('tt1')] },
    {
      cache: [filme('tt1', 10)],
      entradas: [{ media_type: 'movie', tmdb_id: 10, score: null, season_number: null }],
    },
  );
  const [gravacao] = gravacoes(r.chamadas, 'watch_entries');
  assert(gravacao.prefer.includes('merge-duplicates'));
  assertEquals(gravacao.body, [
    {
      user_id: USUARIO,
      media_type: 'movie',
      tmdb_id: 10,
      season_number: null,
      score: 8,
    },
  ]);
});

Deno.test('nota de temporada não impede a nota da série', async () => {
  const r = await chamar(
    { linhas: [linha('tt1')] },
    {
      cache: [{ imdb_id: 'tt1', media_type: 'tv', tmdb_id: 20, kind: 'tv' }],
      entradas: [{ media_type: 'tv', tmdb_id: 20, score: 9, season_number: 1 }],
    },
  );
  const [gravacao] = gravacoes(r.chamadas, 'watch_entries');
  assertEquals(gravacao.body[0].season_number, null);
  assertEquals(gravacao.body[0].score, 8);
  assertEquals(r.dados.importados.length, 1);
});

Deno.test(
  'cota do dia esgotada responde 429 sem consultar o TMDB nem gravar',
  async () => {
    const r = await chamar({ linhas: [linha('tt1'), linha('tt2')] }, { cota: false });
    assertEquals(r.status, 429);
    assertEquals(r.dados, { error: 'daily_limit_reached' });
    assertEquals(tmdb(r.chamadas).length, 0);
    assertEquals(gravacoes(r.chamadas, 'imdb_imports').length, 0);
    const [cota] = gravacoes(r.chamadas, 'consumir_cota_importacao');
    assertEquals(cota.body, { p_usuario: USUARIO, p_linhas: 2 });
  },
);

Deno.test('título enorme é cortado antes de guardar a falha', async () => {
  const r = await chamar({ linhas: [{ ...linha('tt9'), titulo: 'x'.repeat(5000) }] });
  const [fim] = gravacoes(r.chamadas, 'imdb_imports');
  assertEquals(fim.body.failed[0].titulo.length, 300);
});

Deno.test('id do IMDb longo demais responde 400', async () => {
  const r = await chamar({ linhas: [linha(`tt${'1'.repeat(5000)}`)] });
  assertEquals(r.status, 400);
});
