import fs from 'fs';
import path from 'path';

import {
  alternarGeneroFavorito,
  construirResumoFiltrosBusca,
  formatarRotuloPeriodo,
  GENEROS_UNIFICADOS,
  montarFaixaParaVoce,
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

describe('gêneros favoritos', () => {
  test('marca na ordem de escolha, desmarca e ignora o sexto', () => {
    expect(alternarGeneroFavorito(['drama'], 'acao')).toEqual(['drama', 'acao']);
    expect(alternarGeneroFavorito(['drama', 'acao'], 'drama')).toEqual(['acao']);
    const cinco = ['acao', 'aventura', 'comedia', 'crime', 'drama'];
    expect(alternarGeneroFavorito(cinco, 'terror')).toEqual(cinco);
  });

  const titulo = (kind: string, id: number) => ({ kind, id });
  const estado = { score: null, temporadaNota: null };

  test('intercala filme e série e tira repetidos, pessoas e já conhecidos', () => {
    const estados = new Map([
      ['movie:8', { ...estado, assistido: true, naLista: false }],
      ['tv:9', { ...estado, assistido: false, naLista: true }],
    ]);
    const faixa = montarFaixaParaVoce(
      [
        titulo('movie', 1),
        titulo('movie', 2),
        titulo('movie', 3),
        titulo('movie', 1),
        titulo('movie', 8),
        titulo('tv', 9),
        titulo('person', 4),
        titulo('tv', 1),
      ],
      estados,
      20,
    );
    expect(faixa).toEqual([
      titulo('movie', 1),
      titulo('tv', 1),
      titulo('movie', 2),
      titulo('movie', 3),
    ]);
  });

  test('respeita o limite', () => {
    const muitos = Array.from({ length: 30 }, (_, i) => titulo('movie', i + 1));
    expect(montarFaixaParaVoce(muitos, new Map(), 20)).toHaveLength(20);
  });

  test('o check do banco aceita exatamente os gêneros do app', () => {
    const sql = fs.readFileSync(
      path.join(
        __dirname,
        '../../../supabase/migrations/20261223150000_generos_favoritos.sql',
      ),
      'utf8',
    );
    const lista = sql.match(/array\[([^\]]+)\]/)?.[1] ?? '';
    expect(lista.match(/[a-z-]+/g)).toEqual(GENEROS_UNIFICADOS.map((g) => g.id));
  });
});
