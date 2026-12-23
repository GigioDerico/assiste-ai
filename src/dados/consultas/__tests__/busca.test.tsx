import React from 'react';
import { Text, View } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react-native';
import type { Session } from '@supabase/supabase-js';

import type { FiltroBusca, ItemBusca, RespostaBuscaTmdb } from '../../../dominio/busca';
import { chamarFuncao } from '../../funcoes';
import { useSession } from '../../sessao';
import { supabase } from '../../supabase';
import {
  useBusca,
  useDebouncedValue,
  useLancamentosSemana,
  useParaVoce,
  useVistosPorUltimo,
} from '../busca';
import { usePerfil } from '../perfil';

jest.mock('../../funcoes', () => ({
  chamarFuncao: jest.fn(),
}));

jest.mock('../../sessao', () => ({
  useSession: jest.fn(),
}));

jest.mock('../perfil', () => ({ usePerfil: jest.fn() }));

jest.mock('../../supabase', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

const mockChamarFuncao = chamarFuncao as jest.MockedFunction<typeof chamarFuncao>;
const mockUseSession = useSession as jest.MockedFunction<typeof useSession>;
const mockSupabaseFrom = supabase.from as jest.Mock;

function criarQueryClientTeste(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: Infinity,
      },
    },
  });
}

function criarSessao(userId = 'user-123'): Session {
  return {
    access_token: 'token',
    refresh_token: 'refresh',
    expires_in: 3600,
    token_type: 'bearer',
    user: {
      id: userId,
      email: 'ana@exemplo.com',
      app_metadata: {},
      user_metadata: {},
      aud: 'authenticated',
      created_at: '2026-01-01T00:00:00.000Z',
    },
  };
}

function DebounceHarness({ valor, atrasoMs }: { valor: string; atrasoMs?: number }) {
  const debounced = useDebouncedValue(valor, atrasoMs);
  return <Text testID="debounced">{debounced}</Text>;
}

function BuscaHarness({ termo, filtro }: { termo: string; filtro: FiltroBusca }) {
  const { data, fetchStatus, isError, error } = useBusca(termo, filtro);

  return (
    <View>
      <Text testID="fetch-status">{fetchStatus}</Text>
      <Text testID="is-error">{String(isError)}</Text>
      <Text testID="error-msg">{error?.message ?? ''}</Text>
      <Text testID="resultados">{JSON.stringify(data ?? null)}</Text>
    </View>
  );
}

function VistosHarness() {
  const { data, fetchStatus, isError, error } = useVistosPorUltimo();

  return (
    <View>
      <Text testID="vistos-fetch-status">{fetchStatus}</Text>
      <Text testID="vistos-is-error">{String(isError)}</Text>
      <Text testID="vistos-error">{error instanceof Error ? error.message : ''}</Text>
      <Text testID="vistos-dados">{JSON.stringify(data ?? null)}</Text>
    </View>
  );
}

const RESULTADOS_CILLIAN: ItemBusca[] = [
  {
    kind: 'person',
    id: 2037,
    title: 'Cillian Murphy',
    year: null,
    posterOrProfilePath: '/cillian.jpg',
    genresOrKnownFor: ['Oppenheimer', 'Peaky Blinders'],
    knownForDepartment: 'Ator',
  },
  {
    kind: 'movie',
    id: 872585,
    title: 'Oppenheimer',
    year: 2023,
    posterOrProfilePath: '/oppenheimer.jpg',
    genresOrKnownFor: ['Drama', 'História'],
  },
  {
    kind: 'tv',
    id: 60574,
    title: 'Peaky Blinders',
    year: 2013,
    posterOrProfilePath: '/peaky.jpg',
    genresOrKnownFor: ['Drama', 'Crime'],
  },
];

describe('useDebouncedValue', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('retorna valor inicial, aplica atraso de 300ms nas atualizações e limpa imediatamente ao esvaziar', async () => {
    const { rerender } = await render(<DebounceHarness valor="op" />);
    expect(screen.getByTestId('debounced').props.children).toBe('op');

    await rerender(<DebounceHarness valor="opp" />);
    expect(screen.getByTestId('debounced').props.children).toBe('op');

    await act(async () => {
      jest.advanceTimersByTime(299);
    });
    expect(screen.getByTestId('debounced').props.children).toBe('op');

    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(screen.getByTestId('debounced').props.children).toBe('opp');

    await rerender(<DebounceHarness valor="   " />);
    expect(screen.getByTestId('debounced').props.children).toBe('   ');
  });
});

describe('useBusca', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    queryClient = criarQueryClientTeste();
  });

  afterEach(() => {
    queryClient.clear();
    jest.useRealTimers();
  });

  test("com termo curto ('c'), mantém fetchStatus === 'idle' e não invoca chamarFuncao", async () => {
    await render(
      <QueryClientProvider client={queryClient}>
        <BuscaHarness termo="c" filtro="all" />
      </QueryClientProvider>,
    );

    expect(screen.getByTestId('fetch-status').props.children).toBe('idle');

    await act(async () => {
      jest.advanceTimersByTime(500);
    });

    expect(screen.getByTestId('fetch-status').props.children).toBe('idle');
    expect(mockChamarFuncao).not.toHaveBeenCalled();
  });

  test('faz debounce de 300ms, chama Edge Function tmdb com filter=all e filtra imediatamente ao trocar filtro', async () => {
    const resposta: RespostaBuscaTmdb = {
      results: RESULTADOS_CILLIAN,
      page: 1,
      totalPages: 1,
    };
    mockChamarFuncao.mockResolvedValue(resposta);

    const { rerender } = await render(
      <QueryClientProvider client={queryClient}>
        <BuscaHarness termo="cillian" filtro="all" />
      </QueryClientProvider>,
    );

    expect(mockChamarFuncao).not.toHaveBeenCalled();

    await act(async () => {
      jest.advanceTimersByTime(299);
    });
    expect(mockChamarFuncao).not.toHaveBeenCalled();

    await act(async () => {
      jest.advanceTimersByTime(1);
    });

    await waitFor(() => {
      expect(mockChamarFuncao).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('resultados').props.children).toBe(
        JSON.stringify(RESULTADOS_CILLIAN),
      );
    });

    expect(mockChamarFuncao).toHaveBeenCalledWith('tmdb', {
      action: 'search',
      query: 'cillian',
      filter: 'all',
      page: 1,
    });

    await rerender(
      <QueryClientProvider client={queryClient}>
        <BuscaHarness termo="cillian" filtro="movie" />
      </QueryClientProvider>,
    );

    expect(screen.getByTestId('resultados').props.children).toBe(
      JSON.stringify([RESULTADOS_CILLIAN[1]]),
    );
    expect(mockChamarFuncao).toHaveBeenCalledTimes(1);

    await rerender(
      <QueryClientProvider client={queryClient}>
        <BuscaHarness termo="cillian" filtro="person" />
      </QueryClientProvider>,
    );

    expect(screen.getByTestId('resultados').props.children).toBe(
      JSON.stringify([RESULTADOS_CILLIAN[0]]),
    );
    expect(mockChamarFuncao).toHaveBeenCalledTimes(1);
  });

  test('limpar o termo para string vazia limpa os resultados imediatamente sem aguardar 300ms', async () => {
    mockChamarFuncao.mockResolvedValue({
      results: RESULTADOS_CILLIAN,
      page: 1,
      totalPages: 1,
    });

    const { rerender } = await render(
      <QueryClientProvider client={queryClient}>
        <BuscaHarness termo="cillian" filtro="all" />
      </QueryClientProvider>,
    );

    await act(async () => {
      jest.advanceTimersByTime(300);
    });

    await waitFor(() => {
      expect(screen.getByTestId('resultados').props.children).toBe(
        JSON.stringify(RESULTADOS_CILLIAN),
      );
    });

    await rerender(
      <QueryClientProvider client={queryClient}>
        <BuscaHarness termo="" filtro="all" />
      </QueryClientProvider>,
    );

    expect(screen.getByTestId('fetch-status').props.children).toBe('idle');
    expect(screen.getByTestId('resultados').props.children).toBe('null');
  });

  test('propaga erro de chamarFuncao no estado da query', async () => {
    mockChamarFuncao.mockRejectedValue(new Error('Falha de rede'));

    await render(
      <QueryClientProvider client={queryClient}>
        <BuscaHarness termo="cillian" filtro="all" />
      </QueryClientProvider>,
    );

    await act(async () => {
      jest.advanceTimersByTime(300);
    });

    await waitFor(() => {
      expect(screen.getByTestId('is-error').props.children).toBe('true');
      expect(screen.getByTestId('error-msg').props.children).toBe('Falha de rede');
    });
  });
});

describe('useVistosPorUltimo', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    jest.clearAllMocks();
    queryClient = criarQueryClientTeste();
  });

  afterEach(() => {
    queryClient.clear();
  });

  test('não consulta Supabase quando não há usuário autenticado', async () => {
    mockUseSession.mockReturnValue({
      sessao: null,
      carregando: false,
      sair: jest.fn(),
      enviarLinkAcesso: jest.fn(),
      entrarComSenha: jest.fn(),
      enviarLinkNovaSenha: jest.fn(),
      atualizarSenha: jest.fn(),
    });

    await render(
      <QueryClientProvider client={queryClient}>
        <VistosHarness />
      </QueryClientProvider>,
    );

    expect(screen.getByTestId('vistos-fetch-status').props.children).toBe('idle');
    expect(mockSupabaseFrom).not.toHaveBeenCalled();
  });

  test('consulta recently_viewed ordenado por viewed_at desc com limite 20 e mapeia para ItemBusca[], ignorando titles nulos', async () => {
    mockUseSession.mockReturnValue({
      sessao: criarSessao('user-42'),
      carregando: false,
      sair: jest.fn(),
      enviarLinkAcesso: jest.fn(),
      entrarComSenha: jest.fn(),
      enviarLinkNovaSenha: jest.fn(),
      atualizarSenha: jest.fn(),
    });

    const mockLimit = jest.fn().mockResolvedValue({
      data: [
        {
          media_type: 'movie',
          tmdb_id: 872585,
          viewed_at: '2026-12-17T10:00:00.000Z',
          titles: {
            media_type: 'movie',
            tmdb_id: 872585,
            title: 'Oppenheimer',
            year: 2023,
            poster_path: '/oppenheimer.jpg',
          },
        },
        {
          media_type: 'tv',
          tmdb_id: 999999,
          viewed_at: '2026-12-16T10:00:00.000Z',
          titles: null,
        },
        {
          media_type: 'tv',
          tmdb_id: 60574,
          viewed_at: '2026-12-15T10:00:00.000Z',
          titles: {
            media_type: 'tv',
            tmdb_id: 60574,
            title: 'Peaky Blinders',
            year: 2013,
            poster_path: null,
          },
        },
      ],
      error: null,
    });
    const mockOrder = jest.fn().mockReturnValue({ limit: mockLimit });
    const mockSelect = jest.fn().mockReturnValue({ order: mockOrder });
    mockSupabaseFrom.mockReturnValue({ select: mockSelect });

    await render(
      <QueryClientProvider client={queryClient}>
        <VistosHarness />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('vistos-dados').props.children).toBe(
        JSON.stringify([
          {
            kind: 'movie',
            id: 872585,
            title: 'Oppenheimer',
            year: 2023,
            posterOrProfilePath: '/oppenheimer.jpg',
            genresOrKnownFor: [],
          },
          {
            kind: 'tv',
            id: 60574,
            title: 'Peaky Blinders',
            year: 2013,
            posterOrProfilePath: null,
            genresOrKnownFor: [],
          },
        ]),
      );
    });

    expect(mockSupabaseFrom).toHaveBeenCalledWith('recently_viewed');
    expect(mockSelect).toHaveBeenCalledWith(
      'media_type, tmdb_id, viewed_at, titles(media_type, tmdb_id, title, year, poster_path)',
    );
    expect(mockOrder).toHaveBeenCalledWith('viewed_at', { ascending: false });
    expect(mockLimit).toHaveBeenCalledWith(20);
  });

  test('propaga erro quando a consulta em recently_viewed retorna error', async () => {
    mockUseSession.mockReturnValue({
      sessao: criarSessao('user-42'),
      carregando: false,
      sair: jest.fn(),
      enviarLinkAcesso: jest.fn(),
      entrarComSenha: jest.fn(),
      enviarLinkNovaSenha: jest.fn(),
      atualizarSenha: jest.fn(),
    });

    const mockLimit = jest.fn().mockResolvedValue({
      data: null,
      error: new Error('Erro no banco'),
    });
    const mockOrder = jest.fn().mockReturnValue({ limit: mockLimit });
    const mockSelect = jest.fn().mockReturnValue({ order: mockOrder });
    mockSupabaseFrom.mockReturnValue({ select: mockSelect });

    await render(
      <QueryClientProvider client={queryClient}>
        <VistosHarness />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('vistos-is-error').props.children).toBe('true');
      expect(screen.getByTestId('vistos-error').props.children).toBe('Erro no banco');
    });
  });
});

function LancamentosHarness({ filtro }: { filtro: FiltroBusca }) {
  const q = useLancamentosSemana(filtro);
  return (
    <View>
      <Text testID="lanc-fetch-status">{q.fetchStatus}</Text>
      <Text testID="lanc-dados">
        {JSON.stringify(
          q.data ?? { filmes: [], series: [], maisBemAvaliados: [], pessoas: [] },
        )}
      </Text>
    </View>
  );
}

describe('useLancamentosSemana', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    jest.clearAllMocks();
    queryClient = criarQueryClientTeste();
  });

  test('fica ocioso sem usuário autenticado', async () => {
    mockUseSession.mockReturnValue({
      sessao: null,
      carregando: false,
      sair: jest.fn(),
      enviarLinkAcesso: jest.fn(),
      entrarComSenha: jest.fn(),
      enviarLinkNovaSenha: jest.fn(),
      atualizarSenha: jest.fn(),
    });

    await render(
      <QueryClientProvider client={queryClient}>
        <LancamentosHarness filtro="all" />
      </QueryClientProvider>,
    );

    expect(screen.getByTestId('lanc-fetch-status').props.children).toBe('idle');
    expect(mockChamarFuncao).not.toHaveBeenCalled();
  });

  test('busca lançamentos de filmes, séries e mais bem avaliados e filtra sem nova chamada', async () => {
    mockUseSession.mockReturnValue({
      sessao: criarSessao('user-99'),
      carregando: false,
      sair: jest.fn(),
      enviarLinkAcesso: jest.fn(),
      entrarComSenha: jest.fn(),
      enviarLinkNovaSenha: jest.fn(),
      atualizarSenha: jest.fn(),
    });

    mockChamarFuncao.mockResolvedValue({
      filmes: [
        {
          kind: 'movie',
          id: 1,
          title: 'Filme Novo',
          year: 2026,
          posterOrProfilePath: '/f.jpg',
          genresOrKnownFor: ['Drama'],
        },
      ],
      series: [
        {
          kind: 'tv',
          id: 2,
          title: 'Série Nova',
          year: 2026,
          posterOrProfilePath: '/s.jpg',
          genresOrKnownFor: ['Crime'],
        },
      ],
      maisBemAvaliados: [
        {
          kind: 'movie',
          id: 1,
          title: 'Filme Novo',
          year: 2026,
          posterOrProfilePath: '/f.jpg',
          genresOrKnownFor: ['Drama'],
        },
        {
          kind: 'tv',
          id: 2,
          title: 'Série Nova',
          year: 2026,
          posterOrProfilePath: '/s.jpg',
          genresOrKnownFor: ['Crime'],
        },
      ],
      pessoas: [
        {
          kind: 'person',
          id: 2037,
          title: 'Cillian Murphy',
          year: null,
          posterOrProfilePath: '/c.jpg',
          genresOrKnownFor: ['Oppenheimer'],
        },
      ],
    });

    const { rerender } = await render(
      <QueryClientProvider client={queryClient}>
        <LancamentosHarness filtro="all" />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      const dados = JSON.parse(screen.getByTestId('lanc-dados').props.children);
      expect(dados.filmes).toHaveLength(1);
      expect(dados.series).toHaveLength(1);
      expect(dados.maisBemAvaliados).toHaveLength(2);
      expect(dados.pessoas).toHaveLength(1);
    });
    expect(mockChamarFuncao).toHaveBeenCalledWith('tmdb', { action: 'trending' });

    await rerender(
      <QueryClientProvider client={queryClient}>
        <LancamentosHarness filtro="tv" />
      </QueryClientProvider>,
    );

    const filtrados = JSON.parse(screen.getByTestId('lanc-dados').props.children);
    expect(filtrados.filmes).toHaveLength(0);
    expect(filtrados.series).toHaveLength(1);
    expect(filtrados.maisBemAvaliados).toHaveLength(1);
    expect(filtrados.maisBemAvaliados[0].title).toBe('Série Nova');
    expect(mockChamarFuncao).toHaveBeenCalledTimes(1);
  });
});

describe('useParaVoce', () => {
  let queryClient: QueryClient;
  const item = (kind: 'movie' | 'tv', id: number): ItemBusca => ({
    kind,
    id,
    title: `${kind}-${id}`,
    year: 2026,
    posterOrProfilePath: null,
    genresOrKnownFor: [],
  });
  const resposta = (results: ItemBusca[], page = 1) => ({
    results,
    page,
    totalPages: 3,
  });
  const visto = { assistido: true, score: null, temporadaNota: null, naLista: false };

  function Faixa({
    estados = new Map(),
  }: {
    estados?: Parameters<typeof useParaVoce>[0];
  }) {
    const faixa = useParaVoce(estados);
    return <Text testID="faixa">{faixa.map((i) => i.title).join(',')}</Text>;
  }

  const texto = () => screen.getByTestId('faixa').props.children;
  const montar = (elemento: React.ReactElement) =>
    render(<QueryClientProvider client={queryClient}>{elemento}</QueryClientProvider>);

  beforeEach(() => {
    jest.clearAllMocks();
    queryClient = criarQueryClientTeste();
    mockUseSession.mockReturnValue({
      sessao: criarSessao(),
      carregando: false,
    } as unknown as ReturnType<typeof useSession>);
    (usePerfil as jest.Mock).mockReturnValue({ favoriteGenres: ['terror', 'comedia'] });
  });

  afterEach(() => queryClient.clear());

  test('pede qualquer um dos gêneros e intercala filme e série', async () => {
    mockChamarFuncao.mockResolvedValue(
      resposta([item('movie', 1), item('movie', 2), item('tv', 3)]),
    );
    await montar(<Faixa />);

    await waitFor(() => expect(texto()).toBe('movie-1,tv-3,movie-2'));
    expect(mockChamarFuncao).toHaveBeenCalledTimes(1);
    expect(mockChamarFuncao).toHaveBeenCalledWith('tmdb', {
      action: 'discover',
      filter: 'all',
      genreMode: 'any',
      movieGenreIds: [27, 35],
      tvGenreIds: [35],
      withoutGenreIds: [16],
      topRated: false,
      page: 1,
    });
  });

  test('tudo já visto na página 1 pede a página 2 uma vez', async () => {
    mockChamarFuncao.mockImplementation(async (_nome, corpo) =>
      resposta([item('movie', (corpo as { page: number }).page)]),
    );
    await montar(<Faixa estados={new Map([['movie:1', visto]])} />);

    await waitFor(() => expect(texto()).toBe('movie-2'));
    expect(mockChamarFuncao).toHaveBeenCalledTimes(2);
  });

  test('sem gênero não consulta', async () => {
    (usePerfil as jest.Mock).mockReturnValue({ favoriteGenres: [] });
    await montar(<Faixa />);

    expect(texto()).toBe('');
    expect(mockChamarFuncao).not.toHaveBeenCalled();
  });

  test('erro na consulta deixa a faixa vazia', async () => {
    mockChamarFuncao.mockRejectedValue(new Error('falhou'));
    await montar(<Faixa />);

    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(mockChamarFuncao).toHaveBeenCalledTimes(1);
    expect(texto()).toBe('');
  });
});
