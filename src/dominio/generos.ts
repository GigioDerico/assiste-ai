import { formatarIsoParaBr } from './avaliacoes';
import type { FiltroBusca } from './busca';
import { chaveTitulo, type MapaEstadosUsuario } from './listas';

export const TMDB_GENERO_ANIMACAO_ID = 16;

export interface GeneroUnificado {
  id: string;
  nome: string;
  movieIds: number[];
  tvIds: number[];
}

export const GENEROS_UNIFICADOS: readonly GeneroUnificado[] = [
  { id: 'acao', nome: 'Ação', movieIds: [28], tvIds: [10759] },
  { id: 'aventura', nome: 'Aventura', movieIds: [12], tvIds: [10759] },
  { id: 'animacao', nome: 'Animação', movieIds: [16], tvIds: [16] },
  { id: 'comedia', nome: 'Comédia', movieIds: [35], tvIds: [35] },
  { id: 'crime', nome: 'Crime', movieIds: [80], tvIds: [80] },
  { id: 'documentario', nome: 'Documentário', movieIds: [99], tvIds: [99] },
  { id: 'drama', nome: 'Drama', movieIds: [18], tvIds: [18] },
  { id: 'familia', nome: 'Família', movieIds: [10751], tvIds: [10751] },
  { id: 'fantasia', nome: 'Fantasia', movieIds: [14], tvIds: [10765] },
  { id: 'ficcao-cientifica', nome: 'Ficção científica', movieIds: [878], tvIds: [10765] },
  { id: 'guerra', nome: 'Guerra', movieIds: [10752], tvIds: [10768] },
  { id: 'historia', nome: 'História', movieIds: [36], tvIds: [] },
  { id: 'misterio', nome: 'Mistério', movieIds: [9648], tvIds: [9648] },
  { id: 'musica', nome: 'Música', movieIds: [10402], tvIds: [] },
  { id: 'romance', nome: 'Romance', movieIds: [10749], tvIds: [] },
  { id: 'suspense', nome: 'Suspense', movieIds: [53], tvIds: [9648] },
  { id: 'terror', nome: 'Terror', movieIds: [27], tvIds: [] },
  { id: 'faroeste', nome: 'Faroeste', movieIds: [37], tvIds: [37] },
];

const MAPA_GENEROS_POR_ID = new Map(
  GENEROS_UNIFICADOS.map((genero) => [genero.id, genero]),
);

/** Retorna os objetos completos dos gêneros selecionados preservando a ordem de escolha. */
export function obterGenerosSelecionados(
  idsSelecionados: readonly string[],
): GeneroUnificado[] {
  return idsSelecionados
    .map((id) => MAPA_GENEROS_POR_ID.get(id))
    .filter((genero): genero is GeneroUnificado => Boolean(genero));
}

/**
 * Mapeia IDs unificados de gênero para IDs deduplicados de filme e série no TMDB.
 * Exclui automaticamente Animação (16) quando há gênero selecionado sem incluir `animacao`.
 */
export function obterIdsTmdbPorGeneros(idsSelecionados: readonly string[]): {
  movieGenreIds: number[];
  tvGenreIds: number[];
  withoutGenreIds: number[];
} {
  const filmesSet = new Set<number>();
  const seriesSet = new Set<number>();

  for (const id of idsSelecionados) {
    const genero = MAPA_GENEROS_POR_ID.get(id);
    if (!genero) continue;
    for (const movieId of genero.movieIds) {
      filmesSet.add(movieId);
    }
    for (const tvId of genero.tvIds) {
      seriesSet.add(tvId);
    }
  }

  const deveExcluirAnimacao =
    idsSelecionados.length > 0 && !idsSelecionados.includes('animacao');

  return {
    movieGenreIds: Array.from(filmesSet),
    tvGenreIds: Array.from(seriesSet),
    withoutGenreIds: deveExcluirAnimacao ? [TMDB_GENERO_ANIMACAO_ID] : [],
  };
}

export type PeriodoLancamentoId =
  | 'qualquer'
  | 'este_ano'
  | 'ultimos_3_anos'
  | 'decada_2020'
  | 'decada_2010'
  | 'decada_2000'
  | 'decada_1990'
  | 'classicos'
  | 'personalizado';

export const PERIODOS_LANCAMENTO: readonly {
  id: PeriodoLancamentoId;
  rotulo: string;
}[] = [
  { id: 'qualquer', rotulo: 'Qualquer data' },
  { id: 'este_ano', rotulo: 'Este ano' },
  { id: 'ultimos_3_anos', rotulo: 'Últimos 3 anos' },
  { id: 'decada_2020', rotulo: 'Anos 2020' },
  { id: 'decada_2010', rotulo: 'Anos 2010' },
  { id: 'decada_2000', rotulo: 'Anos 2000' },
  { id: 'decada_1990', rotulo: 'Anos 90' },
  { id: 'classicos', rotulo: 'Clássicos (até 1989)' },
  { id: 'personalizado', rotulo: 'Datas personalizadas' },
];

const REGEX_DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Resolve o intervalo de datas ISO (`YYYY-MM-DD`) correspondente ao período selecionado. */
export function resolverIntervaloPeriodo(
  periodo: PeriodoLancamentoId,
  dataDeIso = '',
  dataAteIso = '',
  anoAtual = new Date().getFullYear(),
): { dateFrom: string | null; dateTo: string | null } {
  switch (periodo) {
    case 'este_ano':
      return { dateFrom: `${anoAtual}-01-01`, dateTo: `${anoAtual}-12-31` };
    case 'ultimos_3_anos':
      return { dateFrom: `${anoAtual - 2}-01-01`, dateTo: `${anoAtual}-12-31` };
    case 'decada_2020':
      return { dateFrom: '2020-01-01', dateTo: '2029-12-31' };
    case 'decada_2010':
      return { dateFrom: '2010-01-01', dateTo: '2019-12-31' };
    case 'decada_2000':
      return { dateFrom: '2000-01-01', dateTo: '2009-12-31' };
    case 'decada_1990':
      return { dateFrom: '1990-01-01', dateTo: '1999-12-31' };
    case 'classicos':
      return { dateFrom: null, dateTo: '1989-12-31' };
    case 'personalizado': {
      const deLimpo = dataDeIso.trim();
      const ateLimpo = dataAteIso.trim();
      return {
        dateFrom: REGEX_DATA_ISO.test(deLimpo) ? deLimpo : null,
        dateTo: REGEX_DATA_ISO.test(ateLimpo) ? ateLimpo : null,
      };
    }
    case 'qualquer':
    default:
      return { dateFrom: null, dateTo: null };
  }
}

/** Formata o rótulo legível do período ou intervalo personalizado selecionado. */
export function formatarRotuloPeriodo(
  periodo: PeriodoLancamentoId,
  dataDeIso = '',
  dataAteIso = '',
): string {
  if (periodo === 'personalizado') {
    const deBr = REGEX_DATA_ISO.test(dataDeIso.trim())
      ? formatarIsoParaBr(dataDeIso.trim())
      : '';
    const ateBr = REGEX_DATA_ISO.test(dataAteIso.trim())
      ? formatarIsoParaBr(dataAteIso.trim())
      : '';

    if (deBr && ateBr) {
      return `${deBr} a ${ateBr}`;
    }
    if (deBr) {
      return `A partir de ${deBr}`;
    }
    if (ateBr) {
      return `Até ${ateBr}`;
    }
    return 'Datas personalizadas';
  }

  return (
    PERIODOS_LANCAMENTO.find((item) => item.id === periodo)?.rotulo ?? 'Qualquer data'
  );
}

/** Formata o rótulo do botão de gênero (ex.: `Todos`, `Drama` ou `Drama +1`). */
export function formatarRotuloGenerosSelecionados(
  idsSelecionados: readonly string[],
): string {
  const selecionados = idsSelecionados
    .map((id) => MAPA_GENEROS_POR_ID.get(id))
    .filter((genero): genero is GeneroUnificado => Boolean(genero));

  if (selecionados.length === 0) {
    return 'Todos';
  }
  if (selecionados.length === 1) {
    return selecionados[0].nome;
  }
  return `${selecionados[0].nome} +${selecionados.length - 1}`;
}

/** Monta o título resumido exibido acima dos resultados da busca com filtros. */
export function construirResumoFiltrosBusca(
  filtro: FiltroBusca,
  generosIds: readonly string[],
  melhoresAvaliados: boolean,
  rotuloPeriodo?: string | null,
): string {
  const criterio = melhoresAvaliados ? 'melhores avaliados' : 'mais populares';

  if (filtro === 'person') {
    return 'Pessoas · mais populares';
  }

  const rotuloTipo =
    filtro === 'movie' ? 'Filmes' : filtro === 'tv' ? 'Séries' : 'Filmes e séries';

  const nomesGeneros = generosIds
    .map((id) => MAPA_GENEROS_POR_ID.get(id)?.nome)
    .filter((nome): nome is string => Boolean(nome));

  const rotuloGeneros =
    nomesGeneros.length > 0 ? nomesGeneros.join(', ') : 'todos os gêneros';

  const periodoLimpo =
    rotuloPeriodo &&
    rotuloPeriodo !== 'Qualquer data' &&
    rotuloPeriodo !== 'Datas personalizadas'
      ? rotuloPeriodo
      : null;

  return [
    rotuloTipo,
    rotuloGeneros,
    ...(periodoLimpo ? [periodoLimpo] : []),
    criterio,
  ].join(' · ');
}

export const MAX_GENEROS_FAVORITOS = 5;

/** Marca no fim da ordem de escolha ou desmarca; o sexto gênero é ignorado. */
export function alternarGeneroFavorito(ids: readonly string[], id: string): string[] {
  if (ids.includes(id)) {
    return ids.filter((atual) => atual !== id);
  }
  return ids.length >= MAX_GENEROS_FAVORITOS ? [...ids] : [...ids, id];
}

/**
 * Faixa "Para você": tira repetidos, pessoas, assistidos e itens de Quero assistir,
 * e intercala filme e série mantendo a ordem de popularidade de cada tipo.
 */
export function montarFaixaParaVoce<T extends { kind: string; id: number }>(
  resultados: readonly T[],
  estados: MapaEstadosUsuario,
  limite: number,
): T[] {
  const vistos = new Set<string>();
  const filmes: T[] = [];
  const series: T[] = [];

  for (const item of resultados) {
    if (item.kind !== 'movie' && item.kind !== 'tv') continue;
    const chave = chaveTitulo(item.kind, item.id);
    const estado = estados.get(chave);
    if (vistos.has(chave) || estado?.assistido || estado?.naLista) continue;
    vistos.add(chave);
    (item.kind === 'movie' ? filmes : series).push(item);
  }

  const faixa: T[] = [];
  for (let i = 0; i < Math.max(filmes.length, series.length); i += 1) {
    if (filmes[i]) faixa.push(filmes[i]);
    if (series[i]) faixa.push(series[i]);
  }
  return faixa.slice(0, limite);
}
