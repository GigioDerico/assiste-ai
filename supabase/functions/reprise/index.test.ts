import { assertEquals, assertRejects } from 'jsr:@std/assert';
import {
  chaveDuracaoTemporada,
  chaveSeloReprise,
  type EntradaReprise,
} from './calculo.ts';
import {
  cacheTemporadaFresco,
  ErroFuncao,
  handler,
  processarReprise,
  type RegistroDuracaoTemporadaBanco,
  type RegistroRepriseBanco,
  type RepoReprise,
} from './index.ts';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const AGORA_JAN_2027 = new Date('2027-01-02T15:00:00Z');

function uuidTeste(n: number): string {
  const hex = n.toString(16).padStart(12, '0');
  return `aaaaaaaa-aaaa-4aaa-8aaa-${hex}`;
}

function criarEntrada(parcial: Partial<EntradaReprise> = {}): EntradaReprise {
  return {
    id: parcial.id ?? uuidTeste(1),
    mediaType: parcial.mediaType ?? 'movie',
    tmdbId: parcial.tmdbId ?? 100,
    seasonNumber: parcial.seasonNumber ?? null,
    title: parcial.title ?? 'Filme Teste',
    year: parcial.year ?? 2025,
    posterPath: parcial.posterPath ?? '/capa.jpg',
    watchedOn: parcial.watchedOn ?? '2026-12-10',
    score: parcial.score === undefined ? 8 : parcial.score,
    scoreStory: parcial.scoreStory ?? null,
    scoreActing: parcial.scoreActing ?? null,
    scoreAudiovisual: parcial.scoreAudiovisual ?? null,
    runtimeMinutes: parcial.runtimeMinutes === undefined ? 120 : parcial.runtimeMinutes,
    seasonCount: parcial.seasonCount ?? null,
    genres: parcial.genres ?? ['Drama'],
  };
}

function criarRepoEmMemoria(inicial?: {
  entradas?: EntradaReprise[];
  selos?: Set<string>;
  duracoes?: RegistroDuracaoTemporadaBanco[];
}) {
  const reprises = new Map<string, RegistroRepriseBanco>();
  const duracoes = new Map<string, RegistroDuracaoTemporadaBanco>();
  let entradas = [...(inicial?.entradas ?? [])];
  const selos = new Set<string>(inicial?.selos ?? []);
  let leiturasEntradas = 0;

  for (const d of inicial?.duracoes ?? []) {
    duracoes.set(chaveDuracaoTemporada(d.tmdbId, d.seasonNumber), d);
  }

  const chaveReprise = (userId: string, tipo: string, inicio: string) =>
    `${userId}:${tipo}:${inicio}`;

  const repo: RepoReprise = {
    buscarReprise(userId, tipo, inicio) {
      return Promise.resolve(reprises.get(chaveReprise(userId, tipo, inicio)) ?? null);
    },
    inserirRepriseSeNova(registro) {
      const k = chaveReprise(registro.userId, registro.tipo, registro.inicio);
      const existente = reprises.get(k);
      if (existente) return Promise.resolve(existente);
      const criado: RegistroRepriseBanco = {
        ...registro,
        vistaEm: null,
        criadaEm: AGORA_JAN_2027.toISOString(),
      };
      reprises.set(k, criado);
      return Promise.resolve(criado);
    },
    atualizarDatasConferidas(params) {
      const k = chaveReprise(params.userId, params.tipo, params.inicio);
      const existente = reprises.get(k);
      if (!existente) {
        return Promise.resolve(null);
      }
      const atualizado: RegistroRepriseBanco = {
        ...existente,
        dados: params.dados,
        fora: [...params.fora],
        datasConferidasEm: params.datasConferidasEm,
      };
      reprises.set(k, atualizado);
      return Promise.resolve(atualizado);
    },
    marcarVista(params) {
      const k = chaveReprise(params.userId, params.tipo, params.inicio);
      const existente = reprises.get(k);
      if (!existente) return Promise.resolve(null);
      if (existente.vistaEm === null) {
        const atualizado: RegistroRepriseBanco = {
          ...existente,
          vistaEm: params.vistaEm,
        };
        reprises.set(k, atualizado);
        return Promise.resolve(atualizado);
      }
      return Promise.resolve(existente);
    },
    listarEntradasESelos(_userId, inicio, fim) {
      leiturasEntradas += 1;
      const filtradas = entradas.filter(
        (e) => e.watchedOn >= inicio && e.watchedOn <= fim,
      );
      return Promise.resolve({ entradas: filtradas, selos: new Set(selos) });
    },
    buscarDuracoesTemporadas(chaves) {
      const mapa = new Map<string, RegistroDuracaoTemporadaBanco>();
      for (const c of chaves) {
        const k = chaveDuracaoTemporada(c.tmdbId, c.seasonNumber);
        const item = duracoes.get(k);
        if (item) mapa.set(k, item);
      }
      return Promise.resolve(mapa);
    },
    salvarDuracoesTemporadas(registros) {
      for (const r of registros) {
        duracoes.set(chaveDuracaoTemporada(r.tmdbId, r.seasonNumber), r);
      }
      return Promise.resolve();
    },
  };

  return {
    repo,
    reprises,
    duracoes,
    substituirEntradas(novas: EntradaReprise[]) {
      entradas = [...novas];
    },
    get leiturasEntradas() {
      return leiturasEntradas;
    },
  };
}

Deno.test(
  'handler responde CORS OPTIONS 204, rejeita GET 405 e exige JWT 401',
  async () => {
    const preflight = await handler(
      new Request('https://x.local/reprise', { method: 'OPTIONS' }),
    );
    assertEquals(preflight.status, 204);

    const getResp = await handler(
      new Request('https://x.local/reprise', { method: 'GET' }),
    );
    assertEquals(getResp.status, 405);

    const semAuth = await handler(
      new Request('https://x.local/reprise', {
        method: 'POST',
        body: JSON.stringify({ tipo: 'mes', inicio: '2026-12' }),
      }),
    );
    assertEquals(semAuth.status, 401);
    assertEquals(await semAuth.json(), { error: 'unauthorized' });
  },
);

Deno.test(
  'rejeita período inválido, ação inválida e período ainda aberto em São Paulo',
  async () => {
    const { repo } = criarRepoEmMemoria();

    await assertRejects(
      () =>
        processarReprise(
          USER_ID,
          { action: 'outra', tipo: 'mes', inicio: '2026-12' },
          { repo, agora: AGORA_JAN_2027 },
        ),
      ErroFuncao,
      'invalid_action',
    );

    await assertRejects(
      () =>
        processarReprise(
          USER_ID,
          { tipo: 'mes', inicio: '2026-13' },
          { repo, agora: AGORA_JAN_2027 },
        ),
      ErroFuncao,
      'invalid_period',
    );

    // 31/12/2026 às 23:30 em São Paulo (já é 01/01/2027 02:30 UTC): dezembro ainda não fechou!
    await assertRejects(
      () =>
        processarReprise(
          USER_ID,
          { tipo: 'mes', inicio: '2026-12' },
          { repo, agora: new Date('2027-01-01T02:30:00Z') },
        ),
      ErroFuncao,
      'period_not_closed',
    );
  },
);

Deno.test(
  'abrir duas vezes devolve o mesmo resultado congelado mesmo depois de rever um título',
  async () => {
    const memoria = criarRepoEmMemoria({
      entradas: [
        criarEntrada({
          id: uuidTeste(1),
          tmdbId: 10,
          title: 'Maré de Vidro',
          watchedOn: '2026-12-05',
          score: 10,
          runtimeMinutes: 130,
        }),
        criarEntrada({
          id: uuidTeste(2),
          tmdbId: 20,
          title: 'Cartas para o Farol',
          watchedOn: '2026-12-12',
          score: 8,
          runtimeMinutes: 110,
        }),
        criarEntrada({
          id: uuidTeste(3),
          mediaType: 'tv',
          tmdbId: 300,
          seasonNumber: 2,
          title: 'Estação Penumbra',
          watchedOn: '2026-12-18',
          score: 9,
          runtimeMinutes: null,
        }),
      ],
      selos: new Set([chaveSeloReprise('movie', 10, null)]),
    });

    let chamadasTmdb = 0;
    const fakeFetch: typeof fetch = () => {
      chamadasTmdb += 1;
      return Promise.resolve(
        new Response(
          JSON.stringify({
            episodes: [{ runtime: 50 }, { runtime: 55 }, { runtime: 45 }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    };

    const primeira = await processarReprise(
      USER_ID,
      { tipo: 'mes', inicio: '2026-12' },
      {
        repo: memoria.repo,
        fetchImpl: fakeFetch,
        tmdbToken: 'tok',
        agora: AGORA_JAN_2027,
      },
    );

    assertEquals(primeira.dados.filmes, 2);
    assertEquals(primeira.dados.series, 1);
    assertEquals(primeira.dados.temporadas, 1);
    assertEquals(primeira.dados.tempo.minutos, 390); // 130 + 110 + 150
    assertEquals(primeira.dados.tempo.incompleto, false);
    assertEquals(primeira.dados.melhor?.title, 'Maré de Vidro');
    assertEquals(chamadasTmdb, 1);
    assertEquals(memoria.duracoes.get('300:2')?.minutos, 150);

    // Simula o usuário revendo "Maré de Vidro" em janeiro (watched_on muda para 2027-01-03)
    memoria.substituirEntradas([
      criarEntrada({
        id: uuidTeste(1),
        tmdbId: 10,
        title: 'Maré de Vidro',
        watchedOn: '2027-01-03',
        score: 7,
        runtimeMinutes: 130,
      }),
      criarEntrada({
        id: uuidTeste(2),
        tmdbId: 20,
        title: 'Cartas para o Farol',
        watchedOn: '2026-12-12',
        score: 8,
        runtimeMinutes: 110,
      }),
    ]);

    const segunda = await processarReprise(
      USER_ID,
      { tipo: 'mes', inicio: '2026-12' },
      {
        repo: memoria.repo,
        fetchImpl: fakeFetch,
        tmdbToken: 'tok',
        agora: AGORA_JAN_2027,
      },
    );

    assertEquals(segunda.dados, primeira.dados);
    assertEquals(chamadasTmdb, 1); // não chamou TMDB de novo
    assertEquals(memoria.leiturasEntradas, 1); // nem releu watch_entries
  },
);

Deno.test(
  'respeita cache de season_runtimes, trata episódio sem duração, falha do TMDB e série inteira',
  async () => {
    const agoraMs = AGORA_JAN_2027.getTime();
    assertEquals(
      cacheTemporadaFresco(
        {
          tmdbId: 1,
          seasonNumber: 1,
          minutos: 300,
          episodiosComDuracao: 6,
          episodios: 6,
          fetchedAt: new Date(agoraMs - 20 * 24 * 60 * 60 * 1000).toISOString(),
        },
        agoraMs,
      ),
      true,
    );
    assertEquals(
      cacheTemporadaFresco(
        {
          tmdbId: 1,
          seasonNumber: 1,
          minutos: 200,
          episodiosComDuracao: 4,
          episodios: 6,
          fetchedAt: new Date(agoraMs - 8 * 24 * 60 * 60 * 1000).toISOString(),
        },
        agoraMs,
      ),
      false,
    );

    const memoria = criarRepoEmMemoria({
      entradas: [
        // Temporada já em cache fresco -> não deve chamar TMDB
        criarEntrada({
          id: uuidTeste(1),
          mediaType: 'tv',
          tmdbId: 400,
          seasonNumber: 1,
          watchedOn: '2026-12-01',
          runtimeMinutes: null,
        }),
        // Série marcada inteira com 1 temporada -> deve buscar T1 no TMDB (com 1 ep sem runtime)
        criarEntrada({
          id: uuidTeste(2),
          mediaType: 'tv',
          tmdbId: 401,
          seasonNumber: null,
          seasonCount: 1,
          watchedOn: '2026-12-05',
          runtimeMinutes: null,
        }),
        // Série marcada inteira com 4 temporadas -> NÃO deve chamar TMDB
        criarEntrada({
          id: uuidTeste(3),
          mediaType: 'tv',
          tmdbId: 402,
          seasonNumber: null,
          seasonCount: 4,
          watchedOn: '2026-12-10',
          runtimeMinutes: null,
        }),
        // Temporada cujo TMDB retorna 404 -> não derruba, marca incompleto
        criarEntrada({
          id: uuidTeste(4),
          mediaType: 'tv',
          tmdbId: 403,
          seasonNumber: 2,
          watchedOn: '2026-12-15',
          runtimeMinutes: null,
        }),
      ],
      duracoes: [
        {
          tmdbId: 400,
          seasonNumber: 1,
          minutos: 240,
          episodiosComDuracao: 4,
          episodios: 4,
          fetchedAt: new Date(agoraMs - 2 * 24 * 60 * 60 * 1000).toISOString(),
        },
      ],
    });

    const urlsChamadas: string[] = [];
    const fakeFetch: typeof fetch = (input) => {
      const url = String(input);
      urlsChamadas.push(url);
      if (url.includes('/tv/401/season/1')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              episodes: [{ runtime: 60 }, { runtime: null }],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      return Promise.resolve(new Response('Not Found', { status: 404 }));
    };

    const res = await processarReprise(
      USER_ID,
      { tipo: 'mes', inicio: '2026-12' },
      {
        repo: memoria.repo,
        fetchImpl: fakeFetch,
        tmdbToken: 'tok',
        agora: AGORA_JAN_2027,
      },
    );

    assertEquals(urlsChamadas.length, 2);
    assertEquals(
      urlsChamadas.some((u) => u.includes('/tv/400/')),
      false,
    );
    assertEquals(
      urlsChamadas.some((u) => u.includes('/tv/402/')),
      false,
    );
    assertEquals(res.dados.tempo.minutos, 300); // 240 do cache + 60 do ep conhecido de 401
    assertEquals(res.dados.tempo.incompleto, true);
    assertEquals(memoria.duracoes.get('401:1')?.episodiosComDuracao, 1);
    assertEquals(memoria.duracoes.get('401:1')?.episodios, 2);
  },
);

Deno.test(
  'detecta lote >= 3 títulos num dia, permite reabrir listar_lotes, reconferir datas e marcar vista',
  async () => {
    const lote4 = Array.from({ length: 4 }, (_, i) =>
      criarEntrada({
        id: uuidTeste(10 + i),
        tmdbId: 500 + i,
        title: `Antigo ${i + 1}`,
        watchedOn: '2026-12-20',
        score: 10,
        runtimeMinutes: 100,
      }),
    );
    const normais3 = Array.from({ length: 3 }, (_, i) =>
      criarEntrada({
        id: uuidTeste(30 + i),
        tmdbId: 600 + i,
        title: `Normal ${i + 1}`,
        watchedOn: `2026-12-0${i + 2}`,
        score: 8,
        runtimeMinutes: 90,
      }),
    );

    const memoria = criarRepoEmMemoria({ entradas: [...lote4, ...normais3] });

    // 1) Primeira abertura detecta o lote de 4 títulos e deixa datasConferidasEm = null
    const aberta = await processarReprise(
      USER_ID,
      { tipo: 'mes', inicio: '2026-12' },
      { repo: memoria.repo, agora: AGORA_JAN_2027 },
    );
    assertEquals(aberta.datasConferidasEm, null);
    assertEquals(aberta.diasEmLote.length, 1);
    assertEquals(aberta.diasEmLote[0].data, '2026-12-20');
    assertEquals(aberta.diasEmLote[0].total, 4);
    assertEquals(aberta.diasEmLote[0].itens.length, 4);

    // 2) UUID inválido em fora é recusado
    await assertRejects(
      () =>
        processarReprise(
          USER_ID,
          {
            action: 'conferir_datas',
            tipo: 'mes',
            inicio: '2026-12',
            fora: ['nao-uuid'],
          },
          { repo: memoria.repo, agora: AGORA_JAN_2027 },
        ),
      ErroFuncao,
      'invalid_fora',
    );

    // 3) Confirma deixando os 4 fora (e inclui um UUID que não é do período, que deve ser ignorado)
    const idAlheio = uuidTeste(999);
    const conferida = await processarReprise(
      USER_ID,
      {
        action: 'conferir_datas',
        tipo: 'mes',
        inicio: '2026-12',
        fora: [...aberta.diasEmLote[0].ids, idAlheio],
      },
      { repo: memoria.repo, agora: AGORA_JAN_2027 },
    );

    assertEquals(conferida.datasConferidasEm, AGORA_JAN_2027.toISOString());
    assertEquals(conferida.diasEmLote, []);
    assertEquals(conferida.fora.length, 4);
    assertEquals(conferida.fora.includes(idAlheio), false);
    assertEquals(conferida.dados.filmes, 3);
    assertEquals(conferida.dados.tempo.minutos, 270);
    assertEquals(conferida.dados.melhor?.score, 8);

    // 4) Permite listar_lotes e reconferir datas caso a pessoa tenha escolhido errado
    const lotes = await processarReprise(
      USER_ID,
      { action: 'listar_lotes', tipo: 'mes', inicio: '2026-12' },
      { repo: memoria.repo, agora: AGORA_JAN_2027 },
    );
    assertEquals(lotes.diasEmLote.length, 1);
    assertEquals(lotes.totalRegistrosBruto, 7);

    const reconferida = await processarReprise(
      USER_ID,
      { action: 'conferir_datas', tipo: 'mes', inicio: '2026-12', fora: [] },
      { repo: memoria.repo, agora: AGORA_JAN_2027 },
    );
    assertEquals(reconferida.fora, []);
    assertEquals(reconferida.dados.filmes, 7);
    assertEquals(reconferida.dados.melhor?.score, 10);

    // 5) Marcar como vista grava o primeiro timestamp e preserva em chamadas seguintes
    const vista1 = await processarReprise(
      USER_ID,
      { action: 'marcar_vista', tipo: 'mes', inicio: '2026-12' },
      { repo: memoria.repo, agora: new Date('2027-01-03T12:00:00Z') },
    );
    assertEquals(vista1.vistaEm, '2027-01-03T12:00:00.000Z');

    const vista2 = await processarReprise(
      USER_ID,
      { action: 'marcar_vista', tipo: 'mes', inicio: '2026-12' },
      { repo: memoria.repo, agora: new Date('2027-01-05T12:00:00Z') },
    );
    assertEquals(vista2.vistaEm, '2027-01-03T12:00:00.000Z');

    // 6) Marcar vista em reprise inexistente retorna 404
    await assertRejects(
      () =>
        processarReprise(
          USER_ID,
          { action: 'marcar_vista', tipo: 'ano', inicio: '2025' },
          { repo: memoria.repo, agora: AGORA_JAN_2027 },
        ),
      ErroFuncao,
      'reprise_not_found',
    );
  },
);
