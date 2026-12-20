import React from 'react';
import { Text, View } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Session } from '@supabase/supabase-js';
import { render, screen, waitFor } from '@testing-library/react-native';

import { resolverEstadoTitulo } from '../../../dominio/listas';
import { useSession } from '../../sessao';
import { supabase } from '../../supabase';
import { useAssistidos, useEstadoTitulosUsuario, useQueroAssistir } from '../listas';

jest.mock('../../sessao', () => ({
  useSession: jest.fn(),
}));

jest.mock('../../supabase', () => ({
  supabase: {
    from: jest.fn(),
    functions: {
      invoke: jest.fn(),
    },
  },
}));

const mockUseSession = useSession as jest.MockedFunction<typeof useSession>;
const mockSupabaseFrom = supabase.from as jest.Mock;
const mockSupabaseInvoke = supabase.functions.invoke as jest.Mock;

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

describe('hooks de listas (useAssistidos, useQueroAssistir, useEstadoTitulosUsuario)', () => {
  beforeEach(() => {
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

  test('useAssistidos consolida entradas, combina metadados de titles e calcula média', async () => {
    mockSupabaseFrom.mockImplementation((tabela: string) => {
      if (tabela === 'watch_entries') {
        return {
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          order: jest.fn().mockResolvedValue({
            data: [
              {
                id: 'e1',
                user_id: 'user-123',
                media_type: 'movie',
                tmdb_id: 872585,
                season_number: null,
                score: 9,
                comment: null,
                watched_on: '2026-12-17',
                created_at: '',
                updated_at: '2026-12-17T10:00:00.000Z',
              },
              {
                id: 'e2',
                user_id: 'user-123',
                media_type: 'tv',
                tmdb_id: 136315,
                season_number: 2,
                score: 8,
                comment: null,
                watched_on: '2026-12-15',
                created_at: '',
                updated_at: '2026-12-15T10:00:00.000Z',
              },
            ],
            error: null,
          }),
        };
      }

      return {
        select: jest.fn().mockReturnThis(),
        in: jest.fn().mockResolvedValue({
          data: [
            {
              media_type: 'movie',
              tmdb_id: 872585,
              title: 'Oppenheimer',
              year: 2023,
              poster_path: '/opp.jpg',
              season_count: null,
            },
            {
              media_type: 'tv',
              tmdb_id: 136315,
              title: 'O Urso',
              year: 2022,
              poster_path: '/urso.jpg',
              season_count: 3,
            },
          ],
          error: null,
        }),
      };
    });

    function TelaTeste() {
      const { itens, total, mediaNotas } = useAssistidos();
      return (
        <View>
          <Text testID="total">{String(total)}</Text>
          <Text testID="media">{String(mediaNotas)}</Text>
          <Text testID="primeiro">{itens[0]?.title ?? ''}</Text>
          <Text testID="segundo-nota">{itens[1]?.rotuloNota ?? ''}</Text>
        </View>
      );
    }

    await render(
      <QueryClientProvider client={criarQueryClientTeste()}>
        <TelaTeste />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('total').props.children).toBe('2');
      expect(screen.getByTestId('media').props.children).toBe('8.5');
      expect(screen.getByTestId('primeiro').props.children).toBe('Oppenheimer');
      expect(screen.getByTestId('segundo-nota').props.children).toBe('T2 · nota 8');
    });
  });

  test('useQueroAssistir retorna lista ordenada por added_at desc com metadados', async () => {
    mockSupabaseFrom.mockImplementation((tabela: string) => {
      if (tabela === 'watchlist') {
        return {
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          order: jest.fn().mockResolvedValue({
            data: [
              {
                user_id: 'user-123',
                media_type: 'tv',
                tmdb_id: 95396,
                added_at: '2026-12-17T12:00:00.000Z',
              },
              {
                user_id: 'user-123',
                media_type: 'movie',
                tmdb_id: 1219685,
                added_at: '2026-12-16T12:00:00.000Z',
              },
            ],
            error: null,
          }),
        };
      }

      return {
        select: jest.fn().mockReturnThis(),
        in: jest.fn().mockResolvedValue({
          data: [
            {
              media_type: 'tv',
              tmdb_id: 95396,
              title: 'Ruptura',
              year: 2022,
              poster_path: '/ruptura.jpg',
              season_count: 2,
            },
            {
              media_type: 'movie',
              tmdb_id: 1219685,
              title: 'Pequenas Coisas Como Estas',
              year: 2024,
              poster_path: '/small.jpg',
              season_count: null,
            },
          ],
          error: null,
        }),
      };
    });

    function TelaTeste() {
      const { itens, total } = useQueroAssistir();
      return (
        <View>
          <Text testID="total-lista">{String(total)}</Text>
          <Text testID="primeiro-lista">{itens[0]?.title ?? ''}</Text>
          <Text testID="temporadas">{String(itens[0]?.seasonCount ?? '')}</Text>
        </View>
      );
    }

    await render(
      <QueryClientProvider client={criarQueryClientTeste()}>
        <TelaTeste />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('total-lista').props.children).toBe('2');
      expect(screen.getByTestId('primeiro-lista').props.children).toBe('Ruptura');
      expect(screen.getByTestId('temporadas').props.children).toBe('2');
    });
  });

  test('useEstadoTitulosUsuario produz mapa rápido para Busca e Filmografia', async () => {
    mockSupabaseFrom.mockImplementation((tabela: string) => {
      if (tabela === 'watch_entries') {
        return {
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockResolvedValue({
            data: [
              {
                media_type: 'movie',
                tmdb_id: 872585,
                season_number: null,
                score: 9,
                watched_on: '2026-12-17',
                updated_at: '',
              },
            ],
            error: null,
          }),
        };
      }

      return {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockResolvedValue({
          data: [
            {
              media_type: 'tv',
              tmdb_id: 95396,
            },
          ],
          error: null,
        }),
      };
    });

    function TelaTeste() {
      const { mapaEstados } = useEstadoTitulosUsuario();
      return (
        <View>
          <Text testID="estado-opp">
            {resolverEstadoTitulo('movie', 872585, mapaEstados) ?? 'nenhum'}
          </Text>
          <Text testID="estado-rup">
            {resolverEstadoTitulo('tv', 95396, mapaEstados) ?? 'nenhum'}
          </Text>
        </View>
      );
    }

    await render(
      <QueryClientProvider client={criarQueryClientTeste()}>
        <TelaTeste />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('estado-opp').props.children).toBe(
        'Assistido · sua nota 9',
      );
      expect(screen.getByTestId('estado-rup').props.children).toBe(
        'Em Próximas atrações',
      );
    });
  });

  test('useQueroAssistir hidrata via tmdb itens sem metadados na tabela titles', async () => {
    mockSupabaseFrom.mockImplementation((tabela: string) => {
      if (tabela === 'watchlist') {
        return {
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          order: jest.fn().mockResolvedValue({
            data: [
              {
                user_id: 'user-123',
                media_type: 'movie',
                tmdb_id: 999001,
                added_at: '2026-12-17T10:00:00.000Z',
              },
            ],
            error: null,
          }),
        };
      }

      return {
        select: jest.fn().mockReturnThis(),
        in: jest.fn().mockResolvedValue({
          data: [],
          error: null,
        }),
      };
    });

    mockSupabaseInvoke.mockResolvedValue({
      data: {
        title: 'Filme Hidratado',
        year: 2026,
        posterPath: '/hidratado.jpg',
        seasonCount: null,
      },
      error: null,
    });

    function TelaTeste() {
      const { itens } = useQueroAssistir();
      return <Text testID="titulo-hidratado">{itens[0]?.title ?? 'vazio'}</Text>;
    }

    await render(
      <QueryClientProvider client={criarQueryClientTeste()}>
        <TelaTeste />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('titulo-hidratado').props.children).toBe(
        'Filme Hidratado',
      );
    });
    expect(mockSupabaseInvoke).toHaveBeenCalledWith('tmdb', {
      body: { action: 'title', mediaType: 'movie', tmdbId: 999001 },
    });
  });
});
