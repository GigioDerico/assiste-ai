import {
  calcularReprise,
  chamadasBilheteriaAtivas,
  chaveDuracaoTemporada,
  chaveSeloReprise,
  criarPeriodoReprise,
  dataAberturaPeriodo,
  dataEmSaoPaulo,
  detectarDiasEmLote,
  formatarTempoReprise,
  interpretarPeriodoReprise,
  NOME_REPRISE,
  periodoJaFechou,
  rotuloPeriodoReprise,
  ultimoPeriodoFechado,
  type DuracaoTemporada,
  type EntradaReprise,
} from '../reprise';

function criarEntrada(parcial: Partial<EntradaReprise> = {}): EntradaReprise {
  return {
    id: parcial.id ?? 'e-1',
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

describe('domínio/reprise', () => {
  test('mantém nome centralizado e formata rótulos de mês e ano', () => {
    expect(NOME_REPRISE).toBe('Reprise');

    const dezembro = criarPeriodoReprise('mes', 2026, 12);
    expect(dezembro).toEqual({
      tipo: 'mes',
      ano: 2026,
      mes: 12,
      inicio: '2026-12-01',
      fim: '2026-12-31',
      slug: '2026-12',
    });
    expect(rotuloPeriodoReprise(dezembro)).toEqual({
      de: 'de dezembro',
      doPeriodo: 'do mês',
      titulo: 'Dezembro de 2026',
      curto: 'Dezembro',
      numeroRolo: '12',
    });

    const ano2026 = criarPeriodoReprise('ano', 2026);
    expect(ano2026).toEqual({
      tipo: 'ano',
      ano: 2026,
      mes: null,
      inicio: '2026-01-01',
      fim: '2026-12-31',
      slug: '2026',
    });
    expect(rotuloPeriodoReprise(ano2026)).toEqual({
      de: '2026',
      doPeriodo: 'do ano',
      titulo: '2026',
      curto: '2026',
      numeroRolo: '2026',
    });

    // Fevereiro em ano bissexto e não bissexto
    expect(criarPeriodoReprise('mes', 2024, 2).fim).toBe('2024-02-29');
    expect(criarPeriodoReprise('mes', 2026, 2).fim).toBe('2026-02-28');
  });

  test('interpreta parâmetros da rota e rejeita períodos inválidos', () => {
    expect(interpretarPeriodoReprise('mes', '2026-12')?.inicio).toBe('2026-12-01');
    expect(interpretarPeriodoReprise('mes', '2026-12-01')?.slug).toBe('2026-12');
    expect(interpretarPeriodoReprise('ano', '2026')?.fim).toBe('2026-12-31');
    expect(interpretarPeriodoReprise('ano', '2026-01-01')?.slug).toBe('2026');

    expect(interpretarPeriodoReprise('mes', '2026-13')).toBeNull();
    expect(interpretarPeriodoReprise('mes', '2026-12-15')).toBeNull();
    expect(interpretarPeriodoReprise('semana', '2026-12')).toBeNull();
    expect(interpretarPeriodoReprise('ano', '26')).toBeNull();
  });

  test('respeita fuso de São Paulo na virada de ano e janela da Bilheteria', () => {
    // 31/12/2026 às 23:30 em São Paulo (já é 01/01/2027 02:30 UTC)
    const antesDaMeiaNoiteSp = new Date('2027-01-01T02:30:00Z');
    expect(dataEmSaoPaulo(antesDaMeiaNoiteSp)).toEqual({ ano: 2026, mes: 12, dia: 31 });

    const dezembro2026 = criarPeriodoReprise('mes', 2026, 12);
    const ano2026 = criarPeriodoReprise('ano', 2026);

    expect(periodoJaFechou(dezembro2026, antesDaMeiaNoiteSp)).toBe(false);
    expect(periodoJaFechou(ano2026, antesDaMeiaNoiteSp)).toBe(false);
    expect(ultimoPeriodoFechado('mes', antesDaMeiaNoiteSp).slug).toBe('2026-11');
    expect(ultimoPeriodoFechado('ano', antesDaMeiaNoiteSp).slug).toBe('2025');

    // 01/01/2027 às 00:05 em São Paulo (03:05 UTC)
    const virouAnoSp = new Date('2027-01-01T03:05:00Z');
    expect(dataEmSaoPaulo(virouAnoSp)).toEqual({ ano: 2027, mes: 1, dia: 1 });
    expect(periodoJaFechou(dezembro2026, virouAnoSp)).toBe(true);
    expect(periodoJaFechou(ano2026, virouAnoSp)).toBe(true);
    expect(ultimoPeriodoFechado('mes', virouAnoSp).slug).toBe('2026-12');
    expect(ultimoPeriodoFechado('ano', virouAnoSp).slug).toBe('2026');
    expect(dataAberturaPeriodo(dezembro2026)).toBe('2027-01-01');
    expect(dataAberturaPeriodo(ano2026)).toBe('2027-01-01');

    // Bilheteria: dia 7 de janeiro mostra mês e ano; dia 8 mostra só ano; 1º de fevereiro mostra só mês
    const dia7Jan = new Date('2027-01-07T15:00:00Z');
    expect(chamadasBilheteriaAtivas(dia7Jan).mes?.slug).toBe('2026-12');
    expect(chamadasBilheteriaAtivas(dia7Jan).ano?.slug).toBe('2026');

    const dia8Jan = new Date('2027-01-08T15:00:00Z');
    expect(chamadasBilheteriaAtivas(dia8Jan).mes).toBeNull();
    expect(chamadasBilheteriaAtivas(dia8Jan).ano?.slug).toBe('2026');

    const dia31Jan = new Date('2027-01-31T20:00:00Z');
    expect(chamadasBilheteriaAtivas(dia31Jan).ano?.slug).toBe('2026');

    const dia1Fev = new Date('2027-02-01T15:00:00Z');
    expect(chamadasBilheteriaAtivas(dia1Fev).mes?.slug).toBe('2027-01');
    expect(chamadasBilheteriaAtivas(dia1Fev).ano).toBeNull();
  });

  test('lida com período vazio e abaixo do mínimo omitindo cenas sem dado', () => {
    const dezembro = criarPeriodoReprise('mes', 2026, 12);
    const vazio = calcularReprise(dezembro, [
      criarEntrada({ id: 'fora-mes', watchedOn: '2026-11-30' }),
    ]);

    expect(vazio.totalRegistros).toBe(0);
    expect(vazio.temMinimo).toBe(false);
    expect(vazio.filmes).toBe(0);
    expect(vazio.series).toBe(0);
    expect(vazio.temporadas).toBe(0);
    expect(vazio.tempo.minutos).toBe(0);
    expect(vazio.melhor).toBeNull();
    expect(vazio.top5).toEqual([]);
    expect(vazio.cenas).toEqual([]);

    // Ano vazio mantém os 12 meses zerados e sem destaque
    const anoVazio = calcularReprise(criarPeriodoReprise('ano', 2026), []);
    expect(anoVazio.meses).toHaveLength(12);
    expect(anoVazio.meses.every((m) => m.total === 0 && !m.destaque)).toBe(true);
    expect(anoVazio.cenas).toEqual([]);

    // Mês com 2 filmes sem nota (abaixo do mínimo de 3; cenas de séries e melhor somem)
    const doisSemNota = calcularReprise(dezembro, [
      criarEntrada({ id: 'f1', tmdbId: 1, score: null, watchedOn: '2026-12-02' }),
      criarEntrada({ id: 'f2', tmdbId: 2, score: null, watchedOn: '2026-12-05' }),
    ]);
    expect(doisSemNota.temMinimo).toBe(false);
    expect(doisSemNota.melhor).toBeNull();
    expect(doisSemNota.cenas).toEqual(['abertura', 'filmes', 'tempo', 'resumo']);
  });

  test('desempata O melhor por nota, selo, soma dos 3 detalhes e watched_on mais recente', () => {
    const dezembro = criarPeriodoReprise('mes', 2026, 12);

    // 1) Empate na nota: selo vence
    const comSelo = calcularReprise(
      dezembro,
      [
        criarEntrada({
          id: 'a',
          tmdbId: 10,
          title: 'Sem Selo',
          score: 9,
          scoreStory: 5,
          scoreActing: 5,
          scoreAudiovisual: 5,
          watchedOn: '2026-12-20',
        }),
        criarEntrada({
          id: 'b',
          tmdbId: 20,
          title: 'Com Selo',
          score: 9,
          scoreStory: 3,
          scoreActing: 3,
          scoreAudiovisual: 3,
          watchedOn: '2026-12-05',
        }),
        criarEntrada({ id: 'c', tmdbId: 30, score: 8, watchedOn: '2026-12-01' }),
      ],
      { selos: new Set([chaveSeloReprise('movie', 20, null)]) },
    );
    expect(comSelo.melhor?.id).toBe('b');
    expect(comSelo.melhor?.temSelo).toBe(true);

    // 2) Empate na nota e no selo: soma dos 3 detalhes vence
    const porDetalhes = calcularReprise(
      dezembro,
      [
        criarEntrada({
          id: 'a',
          tmdbId: 10,
          score: 10,
          scoreStory: 5,
          scoreActing: 4,
          scoreAudiovisual: 4, // soma 13
          watchedOn: '2026-12-28',
        }),
        criarEntrada({
          id: 'b',
          mediaType: 'tv',
          tmdbId: 20,
          seasonNumber: 2,
          title: 'Série Top',
          score: 10,
          scoreStory: 5,
          scoreActing: 5,
          scoreAudiovisual: 4, // soma 14
          watchedOn: '2026-12-03',
        }),
        criarEntrada({ id: 'c', tmdbId: 30, score: 7, watchedOn: '2026-12-01' }),
      ],
      {
        selos: new Set([
          chaveSeloReprise('movie', 10, null),
          chaveSeloReprise('tv', 20, 2),
        ]),
      },
    );
    expect(porDetalhes.melhor?.id).toBe('b');
    expect(porDetalhes.melhor?.seasonNumber).toBe(2);

    // 3) Empate em nota, selo e soma dos detalhes: watched_on mais recente vence
    const porData = calcularReprise(dezembro, [
      criarEntrada({
        id: 'antigo',
        tmdbId: 10,
        score: 9,
        scoreStory: 4,
        scoreActing: 4,
        scoreAudiovisual: 4,
        watchedOn: '2026-12-04',
      }),
      criarEntrada({
        id: 'recente',
        tmdbId: 20,
        score: 9,
        scoreStory: 5,
        scoreActing: 3,
        scoreAudiovisual: 4, // mesma soma 12
        watchedOn: '2026-12-22',
      }),
      criarEntrada({ id: 'terceiro', tmdbId: 30, score: 6, watchedOn: '2026-12-01' }),
    ]);
    expect(porData.melhor?.id).toBe('recente');
  });

  test('trata série marcada inteira com 1 temporada vs várias temporadas e evita duplicidade', () => {
    const dezembro = criarPeriodoReprise('mes', 2026, 12);
    const duracoes = new Map<string, DuracaoTemporada>([
      [
        chaveDuracaoTemporada(501, 1),
        { minutos: 360, episodiosComDuracao: 6, episodios: 6 },
      ],
      [
        chaveDuracaoTemporada(502, 1),
        { minutos: 480, episodiosComDuracao: 8, episodios: 8 },
      ],
    ]);

    const resultado = calcularReprise(
      dezembro,
      [
        // Minissérie (1 temporada) marcada inteira: conta 1 série e soma tempo da T1
        criarEntrada({
          id: 's1',
          mediaType: 'tv',
          tmdbId: 501,
          seasonNumber: null,
          seasonCount: 1,
          title: 'Minissérie',
          runtimeMinutes: null,
        }),
        // Série de 4 temporadas marcada inteira: conta 1 série, não soma tempo, não marca incompleto
        criarEntrada({
          id: 's2',
          mediaType: 'tv',
          tmdbId: 502,
          seasonNumber: null,
          seasonCount: 4,
          title: 'Série Longa',
          runtimeMinutes: null,
        }),
        // Filme normal de 120 min
        criarEntrada({ id: 'f1', tmdbId: 1, runtimeMinutes: 120 }),
      ],
      { duracoesTemporadas: duracoes },
    );

    expect(resultado.filmes).toBe(1);
    expect(resultado.series).toBe(2);
    expect(resultado.temporadas).toBe(0);
    expect(resultado.tempo.minutos).toBe(480); // 360 + 120
    expect(resultado.tempo.horas).toBe(8);
    expect(resultado.tempo.incompleto).toBe(false);
    expect(formatarTempoReprise(resultado.tempo)).toBe('8h');

    // Se a mesma série de 1 temporada tem linha inteira + T1 no mesmo período, não dobra o tempo
    const semDobrar = calcularReprise(
      dezembro,
      [
        criarEntrada({
          id: 's1-inteira',
          mediaType: 'tv',
          tmdbId: 501,
          seasonNumber: null,
          seasonCount: 1,
          runtimeMinutes: null,
        }),
        criarEntrada({
          id: 's1-t1',
          mediaType: 'tv',
          tmdbId: 501,
          seasonNumber: 1,
          seasonCount: 1,
          runtimeMinutes: null,
        }),
      ],
      { duracoesTemporadas: duracoes },
    );
    expect(semDobrar.series).toBe(1);
    expect(semDobrar.temporadas).toBe(1);
    expect(semDobrar.tempo.minutos).toBe(360);
    expect(semDobrar.tempo.incompleto).toBe(false);
  });

  test('marca tempo como incompleto quando falta duração de filme ou de episódios da temporada', () => {
    const dezembro = criarPeriodoReprise('mes', 2026, 12);

    // 1) Filme sem runtimeMinutes
    const faltaFilme = calcularReprise(dezembro, [
      criarEntrada({ id: 'f1', tmdbId: 1, runtimeMinutes: 150 }),
      criarEntrada({ id: 'f2', tmdbId: 2, runtimeMinutes: null }),
      criarEntrada({ id: 'f3', tmdbId: 3, runtimeMinutes: 90 }),
    ]);
    expect(faltaFilme.tempo.minutos).toBe(240);
    expect(faltaFilme.tempo.incompleto).toBe(true);
    expect(formatarTempoReprise(faltaFilme.tempo)).toBe('pelo menos 4h');

    // 2) Temporada com episódios sem duração (parcial) ainda soma os minutos conhecidos
    const duracoesParciais = new Map<string, DuracaoTemporada>([
      [
        chaveDuracaoTemporada(700, 1),
        { minutos: 300, episodiosComDuracao: 6, episodios: 8 },
      ],
    ]);
    const faltaEpisodio = calcularReprise(
      dezembro,
      [
        criarEntrada({
          id: 't1',
          mediaType: 'tv',
          tmdbId: 700,
          seasonNumber: 1,
          runtimeMinutes: null,
        }),
        criarEntrada({ id: 'f1', tmdbId: 1, runtimeMinutes: 120 }),
        criarEntrada({ id: 'f2', tmdbId: 2, runtimeMinutes: 80 }),
      ],
      { duracoesTemporadas: duracoesParciais },
    );
    expect(faltaEpisodio.tempo.minutos).toBe(500); // 8h 20
    expect(faltaEpisodio.tempo.incompleto).toBe(true);
    expect(formatarTempoReprise(faltaEpisodio.tempo)).toBe('pelo menos 8h');

    // 3) Temporada ausente no mapa de durações + tempo < 1h
    const faltaTemporada = calcularReprise(dezembro, [
      criarEntrada({
        id: 't-ausente',
        mediaType: 'tv',
        tmdbId: 999,
        seasonNumber: 2,
        runtimeMinutes: null,
      }),
      criarEntrada({ id: 'curta', tmdbId: 2, runtimeMinutes: 45 }),
    ]);
    expect(faltaTemporada.tempo.minutos).toBe(45);
    expect(faltaTemporada.tempo.incompleto).toBe(true);
    expect(formatarTempoReprise(faltaTemporada.tempo)).toBe('pelo menos 45 min');
    expect(faltaTemporada.tempo.quadrosPelicula).toBe(1);

    // 4) Tempo exato detalhado vs compacto
    const exato = calcularReprise(dezembro, [
      criarEntrada({ id: 'f1', tmdbId: 1, runtimeMinutes: 2900 }), // 48h 20
    ]);
    expect(exato.tempo.incompleto).toBe(false);
    expect(formatarTempoReprise(exato.tempo, 'detalhado')).toBe('48h 20');
    expect(formatarTempoReprise(exato.tempo, 'compacto')).toBe('48h');
    expect(exato.tempo.unidadeQuadro).toBe('hora');
    expect(exato.tempo.quadrosPelicula).toBe(48);
  });

  test('calcula anual com mês a mês por registro, gêneros por obra distinta, top 5 e quadros por dia', () => {
    const ano2026 = criarPeriodoReprise('ano', 2026);
    const duracoes = new Map<string, DuracaoTemporada>([
      [
        chaveDuracaoTemporada(800, 1),
        { minutos: 600, episodiosComDuracao: 10, episodios: 10 },
      ],
      [
        chaveDuracaoTemporada(800, 2),
        { minutos: 600, episodiosComDuracao: 10, episodios: 10 },
      ],
      [
        chaveDuracaoTemporada(800, 3),
        { minutos: 600, episodiosComDuracao: 10, episodios: 10 },
      ],
    ]);

    const entradas: EntradaReprise[] = [
      // 3 temporadas da mesma série (Drama, Suspense) em setembro
      criarEntrada({
        id: 'tv-1',
        mediaType: 'tv',
        tmdbId: 800,
        seasonNumber: 1,
        title: 'Estação Penumbra',
        watchedOn: '2026-09-05',
        score: 10,
        genres: ['Drama', 'Suspense'],
        runtimeMinutes: null,
      }),
      criarEntrada({
        id: 'tv-2',
        mediaType: 'tv',
        tmdbId: 800,
        seasonNumber: 2,
        title: 'Estação Penumbra',
        watchedOn: '2026-09-12',
        score: 10,
        genres: ['Drama', 'Suspense'],
        runtimeMinutes: null,
      }),
      criarEntrada({
        id: 'tv-3',
        mediaType: 'tv',
        tmdbId: 800,
        seasonNumber: 3,
        title: 'Estação Penumbra',
        watchedOn: '2026-09-20',
        score: 9,
        genres: ['Drama', 'Suspense'],
        runtimeMinutes: null,
      }),
      // 7 filmes ao longo do ano (total = 10 registros -> atinge o mínimo anual)
      criarEntrada({
        id: 'm1',
        tmdbId: 1,
        title: 'Filme A',
        watchedOn: '2026-01-10',
        score: 9,
        genres: ['Drama', 'Comédia'],
        runtimeMinutes: 120,
      }),
      criarEntrada({
        id: 'm2',
        tmdbId: 2,
        title: 'Filme B',
        watchedOn: '2026-01-20',
        score: 8,
        genres: ['Comédia'],
        runtimeMinutes: 100,
      }),
      criarEntrada({
        id: 'm3',
        tmdbId: 3,
        title: 'Filme C',
        watchedOn: '2026-05-03',
        score: 9,
        genres: ['Comédia'],
        runtimeMinutes: 110,
      }),
      criarEntrada({
        id: 'm4',
        tmdbId: 4,
        title: 'Filme D',
        watchedOn: '2026-09-25',
        score: 10,
        scoreStory: 5,
        scoreActing: 5,
        scoreAudiovisual: 5,
        genres: ['Ficção científica'],
        runtimeMinutes: 150,
      }),
      criarEntrada({
        id: 'm5',
        tmdbId: 5,
        title: 'Filme E',
        watchedOn: '2026-10-02',
        score: 7,
        genres: ['Comédia'],
        runtimeMinutes: 90,
      }),
      criarEntrada({
        id: 'm6',
        tmdbId: 6,
        title: 'Filme F',
        watchedOn: '2026-11-15',
        score: 6,
        genres: ['Drama'],
        runtimeMinutes: 120,
      }),
      criarEntrada({
        id: 'm7',
        tmdbId: 7,
        title: 'Filme G',
        watchedOn: '2026-12-30',
        score: 8,
        genres: ['Ação'],
        runtimeMinutes: 130,
      }),
    ];

    const anual = calcularReprise(ano2026, entradas, { duracoesTemporadas: duracoes });

    expect(anual.totalRegistros).toBe(10);
    expect(anual.temMinimo).toBe(true);
    expect(anual.filmes).toBe(7);
    expect(anual.series).toBe(1);
    expect(anual.temporadas).toBe(3);
    expect(anual.primeiroFilme?.tmdbId).toBe(1);
    expect(anual.capasFilmes).toHaveLength(5);
    expect(anual.destaquesSeries).toEqual([
      {
        tmdbId: 800,
        title: 'Estação Penumbra',
        posterPath: '/capa.jpg',
        temporadas: [1, 2, 3],
        totalTemporadas: 3,
        marcadaInteira: false,
      },
    ]);

    // Mês a mês por registro: setembro tem 3 temporadas + 1 filme = 4 (destaque)
    expect(anual.meses).toHaveLength(12);
    expect(anual.meses[0].total).toBe(2); // jan
    expect(anual.meses[8]).toEqual({
      mes: 9,
      sigla: 'S',
      nome: 'setembro',
      total: 4,
      destaque: true,
    });
    expect(anual.meses.filter((m) => m.destaque).map((m) => m.mes)).toEqual([9]);

    // Gêneros: série 800 conta 1 vez (não 3), então Comédia = 4, Drama = 3 (800, m1, m6)
    expect(anual.generos[0]).toEqual({ nome: 'Comédia', total: 4 });
    expect(anual.generos[1]).toEqual({ nome: 'Drama', total: 3 });

    // Top 5: aceita duas temporadas da mesma série concorrendo juntas
    expect(anual.top5).toHaveLength(5);
    expect(anual.melhor?.id).toBe('m4'); // nota 10 com soma de detalhes 15
    expect(anual.top5.map((item) => item.id)).toEqual([
      'm4',
      'tv-2',
      'tv-1',
      'tv-3',
      'm3',
    ]);

    // Tempo anual: 1800 + 820 = 2620 min (~1,82 dia -> 2 quadros de 1 dia)
    expect(anual.tempo.minutos).toBe(2620);
    expect(anual.tempo.unidadeQuadro).toBe('dia');
    expect(anual.tempo.quadrosPelicula).toBe(2);

    expect(anual.cenas).toEqual([
      'abertura',
      'filmes',
      'series',
      'tempo',
      'meses',
      'generos',
      'top5',
      'melhor',
      'resumo',
    ]);
  });

  test('detecta dias com 3 ou mais títulos e exclui registros marcados em fora', () => {
    const dezembro = criarPeriodoReprise('mes', 2026, 12);

    const lote4 = Array.from({ length: 4 }, (_, i) =>
      criarEntrada({
        id: `lote-${i + 1}`,
        tmdbId: 200 + i,
        title: `Antigo ${i + 1}`,
        watchedOn: '2026-12-20',
        score: 10,
      }),
    );
    const diaNormal2 = Array.from({ length: 2 }, (_, i) =>
      criarEntrada({
        id: `ok-${i + 1}`,
        tmdbId: 300 + i,
        title: `Normal ${i + 1}`,
        watchedOn: '2026-12-10',
        score: 7,
      }),
    );
    const outroDia1 = criarEntrada({
      id: 'ok-3',
      tmdbId: 310,
      title: 'Normal 3',
      watchedOn: '2026-12-12',
      score: 7,
    });
    const todas = [...lote4, ...diaNormal2, outroDia1];

    // 2 num dia não dispara; 3 ou mais dispara
    const lotes = detectarDiasEmLote(todas, dezembro);
    expect(lotes).toHaveLength(1);
    expect(lotes[0].data).toBe('2026-12-20');
    expect(lotes[0].total).toBe(4);
    expect(lotes[0].ids).toHaveLength(4);
    expect(lotes[0].amostra).toHaveLength(3);

    // Excluindo os 4 em lote, restam os 3 normais e o melhor passa a ser nota 7
    const filtrada = calcularReprise(dezembro, todas, { fora: lotes[0].ids });
    expect(filtrada.totalRegistros).toBe(3);
    expect(filtrada.filmes).toBe(3);
    expect(filtrada.melhor?.score).toBe(7);
    expect(filtrada.temDiasEmLote).toBe(true);
  });

  test('nota na série inteira + nota na temporada conta como 1 título (não 2) em tudo na Reprise', () => {
    const ano2026 = criarPeriodoReprise('ano', 2026);
    const entradas: EntradaReprise[] = [
      // Mesma série avaliada inteira e na temporada 1 no mesmo dia (abril)
      criarEntrada({
        id: 'ruptura-inteira',
        mediaType: 'tv',
        tmdbId: 95396,
        seasonNumber: null,
        title: 'Ruptura',
        watchedOn: '2026-04-10',
        score: 10,
        runtimeMinutes: null,
      }),
      criarEntrada({
        id: 'ruptura-t1',
        mediaType: 'tv',
        tmdbId: 95396,
        seasonNumber: 1,
        title: 'Ruptura',
        watchedOn: '2026-04-10',
        score: 10,
        runtimeMinutes: null,
      }),
      // Outra série no mesmo dia também com nota na série e na T1:
      // são 2 séries distintas no dia (4 linhas no banco), não deve disparar lote de 3+
      criarEntrada({
        id: 'dark-inteira',
        mediaType: 'tv',
        tmdbId: 70523,
        seasonNumber: null,
        title: 'Dark',
        watchedOn: '2026-04-10',
        score: 9,
        runtimeMinutes: null,
      }),
      criarEntrada({
        id: 'dark-t1',
        mediaType: 'tv',
        tmdbId: 70523,
        seasonNumber: 1,
        title: 'Dark',
        watchedOn: '2026-04-10',
        score: 9,
        runtimeMinutes: null,
      }),
      // Série avaliada só na série inteira (T1 sem nota): nota geral continua no top5
      criarEntrada({
        id: 'urso-inteira',
        mediaType: 'tv',
        tmdbId: 136315,
        seasonNumber: null,
        title: 'O Urso',
        watchedOn: '2026-05-02',
        score: 8,
        runtimeMinutes: null,
      }),
      criarEntrada({
        id: 'urso-t1-sem-nota',
        mediaType: 'tv',
        tmdbId: 136315,
        seasonNumber: 1,
        title: 'O Urso',
        watchedOn: '2026-05-02',
        score: null,
        runtimeMinutes: null,
      }),
    ];

    expect(detectarDiasEmLote(entradas, ano2026)).toEqual([]);

    const reprise = calcularReprise(ano2026, entradas);
    expect(reprise.totalRegistros).toBe(3); // 3 séries, não 6
    expect(reprise.series).toBe(3);
    expect(reprise.temporadas).toBe(3);
    expect(reprise.meses[3].total).toBe(2); // abril = 2, não 4
    expect(reprise.meses[4].total).toBe(1); // maio = 1, não 2
    // Top 5 sem duplicar Ruptura nem Dark, preservando O Urso (só a linha geral tem nota)
    expect(reprise.top5.map((item) => item.id)).toEqual([
      'ruptura-t1',
      'dark-t1',
      'urso-inteira',
    ]);
  });
});
