import { useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { chamarFuncao } from '../funcoes';
import { useSession } from '../sessao';
import { supabase } from '../supabase';

const STALE_TIME_DETALHES_MS = 300_000;
const STALE_TIME_RATINGS_MS = 3_600_000;

/** Tipos de rota aceitos na URL `/titulo/[tipo]/[id]`. */
export type TipoRotaTitulo = 'filme' | 'serie';

/** Item de elenco retornado pela Edge Function `tmdb`. */
export interface ElencoItem {
  id: number;
  name: string;
  character: string;
  profilePath: string | null;
}

/** Resumo de temporada retornado para séries pela Edge Function `tmdb`. */
export interface TemporadaResumo {
  seasonNumber: number;
  name: string;
  year: number | null;
  episodeCount: number;
}

/** Resenha do TMDB retornada pela Edge Function `tmdb`. */
export interface ResenhaTmdb {
  id: string;
  author: string;
  rating: number | null;
  content: string;
  createdAt: string;
  needsTranslation: boolean;
}

/** Detalhes completos de filme ou série retornados pela Edge Function `tmdb` (`action: 'title'`). */
export interface DetalhesTitulo {
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  imdbId: string | null;
  title: string;
  year: number | null;
  endYear: number | null;
  runtimeMinutes: number | null;
  seasonCount: number | null;
  directorOrCreator: string | null;
  genres: string[];
  posterPath: string | null;
  backdropPath: string | null;
  tmdbVoteAverage: number | null;
  overview: string;
  overviewNeedsTranslation: boolean;
  cast: ElencoItem[];
  seasons: TemporadaResumo[];
  reviews: ResenhaTmdb[];
  isMock?: boolean;
}

/** Notas externas retornadas pela Edge Function `ratings`. */
export interface NotasExternas {
  imdbId: string;
  imdbRating: number | null;
  imdbVotes: number | null;
  rottenTomatoes: number | null;
  metacritic: number | null;
  isMock?: boolean;
}

interface RequisicaoTituloTmdb {
  action: 'title';
  mediaType: 'movie' | 'tv';
  tmdbId: number;
}

interface RequisicaoRatings {
  imdbId: string;
}

interface RequisicaoTranslate {
  text: string;
}

interface RespostaTranslate {
  translatedText: string;
  cached?: boolean;
  isMock?: boolean;
}

/** Converte o segmento de rota (`filme` | `serie`) para `mediaType` do TMDB/banco. */
export function converterTipoRotaParaMedia(
  tipo: string | undefined,
): 'movie' | 'tv' | null {
  if (tipo === 'filme') {
    return 'movie';
  }
  if (tipo === 'serie') {
    return 'tv';
  }
  return null;
}

/** Busca os detalhes completos de um filme ou série na Edge Function `tmdb`. */
export function useTituloDetalhes(tipo: string | undefined, id: number | null) {
  const mediaType = converterTipoRotaParaMedia(tipo);
  const idValido = id !== null && Number.isInteger(id) && id > 0;

  return useQuery<DetalhesTitulo, Error>({
    queryKey: ['titulo', mediaType, id],
    enabled: Boolean(mediaType && idValido),
    staleTime: STALE_TIME_DETALHES_MS,
    queryFn: () => {
      if (!mediaType || !idValido) {
        throw new Error('Parâmetros inválidos para carregar o título.');
      }
      return chamarFuncao<RequisicaoTituloTmdb, DetalhesTitulo>('tmdb', {
        action: 'title',
        mediaType,
        tmdbId: id,
      });
    },
  });
}

/**
 * Busca notas externas (IMDb, Rotten Tomatoes, Metacritic) via Edge Function `ratings`.
 * Em caso de falha, retorna `null` para que a página do título abra normalmente com `–`.
 */
export function useNotasExternas(imdbId: string | null | undefined) {
  const imdbNormalizado = imdbId?.trim() || null;

  return useQuery<NotasExternas | null>({
    queryKey: ['notas-externas', imdbNormalizado],
    enabled: Boolean(imdbNormalizado),
    staleTime: STALE_TIME_RATINGS_MS,
    retry: 0,
    queryFn: async () => {
      if (!imdbNormalizado) {
        return null;
      }
      try {
        return await chamarFuncao<RequisicaoRatings, NotasExternas>('ratings', {
          imdbId: imdbNormalizado,
        });
      } catch {
        return null;
      }
    },
  });
}

/** Traduz sob demanda sinopse ou resenha para português do Brasil via Edge Function `translate`. */
export function useTraduzirTexto() {
  return useMutation<string, Error, string>({
    mutationFn: async (text: string) => {
      const resposta = await chamarFuncao<RequisicaoTranslate, RespostaTranslate>(
        'translate',
        { text },
      );
      return resposta.translatedText;
    },
  });
}

/**
 * Registra o título em `recently_viewed` para o usuário autenticado.
 * Falhas são ignoradas silenciosamente para nunca bloquear a leitura da página.
 */
export async function registrarVistoPorUltimo(
  userId: string,
  mediaType: 'movie' | 'tv',
  tmdbId: number,
): Promise<void> {
  try {
    const { error } = await supabase.from('recently_viewed').upsert(
      {
        user_id: userId,
        media_type: mediaType,
        tmdb_id: tmdbId,
        viewed_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,media_type,tmdb_id' },
    );

    if (error) {
      console.warn('Não foi possível registrar visto por último:', error);
    }
  } catch (erro) {
    console.warn('Não foi possível registrar visto por último:', erro);
  }
}

/** Dispara o registro em `recently_viewed` uma única vez por título carregado e atualiza a lista. */
export function useRegistrarVistoPorUltimo(
  mediaType: 'movie' | 'tv' | null | undefined,
  tmdbId: number | null | undefined,
  carregado: boolean,
) {
  const { sessao } = useSession();
  const queryClient = useQueryClient();
  const registradoChaveRef = useRef<string | null>(null);

  useEffect(() => {
    const userId = sessao?.user?.id;
    if (!carregado || !userId || !mediaType || !tmdbId || tmdbId <= 0) {
      return undefined;
    }

    const chave = `${userId}:${mediaType}:${tmdbId}`;
    if (registradoChaveRef.current === chave) {
      return undefined;
    }

    registradoChaveRef.current = chave;
    let ativo = true;

    void registrarVistoPorUltimo(userId, mediaType, tmdbId).then(() => {
      if (ativo) {
        void queryClient.invalidateQueries({ queryKey: ['vistos-por-ultimo'] });
      }
    });

    return () => {
      ativo = false;
    };
  }, [carregado, mediaType, queryClient, sessao?.user?.id, tmdbId]);
}
