import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';

import { dataHojeIso, validarEntradaNota } from '../../dominio/avaliacoes';
import type { Tables } from '../../tipos/database';
import { useSession } from '../sessao';
import { supabase } from '../supabase';

/** Linha da tabela `watch_entries`. */
export type WatchEntryRow = Tables<'watch_entries'>;

/** Estado de assistência, notas por temporada e lista Quero assistir de um título. */
export interface EstadoTituloUsuario {
  registros: WatchEntryRow[];
  naLista: boolean;
}

const ESTADO_VAZIO: EstadoTituloUsuario = {
  registros: [],
  naLista: false,
};

function invalidarConsultasTitulo(
  queryClient: QueryClient,
  mediaType: 'movie' | 'tv',
  tmdbId: number,
) {
  const tipoSelo = mediaType === 'movie' ? 'filme' : 'temporada';
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ['estado-titulo', mediaType, tmdbId] }),
    queryClient.invalidateQueries({
      queryKey: ['avaliacoes-comunidade', mediaType, tmdbId],
    }),
    queryClient.invalidateQueries({ queryKey: ['watch_entries'] }),
    queryClient.invalidateQueries({ queryKey: ['watchlist'] }),
    queryClient.invalidateQueries({ queryKey: ['watching_now'] }),
    queryClient.invalidateQueries({ queryKey: ['feed-assistindo'] }),
    queryClient.invalidateQueries({ queryKey: ['estado-titulos-usuario'] }),
    queryClient.invalidateQueries({ queryKey: ['selos-titulo', tipoSelo, tmdbId] }),
    queryClient.invalidateQueries({ queryKey: ['meus-selos'] }),
    queryClient.invalidateQueries({ queryKey: ['ranking-selos'] }),
  ]);
}

/** Lê os registros do usuário em `watch_entries` e a presença em `watchlist` para o título. */
export function useEstadoTitulo(
  mediaType: 'movie' | 'tv' | null | undefined,
  tmdbId: number | null | undefined,
) {
  const { sessao } = useSession();
  const userId = sessao?.user?.id ?? null;
  const habilitado = Boolean(
    userId &&
    mediaType &&
    typeof tmdbId === 'number' &&
    Number.isSafeInteger(tmdbId) &&
    tmdbId > 0,
  );

  const consulta = useQuery<EstadoTituloUsuario>({
    queryKey: ['estado-titulo', mediaType ?? null, tmdbId ?? null],
    queryFn: async () => {
      if (!userId || !mediaType || !tmdbId) {
        return ESTADO_VAZIO;
      }

      const [resEntradas, resLista] = await Promise.all([
        supabase
          .from('watch_entries')
          .select('*')
          .eq('user_id', userId)
          .eq('media_type', mediaType)
          .eq('tmdb_id', tmdbId)
          .order('season_number', { ascending: true, nullsFirst: true }),
        supabase
          .from('watchlist')
          .select('tmdb_id')
          .eq('user_id', userId)
          .eq('media_type', mediaType)
          .eq('tmdb_id', tmdbId)
          .maybeSingle(),
      ]);

      if (resEntradas.error) {
        throw resEntradas.error;
      }
      if (resLista.error) {
        throw resLista.error;
      }

      return {
        registros: resEntradas.data ?? [],
        naLista: Boolean(resLista.data),
      };
    },
    enabled: habilitado,
  });

  const dados = consulta.data ?? ESTADO_VAZIO;

  return {
    registros: dados.registros,
    naLista: dados.naLista,
    isLoading: habilitado ? consulta.isLoading : false,
    isError: consulta.isError,
    refetch: consulta.refetch,
  };
}

/** Grava imediatamente `watch_entries` com `score: null` ao tocar em "Assistido" (aciona remoção da watchlist no banco). */
export function useMarcarAssistido() {
  const { sessao } = useSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { mediaType: 'movie' | 'tv'; tmdbId: number }) => {
      const userId = sessao?.user?.id;
      if (!userId) {
        throw new Error('Faça login para registrar títulos assistidos.');
      }

      const { error } = await supabase.from('watch_entries').upsert(
        {
          user_id: userId,
          media_type: params.mediaType,
          tmdb_id: params.tmdbId,
          season_number: null,
          score: null,
          watched_on: dataHojeIso(),
        },
        { onConflict: 'user_id,media_type,tmdb_id,season_number' },
      );

      if (error) {
        throw error;
      }
    },
    onSuccess: async (_data, params) => {
      await invalidarConsultasTitulo(queryClient, params.mediaType, params.tmdbId);
    },
  });
}

/** Valida e grava avaliação (nota 1..10, comentário opcional e data) em `watch_entries`. */
export function useSalvarNota() {
  const { sessao } = useSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      mediaType: 'movie' | 'tv';
      tmdbId: number;
      temporada: number | null;
      nota: number | null;
      comentario: string;
      dataIso: string;
      scoreStory?: number | null;
      scoreActing?: number | null;
      scoreAudiovisual?: number | null;
    }) => {
      const validacao = validarEntradaNota({
        nota: params.nota,
        comentario: params.comentario,
        dataIso: params.dataIso,
        mediaType: params.mediaType,
        temporada: params.temporada,
        scoreStory: params.scoreStory,
        scoreActing: params.scoreActing,
        scoreAudiovisual: params.scoreAudiovisual,
      });

      if (!validacao.ok) {
        throw new Error(validacao.erro);
      }

      const userId = sessao?.user?.id;
      if (!userId) {
        throw new Error('Faça login para salvar sua nota.');
      }

      const comentarioLimpo = params.comentario.trim();

      const { error } = await supabase.from('watch_entries').upsert(
        {
          user_id: userId,
          media_type: params.mediaType,
          tmdb_id: params.tmdbId,
          season_number: params.temporada,
          score: params.nota,
          score_story: params.scoreStory ?? null,
          score_acting: params.scoreActing ?? null,
          score_audiovisual: params.scoreAudiovisual ?? null,
          comment: comentarioLimpo ? comentarioLimpo : null,
          watched_on: params.dataIso.trim(),
        },
        { onConflict: 'user_id,media_type,tmdb_id,season_number' },
      );

      if (error) {
        throw error;
      }
    },
    onSuccess: async (_data, params) => {
      await invalidarConsultasTitulo(queryClient, params.mediaType, params.tmdbId);
    },
  });
}

/** Remove o registro do título ou da temporada específica em `watch_entries`. */
export function useDesmarcarAssistido() {
  const { sessao } = useSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      mediaType: 'movie' | 'tv';
      tmdbId: number;
      seasonNumber?: number | null;
      todasTemporadas?: boolean;
    }) => {
      const userId = sessao?.user?.id;
      if (!userId) {
        throw new Error('Faça login para editar seus assistidos.');
      }

      const query = supabase
        .from('watch_entries')
        .delete()
        .eq('user_id', userId)
        .eq('media_type', params.mediaType)
        .eq('tmdb_id', params.tmdbId);

      const temporada = params.seasonNumber ?? null;
      const { error } = params.todasTemporadas
        ? await query
        : temporada === null
          ? await query.is('season_number', null)
          : await query.eq('season_number', temporada);

      if (error) {
        throw error;
      }
    },
    onSuccess: async (_data, params) => {
      await invalidarConsultasTitulo(queryClient, params.mediaType, params.tmdbId);
    },
  });
}

/** Inclui ou remove o título na lista `watchlist` ("Quero assistir"). */
export function useToggleQueroAssistir() {
  const { sessao } = useSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      mediaType: 'movie' | 'tv';
      tmdbId: number;
      naListaAtual: boolean;
    }) => {
      const userId = sessao?.user?.id;
      if (!userId) {
        throw new Error('Faça login para gerenciar sua lista.');
      }

      if (params.naListaAtual) {
        const { error } = await supabase
          .from('watchlist')
          .delete()
          .eq('user_id', userId)
          .eq('media_type', params.mediaType)
          .eq('tmdb_id', params.tmdbId);

        if (error) {
          throw error;
        }
        return false;
      }

      const { error } = await supabase.from('watchlist').upsert(
        {
          user_id: userId,
          media_type: params.mediaType,
          tmdb_id: params.tmdbId,
        },
        { onConflict: 'user_id,media_type,tmdb_id' },
      );

      if (error) {
        throw error;
      }
      return true;
    },
    onSuccess: async (_data, params) => {
      await invalidarConsultasTitulo(queryClient, params.mediaType, params.tmdbId);
    },
  });
}
