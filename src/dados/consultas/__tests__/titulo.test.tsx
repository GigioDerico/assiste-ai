import React from 'react';
import { Text, View } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react-native';
import type { Session } from '@supabase/supabase-js';

import { chamarFuncao } from '../../funcoes';
import { useSession } from '../../sessao';
import { supabase } from '../../supabase';
import {
  converterTipoRotaParaMedia,
  registrarVistoPorUltimo,
  useNotasExternas,
  useRegistrarVistoPorUltimo,
  useTituloDetalhes,
  useTraduzirTexto,
  type DetalhesTitulo,
  type NotasExternas,
} from '../titulo';

jest.mock('../../funcoes', () => ({
  chamarFuncao: jest.fn(),
}));

jest.mock('../../sessao', () => ({
  useSession: jest.fn(),
}));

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
      mutations: {
        retry: false,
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

const DETALHES_OPPENHEIMER: DetalhesTitulo = {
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
  posterPath: '/oppenheimer.jpg',
  backdropPath: '/backdrop.jpg',
  tmdbVoteAverage: 8.1,
  overview: 'A história de J. Robert Oppenheimer.',
  overviewNeedsTranslation: false,
  cast: [
    {
      id: 2037,
      name: 'Cillian Murphy',
      character: 'J. Robert Oppenheimer',
      profilePath: '/cillian.jpg',
    },
  ],
  seasons: [],
  reviews: [],
};

const NOTAS_OPPENHEIMER: NotasExternas = {
  imdbId: 'tt15398776',
  imdbRating: 8.3,
  imdbVotes: 954000,
  rottenTomatoes: 93,
  metacritic: 90,
};

function TituloDetalhesHarness({
  tipo,
  id,
}: {
  tipo: string | undefined;
  id: number | null;
}) {
  const { data, fetchStatus, isError, error } = useTituloDetalhes(tipo, id);
  return (
    <View>
      <Text testID="fetch-status">{fetchStatus}</Text>
      <Text testID="is-error">{String(isError)}</Text>
      <Text testID="error-msg">{error?.message ?? ''}</Text>
      <Text testID="dados">{JSON.stringify(data ?? null)}</Text>
    </View>
  );
}

function NotasExternasHarness({ imdbId }: { imdbId: string | null | undefined }) {
  const { data, fetchStatus, isError, isSuccess } = useNotasExternas(imdbId);
  return (
    <View>
      <Text testID="notas-fetch-status">{fetchStatus}</Text>
      <Text testID="notas-is-error">{String(isError)}</Text>
      <Text testID="notas-is-success">{String(isSuccess)}</Text>
      <Text testID="notas-dados">{JSON.stringify(data ?? null)}</Text>
    </View>
  );
}

function TraducaoHarness({
  onReady,
}: {
  onReady: (fn: (t: string) => Promise<string>) => void;
}) {
  const mutacao = useTraduzirTexto();
  React.useEffect(() => {
    onReady(mutacao.mutateAsync);
  }, [mutacao.mutateAsync, onReady]);
  return <Text testID="traducao-status">{mutacao.status}</Text>;
}

function RegistrarVistoHarness({
  mediaType,
  tmdbId,
  carregado,
}: {
  mediaType: 'movie' | 'tv' | null | undefined;
  tmdbId: number | null | undefined;
  carregado: boolean;
}) {
  useRegistrarVistoPorUltimo(mediaType, tmdbId, carregado);
  return <Text testID="montado">ok</Text>;
}

describe('converterTipoRotaParaMedia', () => {
  test('converte filme->movie, serie->tv e retorna null para demais valores', () => {
    expect(converterTipoRotaParaMedia('filme')).toBe('movie');
    expect(converterTipoRotaParaMedia('serie')).toBe('tv');
    expect(converterTipoRotaParaMedia('pessoa')).toBeNull();
    expect(converterTipoRotaParaMedia(undefined)).toBeNull();
    expect(converterTipoRotaParaMedia('')).toBeNull();
  });
});

describe('useTituloDetalhes', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    jest.clearAllMocks();
    queryClient = criarQueryClientTeste();
  });

  afterEach(() => {
    queryClient.clear();
  });

  test('mantém idle quando tipo ou id são inválidos', async () => {
    await render(
      <QueryClientProvider client={queryClient}>
        <TituloDetalhesHarness tipo="invalido" id={872585} />
      </QueryClientProvider>,
    );

    expect(screen.getByTestId('fetch-status').props.children).toBe('idle');
    expect(mockChamarFuncao).not.toHaveBeenCalled();

    await render(
      <QueryClientProvider client={queryClient}>
        <TituloDetalhesHarness tipo="filme" id={0} />
      </QueryClientProvider>,
    );
    expect(mockChamarFuncao).not.toHaveBeenCalled();
  });

  test('busca detalhes do título via Edge Function tmdb com action=title', async () => {
    mockChamarFuncao.mockResolvedValue(DETALHES_OPPENHEIMER);

    await render(
      <QueryClientProvider client={queryClient}>
        <TituloDetalhesHarness tipo="filme" id={872585} />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('dados').props.children).toBe(
        JSON.stringify(DETALHES_OPPENHEIMER),
      );
    });

    expect(mockChamarFuncao).toHaveBeenCalledWith('tmdb', {
      action: 'title',
      mediaType: 'movie',
      tmdbId: 872585,
    });
  });

  test('propaga erro quando a Edge Function tmdb falha', async () => {
    mockChamarFuncao.mockRejectedValue(new Error('TMDB indisponível'));

    await render(
      <QueryClientProvider client={queryClient}>
        <TituloDetalhesHarness tipo="serie" id={60574} />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('is-error').props.children).toBe('true');
      expect(screen.getByTestId('error-msg').props.children).toBe('TMDB indisponível');
    });
  });
});

describe('useNotasExternas', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    jest.clearAllMocks();
    queryClient = criarQueryClientTeste();
  });

  afterEach(() => {
    queryClient.clear();
  });

  test('não consulta ratings quando imdbId é nulo', async () => {
    await render(
      <QueryClientProvider client={queryClient}>
        <NotasExternasHarness imdbId={null} />
      </QueryClientProvider>,
    );

    expect(screen.getByTestId('notas-fetch-status').props.children).toBe('idle');
    expect(mockChamarFuncao).not.toHaveBeenCalled();
  });

  test('retorna notas externas quando ratings responde com sucesso', async () => {
    mockChamarFuncao.mockResolvedValue(NOTAS_OPPENHEIMER);

    await render(
      <QueryClientProvider client={queryClient}>
        <NotasExternasHarness imdbId="tt15398776" />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('notas-dados').props.children).toBe(
        JSON.stringify(NOTAS_OPPENHEIMER),
      );
    });

    expect(mockChamarFuncao).toHaveBeenCalledWith('ratings', { imdbId: 'tt15398776' });
  });

  test('retorna null silenciosamente quando ratings falha sem quebrar a tela', async () => {
    mockChamarFuncao.mockRejectedValue(new Error('OMDb timeout'));

    await render(
      <QueryClientProvider client={queryClient}>
        <NotasExternasHarness imdbId="tt15398776" />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('notas-is-success').props.children).toBe('true');
    });

    expect(screen.getByTestId('notas-is-error').props.children).toBe('false');
    expect(screen.getByTestId('notas-dados').props.children).toBe('null');
  });
});

describe('useTraduzirTexto', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    jest.clearAllMocks();
    queryClient = criarQueryClientTeste();
  });

  afterEach(() => {
    queryClient.clear();
  });

  test('chama Edge Function translate e retorna translatedText', async () => {
    mockChamarFuncao.mockResolvedValue({
      translatedText: 'Três horas que passam voando.',
      cached: false,
    });

    let acionar: ((t: string) => Promise<string>) | undefined;
    await render(
      <QueryClientProvider client={queryClient}>
        <TraducaoHarness
          onReady={(fn) => {
            acionar = fn;
          }}
        />
      </QueryClientProvider>,
    );

    let resultado = '';
    await act(async () => {
      resultado = await acionar!('Three hours that fly by.');
    });

    await waitFor(() => {
      expect(screen.getByTestId('traducao-status').props.children).toBe('success');
    });

    expect(resultado).toBe('Três horas que passam voando.');
    expect(mockChamarFuncao).toHaveBeenCalledWith('translate', {
      text: 'Three hours that fly by.',
    });
  });
});

describe('registrarVistoPorUltimo e useRegistrarVistoPorUltimo', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    jest.clearAllMocks();
    queryClient = criarQueryClientTeste();
  });

  afterEach(() => {
    queryClient.clear();
  });

  test('faz upsert em recently_viewed com onConflict user_id,media_type,tmdb_id', async () => {
    const mockUpsert = jest.fn().mockResolvedValue({ error: null });
    mockSupabaseFrom.mockReturnValue({ upsert: mockUpsert });

    await registrarVistoPorUltimo('user-1', 'movie', 872585);

    expect(mockSupabaseFrom).toHaveBeenCalledWith('recently_viewed');
    expect(mockUpsert).toHaveBeenCalledWith(
      {
        user_id: 'user-1',
        media_type: 'movie',
        tmdb_id: 872585,
        viewed_at: expect.any(String),
      },
      { onConflict: 'user_id,media_type,tmdb_id' },
    );
  });

  test('ignora erro de recently_viewed silenciosamente sem lançar exceção', async () => {
    const spyWarn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const mockUpsert = jest.fn().mockResolvedValue({ error: { message: 'FK failed' } });
    mockSupabaseFrom.mockReturnValue({ upsert: mockUpsert });

    await expect(
      registrarVistoPorUltimo('user-1', 'movie', 872585),
    ).resolves.toBeUndefined();
    spyWarn.mockRestore();
  });

  test('useRegistrarVistoPorUltimo registra uma única vez quando carregado e invalida vistos-por-ultimo', async () => {
    mockUseSession.mockReturnValue({
      sessao: criarSessao('user-42'),
      carregando: false,
      sair: jest.fn(),
      enviarLinkAcesso: jest.fn(),
      entrarComSenha: jest.fn(),
      enviarLinkNovaSenha: jest.fn(),
      atualizarSenha: jest.fn(),
    });
    const mockUpsert = jest.fn().mockResolvedValue({ error: null });
    mockSupabaseFrom.mockReturnValue({ upsert: mockUpsert });
    const spyInvalidate = jest.spyOn(queryClient, 'invalidateQueries');

    const { rerender } = await render(
      <QueryClientProvider client={queryClient}>
        <RegistrarVistoHarness mediaType="movie" tmdbId={872585} carregado={false} />
      </QueryClientProvider>,
    );

    expect(mockUpsert).not.toHaveBeenCalled();

    await rerender(
      <QueryClientProvider client={queryClient}>
        <RegistrarVistoHarness mediaType="movie" tmdbId={872585} carregado />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(mockUpsert).toHaveBeenCalledTimes(1);
      expect(spyInvalidate).toHaveBeenCalledWith({ queryKey: ['vistos-por-ultimo'] });
    });

    await rerender(
      <QueryClientProvider client={queryClient}>
        <RegistrarVistoHarness mediaType="movie" tmdbId={872585} carregado />
      </QueryClientProvider>,
    );

    expect(mockUpsert).toHaveBeenCalledTimes(1);
  });
});
