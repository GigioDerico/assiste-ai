import { useQuery } from '@tanstack/react-query';

import {
  chaveTitulo,
  consolidarAssistidos,
  criarMapaEstadosUsuario,
  type ItemListaAssistido,
  type ItemQueroAssistir,
  type MapaEstadosUsuario,
  type RegistroAssistidoComTitulo,
} from '../../dominio/listas';
import { useSession } from '../sessao';
import { supabase } from '../supabase';

interface TituloResumoRow {
  media_type: 'movie' | 'tv';
  tmdb_id: number;
  title: string;
  year: number | null;
  poster_path: string | null;
  season_count: number | null;
}

const MAPA_VAZIO: MapaEstadosUsuario = new Map();

async function buscarMapaTitulos(
  ids: readonly number[],
): Promise<Map<string, TituloResumoRow>> {
  const mapa = new Map<string, TituloResumoRow>();
  const idsUnicos = Array.from(new Set(ids));
  if (idsUnicos.length === 0) {
    return mapa;
  }

  const { data, error } = await supabase
    .from('titles')
    .select('media_type, tmdb_id, title, year, poster_path, season_count')
    .in('tmdb_id', idsUnicos);

  if (error) {
    throw error;
  }

  for (const row of data ?? []) {
    mapa.set(chaveTitulo(row.media_type, row.tmdb_id), row);
  }

  return mapa;
}

/** Lista de títulos assistidos consolidada por obra, ordenada por data desc, com contagem e média. */
export function useAssistidos() {
  const { sessao } = useSession();
  const userId = sessao?.user?.id ?? null;

  const consulta = useQuery<{
    itens: ItemListaAssistido[];
    total: number;
    mediaNotas: number | null;
  }>({
    queryKey: ['watch_entries', userId],
    queryFn: async () => {
      if (!userId) {
        return { itens: [], total: 0, mediaNotas: null };
      }

      const { data: entradas, error } = await supabase
        .from('watch_entries')
        .select('*')
        .eq('user_id', userId)
        .order('watched_on', { ascending: false });

      if (error) {
        throw error;
      }

      const linhas = entradas ?? [];
      const mapaTitulos = await buscarMapaTitulos(linhas.map((e) => e.tmdb_id));

      const registros: RegistroAssistidoComTitulo[] = linhas.map((e) => {
        const meta = mapaTitulos.get(chaveTitulo(e.media_type, e.tmdb_id));
        return {
          mediaType: e.media_type,
          tmdbId: e.tmdb_id,
          title: meta?.title ?? `Título #${e.tmdb_id}`,
          year: meta?.year ?? null,
          posterPath: meta?.poster_path ?? null,
          seasonNumber: e.season_number,
          score: e.score,
          watchedOn: e.watched_on,
          updatedAt: e.updated_at,
        };
      });

      return consolidarAssistidos(registros);
    },
    enabled: Boolean(userId),
  });

  const dados = consulta.data ?? { itens: [], total: 0, mediaNotas: null };

  return {
    itens: dados.itens,
    total: dados.total,
    mediaNotas: dados.mediaNotas,
    isLoading: userId ? consulta.isLoading : false,
    isError: consulta.isError,
    refetch: consulta.refetch,
  };
}

/** Lista "Quero assistir" ordenada por inclusão mais recente. */
export function useQueroAssistir() {
  const { sessao } = useSession();
  const userId = sessao?.user?.id ?? null;

  const consulta = useQuery<{ itens: ItemQueroAssistir[]; total: number }>({
    queryKey: ['watchlist', userId],
    queryFn: async () => {
      if (!userId) {
        return { itens: [], total: 0 };
      }

      const { data: entradas, error } = await supabase
        .from('watchlist')
        .select('*')
        .eq('user_id', userId)
        .order('added_at', { ascending: false });

      if (error) {
        throw error;
      }

      const linhas = entradas ?? [];
      const mapaTitulos = await buscarMapaTitulos(linhas.map((w) => w.tmdb_id));

      const itens: ItemQueroAssistir[] = linhas.map((w) => {
        const meta = mapaTitulos.get(chaveTitulo(w.media_type, w.tmdb_id));
        return {
          mediaType: w.media_type,
          tmdbId: w.tmdb_id,
          title: meta?.title ?? `Título #${w.tmdb_id}`,
          year: meta?.year ?? null,
          posterPath: meta?.poster_path ?? null,
          seasonCount: meta?.season_count ?? null,
          addedAt: w.added_at,
        };
      });

      return {
        itens,
        total: itens.length,
      };
    },
    enabled: Boolean(userId),
  });

  const dados = consulta.data ?? { itens: [], total: 0 };

  return {
    itens: dados.itens,
    total: dados.total,
    isLoading: userId ? consulta.isLoading : false,
    isError: consulta.isError,
    refetch: consulta.refetch,
  };
}

/** Consulta leve dos estados do usuário em todos os títulos para exibir badges na Busca e Filmografia. */
export function useEstadoTitulosUsuario() {
  const { sessao } = useSession();
  const userId = sessao?.user?.id ?? null;

  const consulta = useQuery<MapaEstadosUsuario>({
    queryKey: ['estado-titulos-usuario', userId],
    queryFn: async () => {
      if (!userId) {
        return MAPA_VAZIO;
      }

      const [resEntradas, resLista] = await Promise.all([
        supabase
          .from('watch_entries')
          .select('media_type, tmdb_id, season_number, score, watched_on, updated_at')
          .eq('user_id', userId),
        supabase
          .from('watchlist')
          .select('media_type, tmdb_id')
          .eq('user_id', userId),
      ]);

      if (resEntradas.error) {
        throw resEntradas.error;
      }
      if (resLista.error) {
        throw resLista.error;
      }

      const registros: RegistroAssistidoComTitulo[] = (resEntradas.data ?? []).map((e) => ({
        mediaType: e.media_type,
        tmdbId: e.tmdb_id,
        title: '',
        year: null,
        posterPath: null,
        seasonNumber: e.season_number,
        score: e.score,
        watchedOn: e.watched_on,
        updatedAt: e.updated_at,
      }));

      const { itens } = consolidarAssistidos(registros);
      const watchlistChaves = (resLista.data ?? []).map((w) => ({
        mediaType: w.media_type,
        tmdbId: w.tmdb_id,
      }));

      return criarMapaEstadosUsuario(itens, watchlistChaves);
    },
    enabled: Boolean(userId),
  });

  return {
    mapaEstados: consulta.data ?? MAPA_VAZIO,
    isLoading: userId ? consulta.isLoading : false,
  };
}
