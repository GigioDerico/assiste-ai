import React from 'react';
import { Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Session } from '@supabase/supabase-js';
import { act, render, screen, waitFor } from '@testing-library/react-native';

import { ThemeProvider, useTema } from '../../../temas/ThemeProvider';
import { useSession } from '../../sessao';
import { supabase } from '../../supabase';
import {
  useAtualizarPerfil,
  usePerfil,
  useRemoverAvatar,
  useSincronizarTemaPerfil,
} from '../perfil';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('../../sessao', () => ({
  useSession: jest.fn(),
}));

jest.mock('../../supabase', () => ({
  supabase: {
    from: jest.fn(),
    storage: { from: () => ({ remove: jest.fn().mockResolvedValue({}) }) },
  },
}));

const mockUseSession = useSession as jest.MockedFunction<typeof useSession>;
const mockSupabaseFrom = supabase.from as jest.Mock;

const clientesCriados: QueryClient[] = [];

function criarQueryClientTeste(): QueryClient {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
  clientesCriados.push(qc);
  return qc;
}

function criarSessao(userId = 'user-123'): Session {
  return {
    access_token: 'token',
    refresh_token: 'refresh',
    expires_in: 3600,
    token_type: 'bearer',
    user: {
      id: userId,
      app_metadata: {},
      user_metadata: {},
      aud: 'authenticated',
      created_at: '2026-12-16T00:00:00.000Z',
    },
  };
}

describe('hooks de perfil (profiles.theme e profiles.show_translate)', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    mockUseSession.mockReturnValue({
      sessao: criarSessao(),
      carregando: false,
      sair: jest.fn(),
      enviarLinkAcesso: jest.fn(),
      entrarComSenha: jest.fn(),
      enviarLinkNovaSenha: jest.fn(),
      atualizarSenha: jest.fn(),
    });
  });

  afterEach(() => {
    for (const qc of clientesCriados) {
      qc.clear();
    }
    clientesCriados.length = 0;
  });

  test('usePerfil lê profiles e useSincronizarTemaPerfil aplica tema salvo da conta no ThemeProvider', async () => {
    mockSupabaseFrom.mockReturnValue({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      maybeSingle: jest.fn().mockResolvedValue({
        data: { theme: 'romance', show_translate: false },
        error: null,
      }),
    });

    function Consumidor() {
      useSincronizarTemaPerfil();
      const { temaId } = useTema();
      const perfil = usePerfil();
      return (
        <View>
          <Text testID="tema-ativo">{temaId}</Text>
          <Text testID="traduzir-ativo">{String(perfil.showTranslate)}</Text>
        </View>
      );
    }

    await render(
      <QueryClientProvider client={criarQueryClientTeste()}>
        <ThemeProvider>
          <Consumidor />
        </ThemeProvider>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('tema-ativo').props.children).toBe('romance');
      expect(screen.getByTestId('traduzir-ativo').props.children).toBe('false');
    });
    expect(await AsyncStorage.getItem('assisteai.tema')).toBe('romance');
  });

  test('useAtualizarPerfil atualiza tema e show_translate em profiles e muda ThemeProvider na hora', async () => {
    const mockUpsert = jest.fn().mockResolvedValue({ error: null });
    mockSupabaseFrom.mockImplementation(() => ({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      maybeSingle: jest.fn().mockResolvedValue({
        data: { theme: 'neutro', show_translate: true },
        error: null,
      }),
      upsert: mockUpsert,
    }));

    let atualizar!: ReturnType<typeof useAtualizarPerfil>['mutateAsync'];

    function Captura() {
      const { temaId } = useTema();
      atualizar = useAtualizarPerfil().mutateAsync;
      return <Text testID="tema-atual">{temaId}</Text>;
    }

    await render(
      <QueryClientProvider client={criarQueryClientTeste()}>
        <ThemeProvider>
          <Captura />
        </ThemeProvider>
      </QueryClientProvider>,
    );

    await act(async () => {
      await atualizar({ theme: 'dica_streaming', showTranslate: false });
    });

    expect(screen.getByTestId('tema-atual').props.children).toBe('dica_streaming');
    expect(mockUpsert).toHaveBeenCalledWith(
      {
        id: 'user-123',
        theme: 'dica_streaming',
        show_translate: false,
      },
      { onConflict: 'id' },
    );
  });
});

describe('gêneros favoritos no perfil', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseSession.mockReturnValue({
      sessao: criarSessao(),
      carregando: false,
    } as unknown as ReturnType<typeof useSession>);
  });

  test('lê as duas colunas, grava e atualiza o cache sem perdê-las', async () => {
    const mockUpsert = jest.fn().mockResolvedValue({ error: null });
    let linha: Record<string, unknown> = {
      favorite_genres: ['drama'],
      genres_prompted_at: null,
    };
    mockSupabaseFrom.mockImplementation(() => ({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      maybeSingle: jest.fn(async () => ({ data: linha, error: null })),
      upsert: mockUpsert,
    }));

    let atualizar!: ReturnType<typeof useAtualizarPerfil>['mutateAsync'];

    function Captura() {
      const perfil = usePerfil();
      atualizar = useAtualizarPerfil().mutateAsync;
      return (
        <Text testID="generos">
          {`${perfil.favoriteGenres.join(',')}|${perfil.genresPromptedAt ?? 'nunca'}`}
        </Text>
      );
    }

    await render(
      <QueryClientProvider client={criarQueryClientTeste()}>
        <ThemeProvider>
          <Captura />
        </ThemeProvider>
      </QueryClientProvider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId('generos').props.children).toBe('drama|nunca'),
    );

    linha = { favorite_genres: ['acao'], genres_prompted_at: '2026-12-23T10:00:00Z' };
    await act(async () => {
      await atualizar({
        favoriteGenres: ['acao'],
        genresPromptedAt: '2026-12-23T10:00:00Z',
      });
    });

    expect(mockUpsert).toHaveBeenCalledWith(
      {
        id: 'user-123',
        favorite_genres: ['acao'],
        genres_prompted_at: '2026-12-23T10:00:00Z',
      },
      { onConflict: 'id' },
    );
    await waitFor(() =>
      expect(screen.getByTestId('generos').props.children).toBe(
        'acao|2026-12-23T10:00:00Z',
      ),
    );
  });
});

describe('sessão de estreia no perfil', () => {
  const FIM = '2026-12-28T10:00:00Z';
  let perfil!: ReturnType<typeof usePerfil>;
  let atualizar!: ReturnType<typeof useAtualizarPerfil>['mutateAsync'];
  let removerAvatar!: ReturnType<typeof useRemoverAvatar>['mutateAsync'];
  const mockUpsert = jest.fn();
  const mockLer = jest.fn();

  function Captura() {
    perfil = usePerfil();
    atualizar = useAtualizarPerfil().mutateAsync;
    removerAvatar = useRemoverAvatar().mutateAsync;
    return null;
  }

  async function abrir(linha: Record<string, unknown>) {
    mockLer.mockResolvedValueOnce({ data: linha, error: null });
    // As releituras falham: o que sobra é o que a gravação deixou no cache.
    mockLer.mockResolvedValue({ data: null, error: new Error('rede') });
    await render(
      <QueryClientProvider client={criarQueryClientTeste()}>
        <ThemeProvider>
          <Captura />
        </ThemeProvider>
      </QueryClientProvider>,
    );
    await waitFor(() => expect(perfil.carregado).toBe(true));
  }

  beforeEach(() => {
    jest.clearAllMocks();
    mockLer.mockReset();
    mockUpsert.mockResolvedValue({ error: null });
    mockUseSession.mockReturnValue({
      sessao: criarSessao(),
      carregando: false,
    } as unknown as ReturnType<typeof useSession>);
    mockSupabaseFrom.mockImplementation(() => ({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      maybeSingle: mockLer,
      upsert: mockUpsert,
    }));
  });

  test('lê o fim dos passos e da apresentação', async () => {
    await abrir({ onboarding_finished_at: FIM, app_tour_seen_at: null });
    expect(perfil.onboardingFinishedAt).toBe(FIM);
    expect(perfil.appTourSeenAt).toBeNull();
  });

  test('grava os dois e já os deixa no cache', async () => {
    await abrir({});
    await act(async () => {
      await atualizar({ onboardingFinishedAt: FIM, appTourSeenAt: FIM });
    });
    expect(mockUpsert).toHaveBeenCalledWith(
      { id: 'user-123', onboarding_finished_at: FIM, app_tour_seen_at: FIM },
      { onConflict: 'id' },
    );
    await waitFor(() => expect(perfil.onboardingFinishedAt).toBe(FIM));
    expect(perfil.appTourSeenAt).toBe(FIM);
  });

  test('mudar a foto não apaga do cache o fim dos passos', async () => {
    await abrir({
      avatar_url: 'https://exemplo.com/a.png',
      onboarding_finished_at: FIM,
      app_tour_seen_at: FIM,
    });
    await act(async () => {
      await removerAvatar();
    });
    await waitFor(() => expect(perfil.avatarUrl).toBeNull());
    expect(perfil.onboardingFinishedAt).toBe(FIM);
    expect(perfil.appTourSeenAt).toBe(FIM);
  });

  test('sem nome, a pessoa se vê como Cinéfilo, não com o e-mail', async () => {
    const sessao = criarSessao();
    sessao.user.email = 'joao.silva@exemplo.com';
    mockUseSession.mockReturnValue({ sessao, carregando: false } as unknown as ReturnType<
      typeof useSession
    >);
    await abrir({ display_name: null });
    expect(perfil.nomeExibicao).toBe('Cinéfilo');
  });
});
