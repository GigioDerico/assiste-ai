import { useCallback, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import {
  filtrarResultadosBusca,
  termoBuscaValido,
  type FiltroBusca,
  type ItemBusca,
  type RespostaBuscaTmdb,
} from '../../dominio/busca';
import type { Database } from '../../tipos/database';
import { chamarFuncao } from '../funcoes';
import { useSession } from '../sessao';
import { supabase } from '../supabase';

const ATRASO_DEBOUNCE_PADRAO_MS = 300;
const TEMPO_CACHE_BUSCA_MS = 60_000;
const TEMPO_CACHE_LANCAMENTOS_MS = 1_800_000;
const LIMITE_VISTOS_POR_ULTIMO = 20;

interface RequisicaoBuscaTmdb {
  action: 'search';
  query: string;
  filter: FiltroBusca;
  page: number;
}

interface RequisicaoLancamentosTmdb {
  action: 'trending';
}

export interface DestaquesSemana {
  filmes: ItemBusca[];
  series: ItemBusca[];
  maisBemAvaliados: ItemBusca[];
  pessoas: ItemBusca[];
}

interface RespostaLancamentosTmdb {
  filmes: ItemBusca[];
  series: ItemBusca[];
  maisBemAvaliados: ItemBusca[];
  pessoas?: ItemBusca[];
  isMock?: boolean;
}

type TituloVistoResumo = Pick<
  Database['public']['Tables']['titles']['Row'],
  'media_type' | 'tmdb_id' | 'title' | 'year' | 'poster_path'
>;

type LinhaVistoPorUltimo = Pick<
  Database['public']['Tables']['recently_viewed']['Row'],
  'media_type' | 'tmdb_id' | 'viewed_at'
> & {
  titles: TituloVistoResumo | TituloVistoResumo[] | null;
};

function ehStringVazia(valor: unknown): boolean {
  return typeof valor === 'string' && valor.trim() === '';
}

function extrairTituloRelacionado(
  titles: LinhaVistoPorUltimo['titles'],
): TituloVistoResumo | null {
  if (!titles) {
    return null;
  }

  return Array.isArray(titles) ? (titles[0] ?? null) : titles;
}

function mapearVistosPorUltimo(linhas: LinhaVistoPorUltimo[]): ItemBusca[] {
  const itens: ItemBusca[] = [];

  for (const linha of linhas) {
    const titulo = extrairTituloRelacionado(linha.titles);
    if (!titulo) {
      continue;
    }

    itens.push({
      kind: linha.media_type,
      id: linha.tmdb_id,
      title: titulo.title,
      year: titulo.year,
      posterOrProfilePath: titulo.poster_path,
      genresOrKnownFor: [],
    });
  }

  return itens;
}

/**
 * Atrasa a propagação de alterações em `valor` pelo tempo informado,
 * limpando imediatamente quando uma string fica vazia ou só com espaços.
 */
export function useDebouncedValue<T>(
  valor: T,
  atrasoMs = ATRASO_DEBOUNCE_PADRAO_MS,
  valorInicial: T = valor,
): T {
  const [valorDebounced, setValorDebounced] = useState<T>(valorInicial);

  useEffect(() => {
    if (ehStringVazia(valor)) {
      setValorDebounced(valor);
      return undefined;
    }

    const temporizador = setTimeout(() => {
      setValorDebounced(valor);
    }, atrasoMs);

    return () => {
      clearTimeout(temporizador);
    };
  }, [valor, atrasoMs]);

  return ehStringVazia(valor) ? valor : valorDebounced;
}

/**
 * Consulta títulos e pessoas na Edge Function `tmdb` com debounce de 300ms
 * e aplica o filtro de tipo instantaneamente sobre os resultados em cache.
 */
export function useBusca(termo: string, filtro: FiltroBusca) {
  const termoLimpo = termo.trim();
  const termoDebounced = useDebouncedValue(termoLimpo, ATRASO_DEBOUNCE_PADRAO_MS, '');

  const selecionarResultados = useCallback(
    (dados: RespostaBuscaTmdb): ItemBusca[] => filtrarResultadosBusca(dados.results, filtro),
    [filtro],
  );

  return useQuery<RespostaBuscaTmdb, Error, ItemBusca[]>({
    queryKey: ['busca', termoDebounced],
    queryFn: () =>
      chamarFuncao<RequisicaoBuscaTmdb, RespostaBuscaTmdb>('tmdb', {
        action: 'search',
        query: termoDebounced,
        filter: 'all',
        page: 1,
      }),
    enabled: termoBuscaValido(termoDebounced),
    staleTime: TEMPO_CACHE_BUSCA_MS,
    select: selecionarResultados,
  });
}

/**
 * Carrega os últimos títulos visualizados pelo usuário autenticado em ordem
 * decrescente de visualização, mapeados como `ItemBusca[]`.
 */
export function useVistosPorUltimo() {
  const { sessao } = useSession();
  const userId = sessao?.user?.id;

  return useQuery<ItemBusca[]>({
    queryKey: ['vistos-por-ultimo', userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('recently_viewed')
        .select(
          'media_type, tmdb_id, viewed_at, titles(media_type, tmdb_id, title, year, poster_path)',
        )
        .order('viewed_at', { ascending: false })
        .limit(LIMITE_VISTOS_POR_ULTIMO);

      if (error) {
        throw error;
      }

      return mapearVistosPorUltimo((data ?? []) as LinhaVistoPorUltimo[]);
    },
  });
}

/**
 * Carrega 10 lançamentos de filmes, 10 lançamentos de séries e 10 mais bem
 * avaliados da semana via Edge Function `tmdb` (`action: 'trending'`).
 */
export function useLancamentosSemana(filtro: FiltroBusca) {
  const { sessao } = useSession();
  const userId = sessao?.user?.id;

  const selecionarLancamentos = useCallback(
    (dados: RespostaLancamentosTmdb): DestaquesSemana => {
      const pessoas = dados.pessoas ?? [];
      if (filtro === 'movie') {
        return {
          filmes: dados.filmes,
          series: [],
          maisBemAvaliados: filtrarResultadosBusca(dados.maisBemAvaliados, 'movie'),
          pessoas: [],
        };
      }
      if (filtro === 'tv') {
        return {
          filmes: [],
          series: dados.series,
          maisBemAvaliados: filtrarResultadosBusca(dados.maisBemAvaliados, 'tv'),
          pessoas: [],
        };
      }
      if (filtro === 'person') {
        return {
          filmes: [],
          series: [],
          maisBemAvaliados: [],
          pessoas,
        };
      }
      return {
        filmes: dados.filmes,
        series: dados.series,
        maisBemAvaliados: dados.maisBemAvaliados,
        pessoas,
      };
    },
    [filtro],
  );

  return useQuery<RespostaLancamentosTmdb, Error, DestaquesSemana>({
    queryKey: ['lancamentos-semana'],
    enabled: Boolean(userId),
    staleTime: TEMPO_CACHE_LANCAMENTOS_MS,
    retry: 0,
    queryFn: () =>
      chamarFuncao<RequisicaoLancamentosTmdb, RespostaLancamentosTmdb>('tmdb', {
        action: 'trending',
      }),
    select: selecionarLancamentos,
  });
}
