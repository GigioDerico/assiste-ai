import {
  construirResumoFiltrosBusca,
  formatarRotuloPeriodo,
  obterIdsTmdbPorGeneros,
  resolverIntervaloPeriodo,
  TMDB_GENERO_ANIMACAO_ID,
} from '../generos';

describe('generos e períodos de busca', () => {
  test('exclui Animação (16) quando há gênero escolhido sem incluir Animação', () => {
    expect(obterIdsTmdbPorGeneros(['romance'])).toEqual({
      movieGenreIds: [10749],
      tvGenreIds: [],
      withoutGenreIds: [TMDB_GENERO_ANIMACAO_ID],
    });
  });

  test('mantém Animação permitida quando Animação é escolhida sozinha ou combinada com outro gênero', () => {
    expect(obterIdsTmdbPorGeneros(['animacao'])).toEqual({
      movieGenreIds: [16],
      tvGenreIds: [16],
      withoutGenreIds: [],
    });

    expect(obterIdsTmdbPorGeneros(['animacao', 'romance'])).toEqual({
      movieGenreIds: [16, 10749],
      tvGenreIds: [16],
      withoutGenreIds: [],
    });

    expect(obterIdsTmdbPorGeneros([])).toEqual({
      movieGenreIds: [],
      tvGenreIds: [],
      withoutGenreIds: [],
    });
  });

  test('resolve intervalos de datas para períodos predefinidos e personalizados', () => {
    expect(resolverIntervaloPeriodo('decada_2020')).toEqual({
      dateFrom: '2020-01-01',
      dateTo: '2029-12-31',
    });

    expect(resolverIntervaloPeriodo('classicos')).toEqual({
      dateFrom: null,
      dateTo: '1989-12-31',
    });

    expect(resolverIntervaloPeriodo('este_ano', '', '', 2026)).toEqual({
      dateFrom: '2026-01-01',
      dateTo: '2026-12-31',
    });

    expect(resolverIntervaloPeriodo('personalizado', '2015-03-01', '2018-10-31')).toEqual(
      {
        dateFrom: '2015-03-01',
        dateTo: '2018-10-31',
      },
    );

    expect(formatarRotuloPeriodo('personalizado', '2015-03-01', '2018-10-31')).toBe(
      '01/03/2015 a 31/10/2018',
    );
  });

  test('monta resumo incluindo período quando diferente de Qualquer data', () => {
    expect(construirResumoFiltrosBusca('movie', ['romance'], true, 'Anos 2020')).toBe(
      'Filmes · Romance · Anos 2020 · melhores avaliados',
    );
  });
});
