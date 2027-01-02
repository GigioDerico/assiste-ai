import type { FiltroBusca, ItemBusca } from './busca';
import {
  GENEROS_UNIFICADOS,
  TMDB_GENERO_ANIMACAO_ID,
  obterGenerosSelecionados,
  type PeriodoLancamentoId,
  resolverIntervaloPeriodo,
} from './generos';
import { chaveTitulo, type MapaEstadosUsuario } from './listas';

export type SituacaoLancamento = 'qualquer' | 'nos_cinemas' | 'em_breve' | 'ja_lancados';

export type OrdenacaoBusca =
  | 'popularidade'
  | 'melhores_avaliados'
  | 'mais_recentes'
  | 'mais_antigos'
  | 'estreia_proxima';

export type FiltroNotaPublica = 'qualquer' | 'sem_nota' | '6_mais' | '7_mais' | '8_mais';

export type FiltroMeuStatus =
  'todos' | 'ocultar_assistidos' | 'so_ineditos' | 'sem_minha_nota';

export type FiltroDuracaoFilme = 'qualquer' | 'curto' | 'medio' | 'longo';

export type FiltroStatusSerie = 'qualquer' | 'finalizada' | 'em_andamento' | 'minisserie';

export type FiltroIdiomaOrigem =
  'qualquer' | 'pt' | 'en' | 'es' | 'ko' | 'ja' | 'fr' | 'it';

export type ModoGeneros = 'all' | 'any';

export interface OpcaoFiltro<T extends string> {
  id: T;
  rotulo: string;
}

export interface ProvedorStreamingBr {
  id: number;
  nome: string;
}

export const SITUACOES_LANCAMENTO: readonly OpcaoFiltro<SituacaoLancamento>[] = [
  { id: 'qualquer', rotulo: 'Qualquer' },
  { id: 'nos_cinemas', rotulo: 'Nos cinemas' },
  { id: 'em_breve', rotulo: 'Em breve' },
  { id: 'ja_lancados', rotulo: 'Já lançados' },
];

export const ORDENACOES_BUSCA: readonly OpcaoFiltro<OrdenacaoBusca>[] = [
  { id: 'popularidade', rotulo: 'Mais populares' },
  { id: 'melhores_avaliados', rotulo: 'Melhores avaliados' },
  { id: 'mais_recentes', rotulo: 'Mais recentes' },
  { id: 'mais_antigos', rotulo: 'Mais antigos' },
  { id: 'estreia_proxima', rotulo: 'Estreia mais próxima' },
];

export const FILTROS_NOTA_PUBLICA: readonly OpcaoFiltro<FiltroNotaPublica>[] = [
  { id: 'qualquer', rotulo: 'Qualquer nota' },
  { id: 'sem_nota', rotulo: 'Sem nota ainda' },
  { id: '6_mais', rotulo: '6+ no TMDB' },
  { id: '7_mais', rotulo: '7+ no TMDB' },
  { id: '8_mais', rotulo: '8+ no TMDB' },
];

export const FILTROS_MEU_STATUS: readonly OpcaoFiltro<FiltroMeuStatus>[] = [
  { id: 'todos', rotulo: 'Todos' },
  { id: 'ocultar_assistidos', rotulo: 'Esconder já assistidos' },
  { id: 'so_ineditos', rotulo: 'Só inéditos pra mim' },
  { id: 'sem_minha_nota', rotulo: 'Ainda não avaliei' },
];

export const PROVEDORES_STREAMING_BR: readonly ProvedorStreamingBr[] = [
  { id: 8, nome: 'Netflix' },
  { id: 119, nome: 'Prime Video' },
  { id: 1899, nome: 'Max' },
  { id: 337, nome: 'Disney+' },
  { id: 350, nome: 'Apple TV+' },
  { id: 307, nome: 'Globoplay' },
  { id: 531, nome: 'Paramount+' },
  { id: 11, nome: 'MUBI' },
];

export const FILTROS_DURACAO_FILME: readonly OpcaoFiltro<FiltroDuracaoFilme>[] = [
  { id: 'qualquer', rotulo: 'Qualquer' },
  { id: 'curto', rotulo: 'Até 1h30' },
  { id: 'medio', rotulo: '1h30 a 2h15' },
  { id: 'longo', rotulo: 'Mais de 2h15' },
];

export const FILTROS_STATUS_SERIE: readonly OpcaoFiltro<FiltroStatusSerie>[] = [
  { id: 'qualquer', rotulo: 'Qualquer' },
  { id: 'finalizada', rotulo: 'Finalizada' },
  { id: 'em_andamento', rotulo: 'Em andamento' },
  { id: 'minisserie', rotulo: 'Minissérie' },
];

export const FILTROS_IDIOMA_ORIGEM: readonly OpcaoFiltro<FiltroIdiomaOrigem>[] = [
  { id: 'qualquer', rotulo: 'Qualquer idioma' },
  { id: 'pt', rotulo: 'Português (Brasil)' },
  { id: 'en', rotulo: 'Inglês' },
  { id: 'es', rotulo: 'Espanhol' },
  { id: 'ko', rotulo: 'Coreano' },
  { id: 'ja', rotulo: 'Japonês' },
  { id: 'fr', rotulo: 'Francês' },
  { id: 'it', rotulo: 'Italiano' },
];

const MAPA_GENEROS = new Map(GENEROS_UNIFICADOS.map((g) => [g.id, g]));
const MAPA_STREAMINGS = new Map(PROVEDORES_STREAMING_BR.map((p) => [p.id, p]));

export interface EstadoFiltrosBusca {
  filter: FiltroBusca;
  situacao: SituacaoLancamento;
  generosIds: string[];
  generosExcluidosIds: string[];
  modoGeneros: ModoGeneros;
  streamingIds: number[];
  ordenacao: OrdenacaoBusca;
  periodo: PeriodoLancamentoId;
  dataDeIso: string;
  dataAteIso: string;
  notaPublica: FiltroNotaPublica;
  meuStatus: FiltroMeuStatus;
  idioma: FiltroIdiomaOrigem;
  duracaoFilme: FiltroDuracaoFilme;
  statusSerie: FiltroStatusSerie;
}

export const ESTADO_FILTROS_INICIAL: EstadoFiltrosBusca = {
  filter: 'all',
  situacao: 'qualquer',
  generosIds: [],
  generosExcluidosIds: [],
  modoGeneros: 'all',
  streamingIds: [],
  ordenacao: 'popularidade',
  periodo: 'qualquer',
  dataDeIso: '',
  dataAteIso: '',
  notaPublica: 'qualquer',
  meuStatus: 'todos',
  idioma: 'qualquer',
  duracaoFilme: 'qualquer',
  statusSerie: 'qualquer',
};

export function rotuloOpcao<T extends string>(
  opcoes: readonly OpcaoFiltro<T>[],
  id: T,
): string {
  return opcoes.find((o) => o.id === id)?.rotulo ?? '';
}

export function formatarRotuloStreamings(ids: readonly number[]): string {
  const nomes = ids
    .map((id) => MAPA_STREAMINGS.get(id)?.nome)
    .filter((nome): nome is string => Boolean(nome));
  if (nomes.length === 0) return 'Todos';
  if (nomes.length === 1) return nomes[0];
  return `${nomes[0]} +${nomes.length - 1}`;
}

export function obterStreamingsSelecionados(
  ids: readonly number[],
): ProvedorStreamingBr[] {
  return ids
    .map((id) => MAPA_STREAMINGS.get(id))
    .filter((p): p is ProvedorStreamingBr => Boolean(p));
}

export function resolverIntervaloDuracao(duracao: FiltroDuracaoFilme): {
  runtimeMin?: number;
  runtimeMax?: number;
} {
  switch (duracao) {
    case 'curto':
      return { runtimeMax: 90 };
    case 'medio':
      return { runtimeMin: 90, runtimeMax: 135 };
    case 'longo':
      return { runtimeMin: 135 };
    case 'qualquer':
    default:
      return {};
  }
}

/**
 * Resolve os IDs de gêneros a excluir no TMDB, combinando exclusões manuais
 * com a regra de excluir Animação (16) quando há gêneros selecionados sem Animação.
 */
export function obterIdsTmdbExcluidos(
  generosIncluidosIds: readonly string[],
  generosExcluidosIds: readonly string[],
): {
  withoutMovieGenreIds: number[];
  withoutTvGenreIds: number[];
} {
  const filmesSet = new Set<number>();
  const seriesSet = new Set<number>();

  const deveExcluirAnimacaoAutomaticamente =
    generosIncluidosIds.length > 0 && !generosIncluidosIds.includes('animacao');

  if (deveExcluirAnimacaoAutomaticamente) {
    filmesSet.add(TMDB_GENERO_ANIMACAO_ID);
    seriesSet.add(TMDB_GENERO_ANIMACAO_ID);
  }

  for (const id of generosExcluidosIds) {
    if (generosIncluidosIds.includes(id)) continue;
    const genero = MAPA_GENEROS.get(id);
    if (!genero) continue;
    for (const movieId of genero.movieIds) {
      filmesSet.add(movieId);
    }
    for (const tvId of genero.tvIds) {
      seriesSet.add(tvId);
    }
  }

  return {
    withoutMovieGenreIds: Array.from(filmesSet),
    withoutTvGenreIds: Array.from(seriesSet),
  };
}

/** Filtra resultados conforme o histórico pessoal do usuário no Assiste Aí. */
export function aplicarFiltroMeuStatus(
  itens: readonly ItemBusca[],
  meuStatus: FiltroMeuStatus,
  mapaEstados: MapaEstadosUsuario,
): ItemBusca[] {
  if (meuStatus === 'todos') {
    return [...itens];
  }

  return itens.filter((item) => {
    if (item.kind !== 'movie' && item.kind !== 'tv') {
      return true;
    }
    const estado = mapaEstados.get(chaveTitulo(item.kind, item.id));
    if (meuStatus === 'ocultar_assistidos') {
      return !estado?.assistido;
    }
    if (meuStatus === 'so_ineditos') {
      return !estado?.assistido && !estado?.naLista;
    }
    if (meuStatus === 'sem_minha_nota') {
      return estado?.score === null || estado?.score === undefined;
    }
    return true;
  });
}

/** Conta quantos filtros do modal "Mais filtros" estão ativos. */
export function contarFiltrosAvancadosAtivos(estado: EstadoFiltrosBusca): number {
  if (estado.filter === 'person') return 0;

  let total = 0;
  const intervalo = resolverIntervaloPeriodo(
    estado.periodo,
    estado.dataDeIso,
    estado.dataAteIso,
  );
  const temPeriodo =
    estado.periodo !== 'qualquer' &&
    (estado.periodo !== 'personalizado' ||
      intervalo.dateFrom !== null ||
      intervalo.dateTo !== null);

  if (temPeriodo) total += 1;
  if (estado.notaPublica !== 'qualquer') total += 1;
  if (estado.meuStatus !== 'todos') total += 1;
  if (estado.idioma !== 'qualquer') total += 1;
  if (estado.filter !== 'tv' && estado.duracaoFilme !== 'qualquer') total += 1;
  if (estado.filter !== 'movie' && estado.statusSerie !== 'qualquer') total += 1;
  if (estado.generosExcluidosIds.length > 0) total += 1;
  return total;
}

/** Indica se existe algum filtro além do estado padrão (para exibir "Limpar filtros"). */
export function temAlgumFiltroAtivo(estado: EstadoFiltrosBusca): boolean {
  return (
    estado.filter !== 'all' ||
    estado.situacao !== 'qualquer' ||
    estado.generosIds.length > 0 ||
    estado.generosExcluidosIds.length > 0 ||
    estado.modoGeneros !== 'all' ||
    estado.streamingIds.length > 0 ||
    estado.ordenacao !== 'popularidade' ||
    contarFiltrosAvancadosAtivos(estado) > 0
  );
}

/** Monta o título resumido exibido no topo dos resultados da busca com filtros. */
export function construirResumoFiltrosAvancados(params: {
  filter: FiltroBusca;
  situacao?: SituacaoLancamento;
  generosIds: readonly string[];
  generosExcluidosIds?: readonly string[];
  modoGeneros?: ModoGeneros;
  streamingIds?: readonly number[];
  ordenacao: OrdenacaoBusca;
  rotuloPeriodo?: string | null;
  notaPublica?: FiltroNotaPublica;
  meuStatus?: FiltroMeuStatus;
  idioma?: FiltroIdiomaOrigem;
  duracaoFilme?: FiltroDuracaoFilme;
  statusSerie?: FiltroStatusSerie;
}): string {
  if (params.filter === 'person') {
    return 'Pessoas · mais populares';
  }

  const partes: string[] = [];

  const rotuloTipo =
    params.situacao === 'nos_cinemas' && params.filter === 'all'
      ? 'Filmes'
      : params.filter === 'movie'
        ? 'Filmes'
        : params.filter === 'tv'
          ? 'Séries'
          : 'Filmes e séries';
  partes.push(rotuloTipo);

  if (params.situacao && params.situacao !== 'qualquer') {
    partes.push(rotuloOpcao(SITUACOES_LANCAMENTO, params.situacao));
  }

  const generos = obterGenerosSelecionados(params.generosIds);
  if (generos.length > 0) {
    const separador = params.modoGeneros === 'any' ? ' ou ' : ', ';
    partes.push(generos.map((g) => g.nome).join(separador));
  } else if (!params.situacao || params.situacao === 'qualquer') {
    partes.push('todos os gêneros');
  }

  const excluidos = obterGenerosSelecionados(params.generosExcluidosIds ?? []);
  if (excluidos.length > 0) {
    partes.push(`sem ${excluidos.map((g) => g.nome).join(', ')}`);
  }

  const streamings = obterStreamingsSelecionados(params.streamingIds ?? []);
  if (streamings.length > 0) {
    partes.push(streamings.map((s) => s.nome).join(', '));
  }

  const periodoLimpo =
    params.rotuloPeriodo &&
    params.rotuloPeriodo !== 'Qualquer data' &&
    params.rotuloPeriodo !== 'Datas personalizadas'
      ? params.rotuloPeriodo
      : null;
  if (periodoLimpo) {
    partes.push(periodoLimpo);
  }

  if (params.notaPublica && params.notaPublica !== 'qualquer') {
    partes.push(rotuloOpcao(FILTROS_NOTA_PUBLICA, params.notaPublica));
  }

  if (params.idioma && params.idioma !== 'qualquer') {
    partes.push(rotuloOpcao(FILTROS_IDIOMA_ORIGEM, params.idioma));
  }

  if (
    params.filter !== 'tv' &&
    params.duracaoFilme &&
    params.duracaoFilme !== 'qualquer'
  ) {
    partes.push(rotuloOpcao(FILTROS_DURACAO_FILME, params.duracaoFilme));
  }

  if (
    params.filter !== 'movie' &&
    params.statusSerie &&
    params.statusSerie !== 'qualquer'
  ) {
    partes.push(rotuloOpcao(FILTROS_STATUS_SERIE, params.statusSerie));
  }

  if (params.meuStatus && params.meuStatus !== 'todos') {
    partes.push(rotuloOpcao(FILTROS_MEU_STATUS, params.meuStatus));
  }

  const rotuloOrdem = rotuloOpcao(ORDENACOES_BUSCA, params.ordenacao).toLowerCase();
  partes.push(rotuloOrdem);

  return partes.join(' · ');
}
