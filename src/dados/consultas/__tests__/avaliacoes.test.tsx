import React from 'react';
import { Text, View } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Session } from '@supabase/supabase-js';
import { act, render, screen, waitFor } from '@testing-library/react-native';

import { useSession } from '../../sessao';
import { supabase } from '../../supabase';
import {
  useDesmarcarAssistido,
  useEstadoTitulo,
  useMarcarAssistido,
  useSalvarNota,
  useToggleQueroAssistir,
} from '../avaliacoes';

jest.mock('../../sessao', () => ({
  useSession: jest.fn(),
}));

jest.mock('../../supabase', () => ({
  supabase: {
    from: jest.fn(),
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

describe('hooks de avaliações (watch_entries e watchlist)', () => {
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

  test('useEstadoTitulo retorna registros de watch_entries e flag naLista da watchlist', async () => {
    const registroFilme = {
      id: 'entry-1',
      user_id: 'user-123',
      media_type: 'movie',
      tmdb_id: 872585,
      season_number: null,
      score: 9,
      comment: 'Ótimo',
      watched_on: '2026-12-17',
      created_at: '2026-12-17T00:00:00.000Z',
      updated_at: '2026-12-17T00:00:00.000Z',
    };

    mockSupabaseFrom.mockImplementation((tabela: string) => {
      if (tabela === 'watch_entries') {
        const cadeia = {
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          order: jest.fn().mockResolvedValue({ data: [registroFilme], error: null }),
        };
        return cadeia;
      }

      return {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        maybeSingle: jest
          .fn()
          .mockResolvedValue({ data: { tmdb_id: 872585 }, error: null }),
      };
    });

    function TelaTeste() {
      const estado = useEstadoTitulo('movie', 872585);
      return (
        <View>
          <Text testID="qtd">{String(estado.registros.length)}</Text>
          <Text testID="na-lista">{String(estado.naLista)}</Text>
        </View>
      );
    }

    const qc = criarQueryClientTeste();
    await render(
      <QueryClientProvider client={qc}>
        <TelaTeste />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('qtd').props.children).toBe('1');
      expect(screen.getByTestId('na-lista').props.children).toBe('true');
    });
  });

  test('useMarcarAssistido faz upsert com score null e invalida estado-titulo e watchlist', async () => {
    const mockUpsert = jest.fn().mockResolvedValue({ error: null });
    mockSupabaseFrom.mockReturnValue({ upsert: mockUpsert });

    let executar!: ReturnType<typeof useMarcarAssistido>['mutateAsync'];

    function Captura() {
      const mut = useMarcarAssistido();
      executar = mut.mutateAsync;
      return null;
    }

    const qc = criarQueryClientTeste();
    const invalidateSpy = jest.spyOn(qc, 'invalidateQueries');

    await render(
      <QueryClientProvider client={qc}>
        <Captura />
      </QueryClientProvider>,
    );

    await act(async () => {
      await executar({ mediaType: 'movie', tmdbId: 872585 });
    });

    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: 'user-123',
        media_type: 'movie',
        tmdb_id: 872585,
        season_number: null,
        score: null,
      }),
      { onConflict: 'user_id,media_type,tmdb_id,season_number' },
    );
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['feed-assistindo'] });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['estado-titulo', 'movie', 872585],
    });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['watchlist'] });
  });

  test('useSalvarNota recusa nota nula e grava nota, comentário e data válidos', async () => {
    const mockUpsert = jest.fn().mockResolvedValue({ error: null });
    mockSupabaseFrom.mockReturnValue({ upsert: mockUpsert });

    let salvar!: ReturnType<typeof useSalvarNota>['mutateAsync'];

    function Captura() {
      const mut = useSalvarNota();
      salvar = mut.mutateAsync;
      return null;
    }

    const qc = criarQueryClientTeste();
    const invalidateSpy = jest.spyOn(qc, 'invalidateQueries');

    await render(
      <QueryClientProvider client={qc}>
        <Captura />
      </QueryClientProvider>,
    );

    await expect(
      salvar({
        mediaType: 'movie',
        tmdbId: 872585,
        temporada: null,
        nota: null,
        comentario: 'Sem estrela',
        dataIso: '2026-12-17',
      }),
    ).rejects.toThrow('Escolha uma nota de 1 a 10.');
    expect(mockUpsert).not.toHaveBeenCalled();

    await act(async () => {
      await salvar({
        mediaType: 'tv',
        tmdbId: 60574,
        temporada: 2,
        nota: 9,
        comentario: '  Excelente temporada  ',
        dataIso: '2026-12-16',
      });
    });

    expect(mockUpsert).toHaveBeenCalledWith(
      {
        user_id: 'user-123',
        media_type: 'tv',
        tmdb_id: 60574,
        season_number: 2,
        score: 9,
        score_story: null,
        score_acting: null,
        score_audiovisual: null,
        comment: 'Excelente temporada',
        watched_on: '2026-12-16',
      },
      { onConflict: 'user_id,media_type,tmdb_id,season_number' },
    );
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['watchlist'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['watch_entries'] });
  });

  test('useDesmarcarAssistido apaga o registro e useToggleQueroAssistir alterna watchlist', async () => {
    const mockIs = jest.fn().mockResolvedValue({ error: null });
    const mockDeleteEq = jest.fn().mockReturnValue({
      eq: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          is: mockIs,
        }),
      }),
    });
    const mockWatchlistUpsert = jest.fn().mockResolvedValue({ error: null });
    const mockWatchlistDeleteEq = jest.fn().mockReturnValue({
      eq: jest.fn().mockReturnValue({
        eq: jest.fn().mockResolvedValue({ error: null }),
      }),
    });

    mockSupabaseFrom.mockImplementation((tabela: string) => {
      if (tabela === 'watch_entries') {
        return {
          delete: jest.fn().mockReturnValue({ eq: mockDeleteEq }),
        };
      }
      return {
        upsert: mockWatchlistUpsert,
        delete: jest.fn().mockReturnValue({ eq: mockWatchlistDeleteEq }),
      };
    });

    let desmarcar!: ReturnType<typeof useDesmarcarAssistido>['mutateAsync'];
    let toggle!: ReturnType<typeof useToggleQueroAssistir>['mutateAsync'];

    function Captura() {
      desmarcar = useDesmarcarAssistido().mutateAsync;
      toggle = useToggleQueroAssistir().mutateAsync;
      return null;
    }

    const qc = criarQueryClientTeste();
    await render(
      <QueryClientProvider client={qc}>
        <Captura />
      </QueryClientProvider>,
    );

    await act(async () => {
      await desmarcar({ mediaType: 'movie', tmdbId: 872585, seasonNumber: null });
      await toggle({ mediaType: 'movie', tmdbId: 872585, naListaAtual: false });
      await toggle({ mediaType: 'movie', tmdbId: 872585, naListaAtual: true });
    });

    expect(mockIs).toHaveBeenCalledWith('season_number', null);
    expect(mockWatchlistUpsert).toHaveBeenCalledTimes(1);
    expect(mockWatchlistDeleteEq).toHaveBeenCalledTimes(1);
  });
});
