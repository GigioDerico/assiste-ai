import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { derivarNomeUsuario } from '../avatar';
import { useSession } from '../sessao';
import { supabase } from '../supabase';
import {
  ordenarRecomendadores,
  type ItemRankingSelo,
  type PeriodoRanking,
  type RecomendadorSelo,
  type ResumoSelosAlvo,
  type TipoSelo,
} from '../../dominio/selos';

export interface RegistroSeloTitulo {
  temporada: number | null;
  userId: string;
  criadoEm: string;
  displayName: string;
  avatarUrl: string | null;
}

function mapTipoSelo(mediaType: 'movie' | 'tv'): TipoSelo {
  return mediaType === 'movie' ? 'filme' : 'temporada';
}

function parseQuemJson(raw: unknown): RecomendadorSelo[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const resultado: RecomendadorSelo[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') {
      continue;
    }
    const obj = entry as Record<string, unknown>;
    const userId = typeof obj.user_id === 'string' ? obj.user_id : '';
    if (!userId) {
      continue;
    }
    const displayName =
      typeof obj.display_name === 'string' && obj.display_name.trim()
        ? obj.display_name.trim()
        : 'Sócio';
    const avatarUrl =
      typeof obj.avatar_url === 'string' && obj.avatar_url.trim()
        ? obj.avatar_url.trim()
        : null;
    resultado.push({ userId, displayName, avatarUrl });
  }
  return resultado;
}

function resumirRegistrosPorAlvo(
  registros: readonly RegistroSeloTitulo[],
  temporadaAlvo: number | null,
  meuUserId: string | null | undefined,
): ResumoSelosAlvo {
  const filtrados = registros.filter(
    (item) => (item.temporada ?? null) === temporadaAlvo,
  );
  const recomendadoresBrutos: RecomendadorSelo[] = filtrados.map((item) => ({
    userId: item.userId,
    displayName: item.displayName,
    avatarUrl: item.avatarUrl,
  }));
  const recomendadores = ordenarRecomendadores(recomendadoresBrutos, meuUserId);
  const meuSelo = Boolean(
    meuUserId && filtrados.some((item) => item.userId === meuUserId),
  );

  return {
    temporada: temporadaAlvo,
    total: filtrados.length,
    meuSelo,
    recomendadores,
  };
}

/** Busca os selos de um filme ou de todas as temporadas de uma série. */
export function useSelosTitulo(
  mediaType: 'movie' | 'tv' | null | undefined,
  tmdbId: number | null | undefined,
) {
  const { sessao } = useSession();
  const meuUserId = sessao?.user?.id ?? null;
  const tipo = mediaType ? mapTipoSelo(mediaType) : null;
  const habilitado = Boolean(
    meuUserId && tipo && typeof tmdbId === 'number' && Number.isSafeInteger(tmdbId) && tmdbId > 0,
  );

  const consulta = useQuery<RegistroSeloTitulo[]>({
    queryKey: ['selos-titulo', tipo ?? null, tmdbId ?? null],
    queryFn: async () => {
      if (!tipo || !tmdbId) {
        return [];
      }

      const { data, error } = await supabase.rpc('selos_do_titulo', {
        p_tipo: tipo,
        p_tmdb_id: tmdbId,
      });

      if (error) {
        throw error;
      }

      return (data ?? []).map((row) => ({
        temporada: row.temporada ?? null,
        userId: row.user_id,
        criadoEm: row.criado_em,
        displayName: row.display_name,
        avatarUrl: row.avatar_url ?? null,
      }));
    },
    enabled: habilitado,
  });

  const registros = consulta.data ?? [];

  function paraAlvo(temporadaAlvo: number | null): ResumoSelosAlvo {
    return resumirRegistrosPorAlvo(registros, temporadaAlvo, meuUserId);
  }

  return {
    registros,
    paraFilme: () => paraAlvo(null),
    paraTemporada: (temporada: number) => paraAlvo(temporada),
    isLoading: habilitado ? consulta.isLoading : false,
    isError: consulta.isError,
    refetch: consulta.refetch,
  };
}

export interface ParametrosToggleSelo {
  tipo: TipoSelo;
  tmdbId: number;
  temporada: number | null;
  seloAtual: boolean;
  displayName?: string | null;
  avatarUrl?: string | null;
}

/** Dá ou retira o Selo Assiste Aí do usuário com atualização otimista e rollback se o banco recusar. */
export function useToggleSelo() {
  const { sessao } = useSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: ParametrosToggleSelo) => {
      const userId = sessao?.user?.id;
      if (!userId) {
        throw new Error('Faça login para recomendar títulos.');
      }

      if (params.seloAtual) {
        const query = supabase
          .from('selos')
          .delete()
          .eq('user_id', userId)
          .eq('tipo', params.tipo)
          .eq('tmdb_id', params.tmdbId);

        const { error } =
          params.temporada === null
            ? await query.is('temporada', null)
            : await query.eq('temporada', params.temporada);

        if (error) {
          throw error;
        }
        return false;
      }

      const { error } = await supabase.from('selos').insert({
        user_id: userId,
        tipo: params.tipo,
        tmdb_id: params.tmdbId,
        temporada: params.temporada,
      });

      if (error) {
        throw error;
      }
      return true;
    },
    onMutate: async (params) => {
      const userId = sessao?.user?.id;
      if (!userId) {
        return { anteriores: undefined as RegistroSeloTitulo[] | undefined };
      }

      const queryKey = ['selos-titulo', params.tipo, params.tmdbId] as const;
      await queryClient.cancelQueries({ queryKey });
      const anteriores = queryClient.getQueryData<RegistroSeloTitulo[]>(queryKey);

      const base = anteriores ?? [];
      const semProprio = base.filter(
        (item) =>
          !(
            item.userId === userId &&
            (item.temporada ?? null) === (params.temporada ?? null)
          ),
      );

      if (params.seloAtual) {
        queryClient.setQueryData<RegistroSeloTitulo[]>(queryKey, semProprio);
      } else {
        const nome = derivarNomeUsuario(
          params.displayName,
          sessao?.user?.email ?? null,
        );
        const novo: RegistroSeloTitulo = {
          temporada: params.temporada,
          userId,
          criadoEm: new Date().toISOString(),
          displayName: nome,
          avatarUrl: params.avatarUrl ?? null,
        };
        queryClient.setQueryData<RegistroSeloTitulo[]>(queryKey, [
          novo,
          ...semProprio,
        ]);
      }

      return { anteriores };
    },
    onError: (_erro, params, contexto) => {
      const queryKey = ['selos-titulo', params.tipo, params.tmdbId] as const;
      if (contexto?.anteriores !== undefined) {
        queryClient.setQueryData(queryKey, contexto.anteriores);
      } else {
        void queryClient.invalidateQueries({ queryKey });
      }
    },
    onSettled: async (_data, _erro, params) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['selos-titulo', params.tipo, params.tmdbId],
        }),
        queryClient.invalidateQueries({ queryKey: ['meus-selos'] }),
        queryClient.invalidateQueries({ queryKey: ['ranking-selos'] }),
      ]);
    },
  });
}

/** Busca o ranking da tela Em cartaz (e da faixa Em cartaz esta semana) para o período escolhido. */
export function useRankingSelos(
  periodo: PeriodoRanking,
  limite: number = 50,
  habilitado: boolean = true,
) {
  const { sessao } = useSession();
  const userId = sessao?.user?.id ?? null;

  return useQuery<ItemRankingSelo[]>({
    queryKey: ['ranking-selos', periodo, limite],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('ranking_selos', {
        periodo,
        limite,
      });

      if (error) {
        throw error;
      }

      return (data ?? []).map((row) => ({
        tipo: row.tipo === 'temporada' ? 'temporada' : 'filme',
        tmdbId: row.tmdb_id,
        temporada: row.temporada ?? null,
        total: row.total,
        ultimoSelo: row.ultimo_selo,
        quem: parseQuemJson(row.quem),
        title: row.title ?? null,
        year: row.year ?? null,
        posterPath: row.poster_path ?? null,
      }));
    },
    enabled: Boolean(userId && habilitado),
  });
}

export interface MeuSeloResumo {
  tipo: TipoSelo;
  tmdbId: number;
  temporada: number | null;
}

const CHAVE_FILME = (tmdbId: number) => `movie:${tmdbId}`;
const CHAVE_SERIE = (tmdbId: number) => `tv:${tmdbId}`;

/** Consulta leve dos selos já dados pelo usuário para exibir o estado nos cards de filmes e séries. */
export function useMeusSelos() {
  const { sessao } = useSession();
  const userId = sessao?.user?.id ?? null;

  const consulta = useQuery<Set<string>>({
    queryKey: ['meus-selos', userId],
    queryFn: async () => {
      if (!userId) {
        return new Set<string>();
      }

      const { data, error } = await supabase
        .from('selos')
        .select('tipo, tmdb_id, temporada')
        .eq('user_id', userId);

      if (error) {
        throw error;
      }

      const conjunto = new Set<string>();
      for (const row of data ?? []) {
        if (row.tipo === 'filme') {
          conjunto.add(CHAVE_FILME(row.tmdb_id));
        } else if (row.tipo === 'temporada') {
          conjunto.add(CHAVE_SERIE(row.tmdb_id));
        }
      }
      return conjunto;
    },
    enabled: Boolean(userId),
  });

  const conjunto = consulta.data ?? new Set<string>();

  return {
    temSelo: (mediaType: 'movie' | 'tv', tmdbId: number) =>
      conjunto.has(mediaType === 'movie' ? CHAVE_FILME(tmdbId) : CHAVE_SERIE(tmdbId)),
    isLoading: userId ? consulta.isLoading : false,
  };
}
