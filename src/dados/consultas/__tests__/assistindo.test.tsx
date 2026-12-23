import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';

import { useSession } from '../../sessao';
import { supabase } from '../../supabase';
import {
  useAssistindoAgora,
  useMarcarAssistindo,
  usePararAssistindo,
} from '../assistindo';

jest.mock('../../sessao', () => ({ useSession: jest.fn() }));
jest.mock('../../supabase', () => ({
  supabase: { from: jest.fn(), functions: { invoke: jest.fn() } },
}));

const from = supabase.from as jest.Mock;
const invoke = supabase.functions.invoke as jest.Mock;

/** Consulta encadeável do Supabase que resolve em `resposta`. */
function consulta(resposta: unknown) {
  const q: any = {};
  for (const m of ['select', 'eq', 'in', 'order', 'delete', 'upsert', 'maybeSingle']) {
    q[m] = jest.fn(() => q);
  }
  q.then = (ok: (v: unknown) => unknown, falha?: (e: unknown) => unknown) =>
    Promise.resolve(resposta).then(ok, falha);
  return q;
}

describe('hooks de Assistindo agora', () => {
  let cliente: QueryClient;

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={cliente}>{children}</QueryClientProvider>
  );

  beforeEach(() => {
    jest.clearAllMocks();
    cliente = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: 0 },
        mutations: { retry: false, gcTime: 0 },
      },
    });
    (useSession as jest.Mock).mockReturnValue({ sessao: { user: { id: 'u1' } } });
    invoke.mockResolvedValue({ data: {}, error: null });
  });

  test('lista junta os títulos em cache, com temporadas', async () => {
    const tabelas: Record<string, unknown> = {
      watching_now: consulta({
        data: [
          {
            media_type: 'tv',
            tmdb_id: 1,
            season_number: 2,
            episode_number: 5,
            updated_at: '2026-12-20T00:00:00Z',
          },
        ],
        error: null,
      }),
      titles: consulta({
        data: [
          {
            media_type: 'tv',
            tmdb_id: 1,
            title: 'Série',
            year: 2024,
            poster_path: '/p.jpg',
            details: { seasons: [{ seasonNumber: 2, episodeCount: 8 }] },
          },
        ],
        error: null,
      }),
    };
    from.mockImplementation((t: string) => tabelas[t]);

    const { result } = await renderHook(() => useAssistindoAgora(), { wrapper });

    await waitFor(() => expect(result.current.total).toBe(1));
    expect(result.current.itens[0]).toEqual({
      mediaType: 'tv',
      tmdbId: 1,
      title: 'Série',
      year: 2024,
      posterPath: '/p.jpg',
      ponto: { temporada: 2, episodio: 5 },
      temporadas: [{ seasonNumber: 2, episodeCount: 8 }],
      updatedAt: '2026-12-20T00:00:00Z',
    });
  });

  test('marcar garante o título no cache e faz upsert', async () => {
    const titulos = consulta({ data: null, error: null });
    const lista = consulta({ error: null });
    from.mockImplementation((t: string) => (t === 'titles' ? titulos : lista));
    const invalidar = jest.spyOn(cliente, 'invalidateQueries');

    const { result } = await renderHook(() => useMarcarAssistindo(), { wrapper });
    await result.current.mutateAsync({ mediaType: 'movie', tmdbId: 7, ponto: null });

    expect(invoke).toHaveBeenCalledWith('tmdb', {
      body: { action: 'title', mediaType: 'movie', tmdbId: 7 },
    });
    expect(lista.upsert).toHaveBeenCalledWith(
      {
        user_id: 'u1',
        media_type: 'movie',
        tmdb_id: 7,
        season_number: null,
        episode_number: null,
      },
      { onConflict: 'user_id,media_type,tmdb_id' },
    );
    for (const chave of [
      'watching_now',
      'watchlist',
      'estado-titulo',
      'estado-titulos-usuario',
    ]) {
      expect(invalidar).toHaveBeenCalledWith({ queryKey: [chave] });
    }
  });

  test('parar apaga só de watching_now', async () => {
    const lista = consulta({ error: null });
    from.mockReturnValue(lista);

    const { result } = await renderHook(() => usePararAssistindo(), { wrapper });
    await result.current.mutateAsync({ mediaType: 'tv', tmdbId: 1 });

    expect(from.mock.calls).toEqual([['watching_now']]);
    expect(lista.delete).toHaveBeenCalled();
    expect(lista.eq).toHaveBeenCalledWith('tmdb_id', 1);
  });
});
