import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { Ponto, TemporadaEpisodios } from '../../dominio/assistindo';
import { chaveTitulo } from '../../dominio/listas';
import { useSession } from '../sessao';
import { supabase } from '../supabase';

export interface ItemAssistindo {
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  title: string;
  year: number | null;
  posterPath: string | null;
  /** `null` em filme. */
  ponto: Ponto | null;
  temporadas: TemporadaEpisodios[];
  updatedAt: string;
}

interface TituloAlvo {
  mediaType: 'movie' | 'tv';
  tmdbId: number;
}

const VAZIO: ItemAssistindo[] = [];

/** `titles.details` é JSON livre: só aproveita temporadas bem formadas. */
export function lerTemporadas(detalhes: unknown): TemporadaEpisodios[] {
  const seasons = (detalhes as { seasons?: unknown } | null | undefined)?.seasons;
  if (!Array.isArray(seasons)) {
    return [];
  }
  return seasons.flatMap((s) =>
    typeof s?.seasonNumber === 'number' && s.seasonNumber >= 1
      ? [{ seasonNumber: s.seasonNumber, episodeCount: Number(s.episodeCount) || 0 }]
      : [],
  );
}

/** Lista "Em exibição", da mudança mais recente para a mais antiga. */
export function useAssistindoAgora() {
  const { sessao } = useSession();
  const userId = sessao?.user?.id ?? null;

  const consulta = useQuery<ItemAssistindo[]>({
    queryKey: ['watching_now', userId],
    queryFn: async () => {
      const { data: linhas, error } = await supabase
        .from('watching_now')
        .select('media_type, tmdb_id, season_number, episode_number, updated_at')
        .eq('user_id', userId as string)
        .order('updated_at', { ascending: false });
      if (error) {
        throw error;
      }
      if (!linhas?.length) {
        return [];
      }

      const { data: titulos, error: erroTitulos } = await supabase
        .from('titles')
        .select('media_type, tmdb_id, title, year, poster_path, details')
        .in(
          'tmdb_id',
          linhas.map((l) => l.tmdb_id),
        );
      if (erroTitulos) {
        throw erroTitulos;
      }
      const porChave = new Map(
        (titulos ?? []).map((t) => [chaveTitulo(t.media_type, t.tmdb_id), t]),
      );

      return linhas.map((l) => {
        const titulo = porChave.get(chaveTitulo(l.media_type, l.tmdb_id));
        return {
          mediaType: l.media_type,
          tmdbId: l.tmdb_id,
          title: titulo?.title ?? `Título #${l.tmdb_id}`,
          year: titulo?.year ?? null,
          posterPath: titulo?.poster_path ?? null,
          ponto:
            l.season_number && l.episode_number
              ? { temporada: l.season_number, episodio: l.episode_number }
              : null,
          temporadas: lerTemporadas(titulo?.details),
          updatedAt: l.updated_at,
        };
      });
    },
    enabled: Boolean(userId),
  });

  const itens = consulta.data ?? VAZIO;

  return {
    itens,
    total: itens.length,
    isLoading: userId ? consulta.isLoading : false,
    isError: consulta.isError,
    refetch: consulta.refetch,
  };
}

/** A chave estrangeira exige o título em `titles`; a função `tmdb` grava o que faltar. */
export async function garantirTitulo({ mediaType, tmdbId }: TituloAlvo) {
  const { data } = await supabase
    .from('titles')
    .select('tmdb_id, details')
    .eq('media_type', mediaType)
    .eq('tmdb_id', tmdbId)
    .maybeSingle();
  if (data && (mediaType !== 'tv' || lerTemporadas(data.details).length > 0)) {
    return;
  }
  const { error } = await supabase.functions.invoke('tmdb', {
    body: { action: 'title', mediaType, tmdbId },
  });
  if (error) {
    throw error;
  }
}

/** Temporadas de uma série para a folha de episódio; vazio deixa digitar. */
export async function buscarTemporadas(tmdbId: number): Promise<TemporadaEpisodios[]> {
  try {
    await garantirTitulo({ mediaType: 'tv', tmdbId });
    const { data } = await supabase
      .from('titles')
      .select('details')
      .eq('media_type', 'tv')
      .eq('tmdb_id', tmdbId)
      .maybeSingle();
    return lerTemporadas(data?.details);
  } catch {
    return [];
  }
}

function useInvalidarAssistindo() {
  const queryClient = useQueryClient();
  // O gatilho tira o título de Quero assistir no servidor.
  return () =>
    Promise.all(
      [
        'watching_now',
        'feed-assistindo',
        'watchlist',
        'estado-titulo',
        'estado-titulos-usuario',
      ].map((chave) => queryClient.invalidateQueries({ queryKey: [chave] })),
    );
}

/** Marca ou avança: uma linha por título, vale a última gravação. */
export function useMarcarAssistindo() {
  const { sessao } = useSession();
  const invalidar = useInvalidarAssistindo();

  return useMutation({
    mutationFn: async (params: TituloAlvo & { ponto: Ponto | null }) => {
      const userId = sessao?.user?.id;
      if (!userId) {
        throw new Error('Faça login para marcar o que está assistindo.');
      }
      await garantirTitulo(params);
      const { error } = await supabase.from('watching_now').upsert(
        {
          user_id: userId,
          media_type: params.mediaType,
          tmdb_id: params.tmdbId,
          season_number: params.ponto?.temporada ?? null,
          episode_number: params.ponto?.episodio ?? null,
        },
        { onConflict: 'user_id,media_type,tmdb_id' },
      );
      if (error) {
        throw error;
      }
    },
    onSuccess: invalidar,
  });
}

export function usePararAssistindo() {
  const { sessao } = useSession();
  const invalidar = useInvalidarAssistindo();

  return useMutation({
    mutationFn: async ({ mediaType, tmdbId }: TituloAlvo) => {
      const userId = sessao?.user?.id;
      if (!userId) {
        throw new Error('Faça login para alterar Em exibição.');
      }
      const { error } = await supabase
        .from('watching_now')
        .delete()
        .eq('user_id', userId)
        .eq('media_type', mediaType)
        .eq('tmdb_id', tmdbId);
      if (error) {
        throw error;
      }
    },
    onSuccess: invalidar,
  });
}

export interface ItemFeed {
  userId: string;
  nome: string;
  avatarUrl: string | null;
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  ponto: Ponto | null;
  updatedAt: string;
  title: string;
  posterPath: string | null;
  /** Um grupo que a pessoa divide comigo. */
  grupo: string | null;
}

const FEED_VAZIO: ItemFeed[] = [];

/** O que os membros estão assistindo, só pela função do banco. */
export function useAssistindoAgoraFeed(limite = 20) {
  const { sessao } = useSession();
  const userId = sessao?.user?.id ?? null;

  const consulta = useQuery<ItemFeed[]>({
    queryKey: ['feed-assistindo', limite],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('assistindo_agora_feed', { limite });
      if (error) {
        throw error;
      }
      return (data ?? []).map((l) => ({
        userId: l.user_id,
        nome: l.display_name,
        avatarUrl: l.avatar_url,
        mediaType: l.media_type,
        tmdbId: l.tmdb_id,
        ponto:
          l.season_number && l.episode_number
            ? { temporada: l.season_number, episodio: l.episode_number }
            : null,
        updatedAt: l.updated_at,
        title: l.title,
        posterPath: l.poster_path,
        grupo: l.grupo ?? null,
      }));
    },
    enabled: Boolean(userId),
    staleTime: 60_000,
  });

  return {
    itens: consulta.data ?? FEED_VAZIO,
    /** Hora da última leitura: base do "há X". */
    atualizadoEm: consulta.dataUpdatedAt,
    isLoading: userId ? consulta.isLoading : false,
    isError: consulta.isError,
    refetch: consulta.refetch,
  };
}
