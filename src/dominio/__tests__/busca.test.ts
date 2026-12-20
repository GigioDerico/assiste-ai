import {
  FunctionsFetchError,
  FunctionsHttpError,
  FunctionsRelayError,
} from '@supabase/supabase-js';

import { ErroFuncaoCliente, chamarFuncao } from '../../dados/funcoes';
import {
  type ItemBusca,
  filtrarResultadosBusca,
  formatarSubtituloBusca,
  termoBuscaValido,
} from '../busca';

const mockInvoke = jest.fn();

jest.mock('../../dados/supabase', () => ({
  supabase: {
    functions: {
      invoke: (...args: unknown[]) => mockInvoke(...args),
    },
  },
}));

describe('termoBuscaValido', () => {
  test('rejeita termos vazios, com apenas espaços ou com menos de 2 caracteres úteis', () => {
    expect(termoBuscaValido('')).toBe(false);
    expect(termoBuscaValido('   ')).toBe(false);
    expect(termoBuscaValido(' a ')).toBe(false);
    expect(termoBuscaValido('x')).toBe(false);
  });

  test('aceita termos com 2 ou mais caracteres após trim', () => {
    expect(termoBuscaValido('op')).toBe(true);
    expect(termoBuscaValido('  op  ')).toBe(true);
    expect(termoBuscaValido('Oppenheimer')).toBe(true);
  });
});

describe('filtrarResultadosBusca', () => {
  const itens: ItemBusca[] = [
    {
      kind: 'movie',
      id: 872585,
      title: 'Oppenheimer',
      year: 2023,
      posterOrProfilePath: '/poster.jpg',
      genresOrKnownFor: ['Drama', 'História'],
    },
    {
      kind: 'tv',
      id: 60574,
      title: 'Peaky Blinders',
      year: 2013,
      posterOrProfilePath: '/serie.jpg',
      genresOrKnownFor: ['Crime', 'Drama'],
    },
    {
      kind: 'person',
      id: 2037,
      title: 'Cillian Murphy',
      year: null,
      posterOrProfilePath: '/perfil.jpg',
      genresOrKnownFor: ['Oppenheimer', 'Peaky Blinders'],
      knownForDepartment: 'Ator',
    },
  ];

  test('retorna todos os itens quando o filtro é all', () => {
    expect(filtrarResultadosBusca(itens, 'all')).toEqual(itens);
  });

  test('filtra corretamente por movie, tv e person', () => {
    expect(filtrarResultadosBusca(itens, 'movie')).toEqual([itens[0]]);
    expect(filtrarResultadosBusca(itens, 'tv')).toEqual([itens[1]]);
    expect(filtrarResultadosBusca(itens, 'person')).toEqual([itens[2]]);
    expect(filtrarResultadosBusca([], 'movie')).toEqual([]);
  });
});

describe('formatarSubtituloBusca', () => {
  test('formata pessoa com departamento e até 2 obras conhecidas', () => {
    expect(
      formatarSubtituloBusca({
        kind: 'person',
        id: 2037,
        title: 'Cillian Murphy',
        year: null,
        posterOrProfilePath: null,
        knownForDepartment: 'Ator',
        genresOrKnownFor: ['Oppenheimer', 'Peaky Blinders', 'Dunkirk'],
      }),
    ).toBe('Ator · Oppenheimer, Peaky Blinders');
  });

  test('formata pessoa sem obras e com fallback para Pessoa quando departamento ausente', () => {
    expect(
      formatarSubtituloBusca({
        kind: 'person',
        id: 1,
        title: 'Alguém',
        year: null,
        posterOrProfilePath: null,
        knownForDepartment: 'Ator',
        genresOrKnownFor: [],
      }),
    ).toBe('Ator');

    expect(
      formatarSubtituloBusca({
        kind: 'person',
        id: 2,
        title: 'Sem Departamento',
        year: null,
        posterOrProfilePath: null,
        genresOrKnownFor: ['Oppenheimer'],
      }),
    ).toBe('Pessoa · Oppenheimer');

    expect(
      formatarSubtituloBusca({
        kind: 'person',
        id: 3,
        title: 'Mínimo',
        year: null,
        posterOrProfilePath: null,
        genresOrKnownFor: [],
      }),
    ).toBe('Pessoa');
  });

  test('formata filme com ano e até 2 gêneros e trata campos opcionais ausentes', () => {
    expect(
      formatarSubtituloBusca({
        kind: 'movie',
        id: 872585,
        title: 'Oppenheimer',
        year: 2023,
        posterOrProfilePath: null,
        genresOrKnownFor: ['Drama', 'História', 'Suspense'],
      }),
    ).toBe('Filme · 2023 · Drama, História');

    expect(
      formatarSubtituloBusca({
        kind: 'movie',
        id: 2,
        title: 'Sem Ano',
        year: null,
        posterOrProfilePath: null,
        genresOrKnownFor: ['Drama'],
      }),
    ).toBe('Filme · Drama');

    expect(
      formatarSubtituloBusca({
        kind: 'movie',
        id: 3,
        title: 'Sem Gênero',
        year: 2023,
        posterOrProfilePath: null,
        genresOrKnownFor: [],
      }),
    ).toBe('Filme · 2023');

    expect(
      formatarSubtituloBusca({
        kind: 'movie',
        id: 4,
        title: 'Só Tipo',
        year: null,
        posterOrProfilePath: null,
        genresOrKnownFor: [],
      }),
    ).toBe('Filme');
  });

  test('formata série com ano e até 2 gêneros e trata campos opcionais ausentes', () => {
    expect(
      formatarSubtituloBusca({
        kind: 'tv',
        id: 60574,
        title: 'Peaky Blinders',
        year: 2013,
        posterOrProfilePath: null,
        genresOrKnownFor: ['Crime', 'Drama', 'Mistério'],
      }),
    ).toBe('Série · 2013 · Crime, Drama');

    expect(
      formatarSubtituloBusca({
        kind: 'tv',
        id: 2,
        title: 'Série Sem Ano',
        year: null,
        posterOrProfilePath: null,
        genresOrKnownFor: ['Crime'],
      }),
    ).toBe('Série · Crime');

    expect(
      formatarSubtituloBusca({
        kind: 'tv',
        id: 3,
        title: 'Série Sem Gênero',
        year: 2013,
        posterOrProfilePath: null,
        genresOrKnownFor: [],
      }),
    ).toBe('Série · 2013');

    expect(
      formatarSubtituloBusca({
        kind: 'tv',
        id: 4,
        title: 'Série Mínima',
        year: null,
        posterOrProfilePath: null,
        genresOrKnownFor: [],
      }),
    ).toBe('Série');
  });
});

describe('chamarFuncao', () => {
  beforeEach(() => {
    mockInvoke.mockReset();
  });

  test('invoca Edge Function e retorna os dados em caso de sucesso', async () => {
    const payload = {
      results: [],
      page: 1,
      totalPages: 1,
      isMock: true,
    };
    mockInvoke.mockResolvedValue({ data: payload, error: null });

    const resposta = await chamarFuncao<
      { action: string; query: string },
      typeof payload
    >('tmdb', { action: 'search', query: 'oppenheimer' });

    expect(mockInvoke).toHaveBeenCalledWith('tmdb', {
      body: { action: 'search', query: 'oppenheimer' },
    });
    expect(resposta).toEqual(payload);
  });

  test('extrai código estruturado { error } e status de FunctionsHttpError', async () => {
    const contexto = {
      status: 429,
      json: jest.fn().mockResolvedValue({ error: 'tmdb_rate_limited' }),
    };
    mockInvoke.mockResolvedValue({
      data: null,
      error: new FunctionsHttpError(contexto),
    });

    await expect(
      chamarFuncao('tmdb', { action: 'search', query: 'op' }),
    ).rejects.toMatchObject({
      name: 'ErroFuncaoCliente',
      codigo: 'tmdb_rate_limited',
      status: 429,
    });

    try {
      await chamarFuncao('tmdb', { action: 'search', query: 'op' });
      throw new Error('Era esperado lançar ErroFuncaoCliente');
    } catch (erro) {
      expect(erro).toBeInstanceOf(ErroFuncaoCliente);
    }
  });

  test('mapeia FunctionsHttpError sem JSON válido para http_error preservando status', async () => {
    const contexto = {
      status: 502,
      json: jest.fn().mockRejectedValue(new SyntaxError('Unexpected token')),
    };
    mockInvoke.mockResolvedValue({
      data: null,
      error: new FunctionsHttpError(contexto),
    });

    await expect(
      chamarFuncao('tmdb', { action: 'search', query: 'op' }),
    ).rejects.toMatchObject({
      name: 'ErroFuncaoCliente',
      codigo: 'http_error',
      status: 502,
    });
  });

  test('mapeia FunctionsRelayError e FunctionsFetchError para ErroFuncaoCliente', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: null,
      error: new FunctionsRelayError({ status: 502 }),
    });

    await expect(
      chamarFuncao('tmdb', { action: 'search', query: 'op' }),
    ).rejects.toMatchObject({
      name: 'ErroFuncaoCliente',
      codigo: 'relay_error',
      status: 502,
    });

    mockInvoke.mockResolvedValueOnce({
      data: null,
      error: new FunctionsFetchError(new Error('Network request failed')),
    });

    await expect(
      chamarFuncao('tmdb', { action: 'search', query: 'op' }),
    ).rejects.toMatchObject({
      name: 'ErroFuncaoCliente',
      codigo: 'network_error',
    });
  });

  test('lança ErroFuncaoCliente quando resposta vem vazia sem error', async () => {
    mockInvoke.mockResolvedValue({ data: null, error: null });

    await expect(
      chamarFuncao('tmdb', { action: 'search', query: 'op' }),
    ).rejects.toMatchObject({
      name: 'ErroFuncaoCliente',
      codigo: 'empty_response',
    });
  });
});
