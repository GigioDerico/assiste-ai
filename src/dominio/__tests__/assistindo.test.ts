import {
  avancarEpisodio,
  diasParado,
  estaNoUltimoEpisodio,
  proximoEpisodio,
  rotuloEpisodio,
  tempoRelativo,
} from '../assistindo';

const T = [
  { seasonNumber: 0, episodeCount: 3 },
  { seasonNumber: 1, episodeCount: 2 },
  { seasonNumber: 2, episodeCount: 8 },
  { seasonNumber: 3, episodeCount: 0 },
];

describe('avancarEpisodio', () => {
  it.each([
    [{ temporada: 1, episodio: 1 }, { temporada: 1, episodio: 2 }, false, false],
    [{ temporada: 1, episodio: 2 }, { temporada: 2, episodio: 1 }, true, false],
    // temporada 3 com episodeCount 0 (desconhecido): soma normalmente
    [{ temporada: 3, episodio: 4 }, { temporada: 3, episodio: 5 }, false, false],
    // além do total da T2, mas existe T3: avança para T3 E1
    [{ temporada: 2, episodio: 9 }, { temporada: 3, episodio: 1 }, true, false],
  ])('%p -> %p', (atual, ponto, temporadaAcabou, noLimite) => {
    expect(avancarEpisodio(T, atual)).toEqual({ ponto, temporadaAcabou, noLimite });
  });

  it('última temporada com total conhecido trava no último episódio sem passar do limite', () => {
    expect(avancarEpisodio(T.slice(0, 3), { temporada: 2, episodio: 8 })).toEqual({
      ponto: { temporada: 2, episodio: 8 },
      temporadaAcabou: true,
      noLimite: true,
    });
    expect(avancarEpisodio(T.slice(0, 3), { temporada: 2, episodio: 10 })).toEqual({
      ponto: { temporada: 2, episodio: 8 },
      temporadaAcabou: true,
      noLimite: true,
    });
  });

  it('sem temporadas conhecidas só soma', () => {
    expect(avancarEpisodio([], { temporada: 1, episodio: 5 })).toEqual({
      ponto: { temporada: 1, episodio: 6 },
      temporadaAcabou: false,
      noLimite: false,
    });
  });
});

describe('estaNoUltimoEpisodio', () => {
  const duasTemporadas = [
    { seasonNumber: 1, episodeCount: 2 },
    { seasonNumber: 2, episodeCount: 8 },
  ];

  it('retorna true só no último episódio conhecido da última temporada', () => {
    expect(estaNoUltimoEpisodio(duasTemporadas, { temporada: 1, episodio: 2 })).toBe(
      false,
    );
    expect(estaNoUltimoEpisodio(duasTemporadas, { temporada: 2, episodio: 7 })).toBe(
      false,
    );
    expect(estaNoUltimoEpisodio(duasTemporadas, { temporada: 2, episodio: 8 })).toBe(
      true,
    );
    expect(estaNoUltimoEpisodio([], { temporada: 2, episodio: 8 })).toBe(false);
  });
});

describe('proximoEpisodio', () => {
  it('começa em T1 E1', () => {
    expect(proximoEpisodio(T, null)).toEqual({ temporada: 1, episodio: 1 });
  });

  it('segue o último marcado e respeita o limite da última temporada', () => {
    expect(proximoEpisodio(T, { temporada: 1, episodio: 2 })).toEqual({
      temporada: 2,
      episodio: 1,
    });
    expect(proximoEpisodio(T.slice(0, 3), { temporada: 2, episodio: 8 })).toEqual({
      temporada: 2,
      episodio: 8,
    });
  });
});

describe('diasParado', () => {
  const agora = new Date('2026-12-23T12:00:00Z');

  it('só conta a partir de 7 dias', () => {
    expect(diasParado('2026-12-17T12:00:00Z', agora)).toBeNull();
    expect(diasParado('2026-12-16T12:00:00Z', agora)).toBe(7);
  });
});

it('rotuloEpisodio', () => {
  expect(rotuloEpisodio(2, 5)).toBe('T2 E5');
});

describe('tempoRelativo', () => {
  const agora = new Date('2026-12-23T12:00:00Z');

  it.each([
    ['2026-12-23T12:00:30Z', 'agora'],
    ['2026-12-23T11:59:30Z', 'agora'],
    ['2026-12-23T11:55:00Z', 'há 5 min'],
    ['2026-12-23T10:00:00Z', 'há 2 h'],
    ['2026-12-22T06:00:00Z', 'ontem'],
    ['2026-12-20T12:00:00Z', 'há 3 dias'],
  ])('%s -> %s', (updatedAt, texto) => {
    expect(tempoRelativo(updatedAt, agora)).toBe(texto);
  });
});
