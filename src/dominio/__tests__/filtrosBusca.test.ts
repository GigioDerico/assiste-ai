import type { ItemBusca } from '../busca';
import {
  aplicarFiltroMeuStatus,
  construirResumoFiltrosAvancados,
  contarFiltrosAvancadosAtivos,
  ESTADO_FILTROS_INICIAL,
  formatarRotuloStreamings,
  obterIdsTmdbExcluidos,
  resolverIntervaloDuracao,
  temAlgumFiltroAtivo,
} from '../filtrosBusca';
import { TMDB_GENERO_ANIMACAO_ID } from '../generos';

describe('filtrosBusca', () => {
  test('obterIdsTmdbExcluidos combina exclusões manuais e regra de Animação', () => {
    expect(obterIdsTmdbExcluidos(['comedia'], ['terror', 'romance'])).toEqual({
      withoutMovieGenreIds: [TMDB_GENERO_ANIMACAO_ID, 27, 10749],
      withoutTvGenreIds: [TMDB_GENERO_ANIMACAO_ID],
    });

    // Se o gênero também está incluído, não é excluído.
    expect(obterIdsTmdbExcluidos(['animacao', 'drama'], ['drama', 'crime'])).toEqual({
      withoutMovieGenreIds: [80],
      withoutTvGenreIds: [80],
    });
  });

  test('aplicarFiltroMeuStatus filtra conforme histórico do usuário', () => {
    const itens: ItemBusca[] = [
      {
        kind: 'movie',
        id: 1,
        title: 'Assistido com nota',
        year: 2024,
        posterOrProfilePath: null,
        genresOrKnownFor: [],
      },
      {
        kind: 'movie',
        id: 2,
        title: 'Assistido sem nota',
        year: 2024,
        posterOrProfilePath: null,
        genresOrKnownFor: [],
      },
      {
        kind: 'tv',
        id: 3,
        title: 'Na lista',
        year: 2025,
        posterOrProfilePath: null,
        genresOrKnownFor: [],
      },
      {
        kind: 'movie',
        id: 4,
        title: 'Inédito',
        year: 2026,
        posterOrProfilePath: null,
        genresOrKnownFor: [],
      },
    ];

    const estados = new Map([
      ['movie:1', { assistido: true, naLista: false, score: 9, temporadaNota: null }],
      ['movie:2', { assistido: true, naLista: false, score: null, temporadaNota: null }],
      ['tv:3', { assistido: false, naLista: true, score: null, temporadaNota: null }],
    ]);

    expect(aplicarFiltroMeuStatus(itens, 'todos', estados).map((i) => i.id)).toEqual([
      1, 2, 3, 4,
    ]);
    expect(
      aplicarFiltroMeuStatus(itens, 'ocultar_assistidos', estados).map((i) => i.id),
    ).toEqual([3, 4]);
    expect(
      aplicarFiltroMeuStatus(itens, 'so_ineditos', estados).map((i) => i.id),
    ).toEqual([4]);
    expect(
      aplicarFiltroMeuStatus(itens, 'sem_minha_nota', estados).map((i) => i.id),
    ).toEqual([2, 3, 4]);
  });

  test('conta filtros avançados e detecta se há algum filtro ativo', () => {
    expect(contarFiltrosAvancadosAtivos(ESTADO_FILTROS_INICIAL)).toBe(0);
    expect(temAlgumFiltroAtivo(ESTADO_FILTROS_INICIAL)).toBe(false);

    const estadoComAvancados = {
      ...ESTADO_FILTROS_INICIAL,
      notaPublica: 'sem_nota' as const,
      meuStatus: 'ocultar_assistidos' as const,
      idioma: 'ko' as const,
      duracaoFilme: 'curto' as const,
    };
    expect(contarFiltrosAvancadosAtivos(estadoComAvancados)).toBe(4);
    expect(temAlgumFiltroAtivo(estadoComAvancados)).toBe(true);

    // Em tipo Séries, duração de filme não conta.
    expect(contarFiltrosAvancadosAtivos({ ...estadoComAvancados, filter: 'tv' })).toBe(3);

    // Em tipo Pessoas, filtros avançados ficam inativos.
    expect(
      contarFiltrosAvancadosAtivos({ ...estadoComAvancados, filter: 'person' }),
    ).toBe(0);
  });

  test('formata streamings, duração e resumo legível de filtros', () => {
    expect(formatarRotuloStreamings([])).toBe('Todos');
    expect(formatarRotuloStreamings([8])).toBe('Netflix');
    expect(formatarRotuloStreamings([8, 1899, 337])).toBe('Netflix +2');

    expect(resolverIntervaloDuracao('curto')).toEqual({ runtimeMax: 90 });
    expect(resolverIntervaloDuracao('medio')).toEqual({
      runtimeMin: 90,
      runtimeMax: 135,
    });
    expect(resolverIntervaloDuracao('longo')).toEqual({ runtimeMin: 135 });

    expect(
      construirResumoFiltrosAvancados({
        filter: 'all',
        situacao: 'nos_cinemas',
        generosIds: ['drama', 'suspense'],
        modoGeneros: 'any',
        generosExcluidosIds: ['terror'],
        streamingIds: [8],
        ordenacao: 'estreia_proxima',
        notaPublica: 'sem_nota',
        meuStatus: 'ocultar_assistidos',
        idioma: 'pt',
        duracaoFilme: 'curto',
      }),
    ).toBe(
      'Filmes · Nos cinemas · Drama ou Suspense · sem Terror · Netflix · Sem nota ainda · Português (Brasil) · Até 1h30 · Esconder já assistidos · estreia mais próxima',
    );
  });
});
