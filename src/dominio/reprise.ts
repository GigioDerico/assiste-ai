/** Nome exibido da retrospectiva — mantido aqui para facilitar eventual troca. */
export const NOME_REPRISE = 'Reprise';
export const NOME_REPRISE_MINUSCULO = 'reprise';
export const NOME_REPRISE_PLURAL = 'reprises';

/** Tipos de período aceitos pela Reprise (alinhados à coluna `reprises.tipo`). */
export type TipoReprise = 'mes' | 'ano';

/** Identificadores estáveis de cada cena da Reprise. */
export type IdCenaReprise =
  | 'abertura'
  | 'filmes'
  | 'series'
  | 'tempo'
  | 'meses'
  | 'generos'
  | 'top5'
  | 'melhor'
  | 'resumo';

/** Mínimo de registros assistidos para liberar a Reprise do período. */
export const MINIMO_TITULOS_REPRISE: Readonly<Record<TipoReprise, number>> = {
  mes: 3,
  ano: 10,
};

/** Dias corridos em que a chamada da Reprise mensal aparece na Bilheteria. */
export const DIAS_CHAMADA_BILHETERIA_MES = 7;

/** Quantidade acima da qual (3 ou mais títulos num único dia) a tela Conferir as datas abre. */
export const LIMITE_TITULOS_POR_DIA = 2;

/** Tempo padrão de cada cena automática, em milissegundos. */
export const DURACAO_CENA_REPRISE_MS = 7000;

/** Ordem completa das cenas do mês (cenas sem dado são omitidas). */
export const ORDEM_CENAS_MES: readonly IdCenaReprise[] = [
  'abertura',
  'filmes',
  'series',
  'tempo',
  'melhor',
  'resumo',
];

/** Ordem completa das cenas do ano (cenas sem dado são omitidas). */
export const ORDEM_CENAS_ANO: readonly IdCenaReprise[] = [
  'abertura',
  'filmes',
  'series',
  'tempo',
  'meses',
  'generos',
  'top5',
  'melhor',
  'resumo',
];

const MESES_COMPLETOS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const;

const MESES_SIGLAS = [
  'J',
  'F',
  'M',
  'A',
  'M',
  'J',
  'J',
  'A',
  'S',
  'O',
  'N',
  'D',
] as const;

export interface DataCalendario {
  ano: number;
  mes: number;
  dia: number;
}

/** Período normalizado de uma Reprise (`inicio` sempre no dia 1º, compatível com o banco). */
export interface PeriodoReprise {
  tipo: TipoReprise;
  ano: number;
  /** `1..12` quando `tipo === 'mes'`; `null` quando `tipo === 'ano'`. */
  mes: number | null;
  /** Data inicial ISO (`YYYY-MM-01` ou `YYYY-01-01`). */
  inicio: string;
  /** Data final ISO (`YYYY-MM-DD` do último dia do mês ou `YYYY-12-31`). */
  fim: string;
  /** Segmento usado na rota `/reprise/[tipo]/[inicio]` (`YYYY-MM` ou `YYYY`). */
  slug: string;
}

/** Duração consolidada de uma temporada (espelho da tabela `season_runtimes`). */
export interface DuracaoTemporada {
  minutos: number;
  episodiosComDuracao: number;
  episodios: number;
}

/** Registro de `watch_entries` enriquecido com metadados de `titles` para cálculo puro. */
export interface EntradaReprise {
  id: string;
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  seasonNumber: number | null;
  title: string;
  year: number | null;
  posterPath: string | null;
  watchedOn: string;
  score: number | null;
  scoreStory: number | null;
  scoreActing: number | null;
  scoreAudiovisual: number | null;
  runtimeMinutes: number | null;
  seasonCount: number | null;
  genres: readonly string[];
}

export interface OpcoesCalculoReprise {
  /** Mapa indexado por `chaveDuracaoTemporada(tmdbId, seasonNumber)`. */
  duracoesTemporadas?: ReadonlyMap<string, DuracaoTemporada>;
  /** Conjunto de alvos com Selo Assiste Aí indexado por `chaveSeloReprise(...)`. */
  selos?: ReadonlySet<string>;
  /** IDs de `watch_entries` excluídos pelo usuário na conferência de datas. */
  fora?: ReadonlySet<string> | readonly string[];
}

export interface CapaFilmeReprise {
  tmdbId: number;
  title: string;
  posterPath: string | null;
}

export interface PrimeiroFilmeReprise extends CapaFilmeReprise {
  watchedOn: string;
}

export interface DestaqueSerieReprise {
  tmdbId: number;
  title: string;
  posterPath: string | null;
  /** Números das temporadas assistidas no período, em ordem crescente. */
  temporadas: number[];
  /** Total de linhas de temporada assistidas no período. */
  totalTemporadas: number;
  /** Verdadeiro se houve marcação da série inteira (`seasonNumber === null`) no período. */
  marcadaInteira: boolean;
}

export interface TempoReprise {
  minutos: number;
  horas: number;
  minutosRestantes: number;
  /** Verdadeiro quando algum filme ou temporada elegível não tem duração completa. */
  incompleto: boolean;
  /** Cada quadro da película equivale a 1 hora no mês ou 1 dia no ano. */
  unidadeQuadro: 'hora' | 'dia';
  quadrosPelicula: number;
}

export interface ItemAvaliadoReprise {
  id: string;
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  seasonNumber: number | null;
  title: string;
  year: number | null;
  posterPath: string | null;
  watchedOn: string;
  score: number;
  scoreStory: number | null;
  scoreActing: number | null;
  scoreAudiovisual: number | null;
  temSelo: boolean;
}

export interface MesReprise {
  mes: number;
  sigla: string;
  nome: string;
  total: number;
  destaque: boolean;
}

export interface GeneroReprise {
  nome: string;
  total: number;
}

export interface DadosReprise {
  tipo: TipoReprise;
  inicio: string;
  fim: string;
  /** Total de registros (`watch_entries`) considerados após filtro do período e `fora`. */
  totalRegistros: number;
  temMinimo: boolean;
  filmes: number;
  primeiroFilme: PrimeiroFilmeReprise | null;
  capasFilmes: CapaFilmeReprise[];
  /** Quantidade de séries distintas (`tmdb_id`) assistidas no período. */
  series: number;
  /** Quantidade de temporadas (`season_number !== null`) assistidas no período. */
  temporadas: number;
  destaquesSeries: DestaqueSerieReprise[];
  tempo: TempoReprise;
  melhor: ItemAvaliadoReprise | null;
  top5: ItemAvaliadoReprise[];
  /** Preenchido com 12 meses quando `tipo === 'ano'`; vazio quando `tipo === 'mes'`. */
  meses: MesReprise[];
  generos: GeneroReprise[];
  cenas: IdCenaReprise[];
  /** Verdadeiro quando o período teve algum dia com 3+ títulos (permite reabrir Ajustar datas). */
  temDiasEmLote?: boolean;
}

export interface DiaEmLote {
  data: string;
  total: number;
  ids: string[];
  amostra: {
    id: string;
    title: string;
    posterPath: string | null;
  }[];
}

export interface RotuloPeriodoReprise {
  /** Ex.: `'de dezembro'` ou `'2026'`. */
  de: string;
  /** Ex.: `'do mês'` ou `'do ano'`. */
  doPeriodo: string;
  /** Ex.: `'Dezembro de 2026'` ou `'2026'`. */
  titulo: string;
  /** Ex.: `'Dezembro'` ou `'2026'`. */
  curto: string;
  /** Número exibido no rolo de abertura (`'12'` ou `'2026'`). */
  numeroRolo: string;
}

function pad2(valor: number): string {
  return String(valor).padStart(2, '0');
}

function formatarDataCalendarioIso(data: DataCalendario): string {
  return `${String(data.ano).padStart(4, '0')}-${pad2(data.mes)}-${pad2(data.dia)}`;
}

function ultimoDiaDoMes(ano: number, mes: number): number {
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate();
}

function capitalizar(texto: string): string {
  if (!texto) {
    return '';
  }
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Converte `Date` para ano/mês/dia no fuso horário de São Paulo (`America/Sao_Paulo`). */
export function dataEmSaoPaulo(data: Date = new Date()): DataCalendario {
  try {
    const formatador = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const partes = formatador.formatToParts(data);
    const ano = Number(partes.find((p) => p.type === 'year')?.value);
    const mes = Number(partes.find((p) => p.type === 'month')?.value);
    const dia = Number(partes.find((p) => p.type === 'day')?.value);
    if (Number.isFinite(ano) && Number.isFinite(mes) && Number.isFinite(dia)) {
      return { ano, mes, dia };
    }
  } catch {
    // Fallback para UTC-3 caso o runtime não tenha suporte a IANA timezone.
  }

  const ajustada = new Date(data.getTime() - 3 * 60 * 60 * 1000);
  return {
    ano: ajustada.getUTCFullYear(),
    mes: ajustada.getUTCMonth() + 1,
    dia: ajustada.getUTCDate(),
  };
}

/** Gera chave estável para consulta no mapa de durações de temporadas. */
export function chaveDuracaoTemporada(tmdbId: number, seasonNumber: number): string {
  return `${tmdbId}:${seasonNumber}`;
}

/** Gera chave estável para verificar se um alvo (filme ou temporada) recebeu Selo Assiste Aí. */
export function chaveSeloReprise(
  mediaType: 'movie' | 'tv',
  tmdbId: number,
  seasonNumber: number | null,
): string {
  if (mediaType === 'movie') {
    return `filme:${tmdbId}`;
  }
  if (seasonNumber === null) {
    return `serie:${tmdbId}:inteira`;
  }
  return `temporada:${tmdbId}:${seasonNumber}`;
}

/** Cria um período normalizado de Reprise para um mês (`1..12`) ou ano inteiro. */
export function criarPeriodoReprise(
  tipo: TipoReprise,
  ano: number,
  mes?: number,
): PeriodoReprise {
  if (!Number.isInteger(ano) || ano < 1900 || ano > 9999) {
    throw new RangeError(`Ano inválido para Reprise: ${ano}`);
  }

  if (tipo === 'ano') {
    return {
      tipo: 'ano',
      ano,
      mes: null,
      inicio: `${ano}-01-01`,
      fim: `${ano}-12-31`,
      slug: `${ano}`,
    };
  }

  if (mes === undefined || !Number.isInteger(mes) || mes < 1 || mes > 12) {
    throw new RangeError(`Mês inválido para Reprise: ${String(mes)}`);
  }

  const ultimoDia = ultimoDiaDoMes(ano, mes);
  return {
    tipo: 'mes',
    ano,
    mes,
    inicio: `${ano}-${pad2(mes)}-01`,
    fim: `${ano}-${pad2(mes)}-${pad2(ultimoDia)}`,
    slug: `${ano}-${pad2(mes)}`,
  };
}

/** Interpreta os parâmetros da rota `/reprise/[tipo]/[inicio]` ou valores ISO do banco. */
export function interpretarPeriodoReprise(
  tipo: string,
  valor: string,
): PeriodoReprise | null {
  const limpo = valor.trim();

  if (tipo === 'mes') {
    const match = /^(\d{4})-(\d{2})(?:-01)?$/.exec(limpo);
    if (!match) {
      return null;
    }
    const ano = Number.parseInt(match[1], 10);
    const mes = Number.parseInt(match[2], 10);
    if (mes < 1 || mes > 12 || ano < 1900) {
      return null;
    }
    return criarPeriodoReprise('mes', ano, mes);
  }

  if (tipo === 'ano') {
    const match = /^(\d{4})(?:-01-01)?$/.exec(limpo);
    if (!match) {
      return null;
    }
    const ano = Number.parseInt(match[1], 10);
    if (ano < 1900) {
      return null;
    }
    return criarPeriodoReprise('ano', ano);
  }

  return null;
}

/** Retorna o último período fechado segundo o calendário de São Paulo (inclui virada de ano). */
export function ultimoPeriodoFechado(
  tipo: TipoReprise,
  referencia: Date = new Date(),
): PeriodoReprise {
  const hoje = dataEmSaoPaulo(referencia);

  if (tipo === 'ano') {
    return criarPeriodoReprise('ano', hoje.ano - 1);
  }

  if (hoje.mes === 1) {
    return criarPeriodoReprise('mes', hoje.ano - 1, 12);
  }

  return criarPeriodoReprise('mes', hoje.ano, hoje.mes - 1);
}

/** Informa se o período já fechou (mês abre em 1º do mês seguinte; ano em 1º de janeiro). */
export function periodoJaFechou(
  periodo: PeriodoReprise,
  referencia: Date = new Date(),
): boolean {
  const hojeIso = formatarDataCalendarioIso(dataEmSaoPaulo(referencia));
  return hojeIso > periodo.fim;
}

/** Retorna a data ISO (`YYYY-MM-DD`) em que a Reprise do período abre. */
export function dataAberturaPeriodo(periodo: PeriodoReprise): string {
  if (periodo.tipo === 'ano' || periodo.mes === null) {
    return `${periodo.ano + 1}-01-01`;
  }
  if (periodo.mes === 12) {
    return `${periodo.ano + 1}-01-01`;
  }
  return `${periodo.ano}-${pad2(periodo.mes + 1)}-01`;
}

/** Define quais chamadas de Reprise aparecem na Bilheteria na data de referência (São Paulo). */
export function chamadasBilheteriaAtivas(referencia: Date = new Date()): {
  mes: PeriodoReprise | null;
  ano: PeriodoReprise | null;
} {
  const hoje = dataEmSaoPaulo(referencia);
  return {
    mes:
      hoje.dia <= DIAS_CHAMADA_BILHETERIA_MES
        ? ultimoPeriodoFechado('mes', referencia)
        : null,
    ano: hoje.mes === 1 ? ultimoPeriodoFechado('ano', referencia) : null,
  };
}

/** Gera os rótulos legíveis do período usados nas cenas, cartões e coleção. */
export function rotuloPeriodoReprise(periodo: PeriodoReprise): RotuloPeriodoReprise {
  if (periodo.tipo === 'ano' || periodo.mes === null) {
    const ano = String(periodo.ano);
    return {
      de: ano,
      doPeriodo: 'do ano',
      titulo: ano,
      curto: ano,
      numeroRolo: ano,
    };
  }

  const nomeMes = MESES_COMPLETOS[periodo.mes - 1] ?? '';
  const nomeCapitalizado = capitalizar(nomeMes);
  return {
    de: `de ${nomeMes}`,
    doPeriodo: 'do mês',
    titulo: `${nomeCapitalizado} de ${periodo.ano}`,
    curto: nomeCapitalizado,
    numeroRolo: pad2(periodo.mes),
  };
}

function normalizarFora(
  fora?: ReadonlySet<string> | readonly string[],
): ReadonlySet<string> {
  if (!fora) {
    return new Set();
  }
  return fora instanceof Set ? fora : new Set(fora);
}

function entradaNoPeriodo(watchedOn: string, periodo: PeriodoReprise): boolean {
  const limpa = watchedOn.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(limpa)) {
    return false;
  }
  return limpa >= periodo.inicio && limpa <= periodo.fim;
}

function somaDetalhes(item: {
  scoreStory: number | null;
  scoreActing: number | null;
  scoreAudiovisual: number | null;
}): number {
  return (item.scoreStory ?? 0) + (item.scoreActing ?? 0) + (item.scoreAudiovisual ?? 0);
}

/**
 * Ordena itens avaliados para O melhor e Os 5 melhores:
 * maior nota → tem selo → maior soma dos 3 detalhes → watched_on mais recente → determinístico.
 */
export function compararItensAvaliados(
  a: ItemAvaliadoReprise,
  b: ItemAvaliadoReprise,
): number {
  if (a.score !== b.score) {
    return b.score - a.score;
  }

  const seloA = a.temSelo ? 1 : 0;
  const seloB = b.temSelo ? 1 : 0;
  if (seloA !== seloB) {
    return seloB - seloA;
  }

  const detalhesDiff = somaDetalhes(b) - somaDetalhes(a);
  if (detalhesDiff !== 0) {
    return detalhesDiff;
  }

  if (a.watchedOn !== b.watchedOn) {
    return b.watchedOn.localeCompare(a.watchedOn);
  }

  const tituloDiff = a.title.localeCompare(b.title, 'pt-BR');
  if (tituloDiff !== 0) {
    return tituloDiff;
  }

  if (a.tmdbId !== b.tmdbId) {
    return a.tmdbId - b.tmdbId;
  }

  const tempDiff = (a.seasonNumber ?? 0) - (b.seasonNumber ?? 0);
  if (tempDiff !== 0) {
    return tempDiff;
  }

  return a.id.localeCompare(b.id);
}

/** Formata o tempo de tela da Reprise, usando "pelo menos" quando falta alguma duração. */
export function formatarTempoReprise(
  tempo: TempoReprise,
  formato: 'detalhado' | 'compacto' = 'detalhado',
): string {
  if (tempo.minutos <= 0) {
    return '';
  }

  if (tempo.incompleto) {
    if (tempo.horas >= 1) {
      return `pelo menos ${tempo.horas}h`;
    }
    return `pelo menos ${tempo.minutos} min`;
  }

  if (tempo.horas === 0) {
    return `${tempo.minutos} min`;
  }

  if (formato === 'compacto' || tempo.minutosRestantes === 0) {
    return `${tempo.horas}h`;
  }

  return `${tempo.horas}h ${pad2(tempo.minutosRestantes)}`;
}

/**
 * Remove a entrada geral de uma série (`seasonNumber === null`) quando a mesma série
 * já possui temporada(s) registradas no mesmo conjunto, para que dar nota à série
 * e à temporada conte como 1 (e não 2).
 */
export function deduplicarEntradasSerie<
  T extends { mediaType: 'movie' | 'tv'; tmdbId: number; seasonNumber: number | null },
>(entradas: readonly T[]): T[] {
  const seriesComTemporada = new Set<number>();
  for (const entrada of entradas) {
    if (entrada.mediaType === 'tv' && entrada.seasonNumber !== null) {
      seriesComTemporada.add(entrada.tmdbId);
    }
  }
  if (seriesComTemporada.size === 0) {
    return [...entradas];
  }
  return entradas.filter(
    (entrada) =>
      !(
        entrada.mediaType === 'tv' &&
        entrada.seasonNumber === null &&
        seriesComTemporada.has(entrada.tmdbId)
      ),
  );
}

/** Identifica dias do período com mais de `limite` (padrão 2) registros marcados de uma vez. */
export function detectarDiasEmLote(
  entradas: readonly EntradaReprise[],
  periodo: PeriodoReprise,
  limite: number = LIMITE_TITULOS_POR_DIA,
): DiaEmLote[] {
  const porDia = new Map<string, EntradaReprise[]>();

  for (const entrada of entradas) {
    if (!entradaNoPeriodo(entrada.watchedOn, periodo)) {
      continue;
    }
    const lista = porDia.get(entrada.watchedOn);
    if (lista) {
      lista.push(entrada);
    } else {
      porDia.set(entrada.watchedOn, [entrada]);
    }
  }

  const lotes: DiaEmLote[] = [];
  for (const [data, itens] of porDia.entries()) {
    const efetivos = deduplicarEntradasSerie(itens);
    if (efetivos.length <= limite) {
      continue;
    }
    lotes.push({
      data,
      total: efetivos.length,
      ids: itens.map((item) => item.id),
      amostra: efetivos.slice(0, 3).map((item) => ({
        id: item.id,
        title: item.title,
        posterPath: item.posterPath,
      })),
    });
  }

  lotes.sort((a, b) => {
    if (a.total !== b.total) {
      return b.total - a.total;
    }
    return b.data.localeCompare(a.data);
  });

  return lotes;
}

/** Monta a sequência de cenas visíveis, omitindo automaticamente qualquer cena sem dado. */
export function montarCenasReprise(dados: Omit<DadosReprise, 'cenas'>): IdCenaReprise[] {
  if (dados.totalRegistros <= 0) {
    return [];
  }

  const ordemBase = dados.tipo === 'ano' ? ORDEM_CENAS_ANO : ORDEM_CENAS_MES;

  return ordemBase.filter((cena) => {
    switch (cena) {
      case 'abertura':
      case 'resumo':
        return true;
      case 'filmes':
        return dados.filmes > 0;
      case 'series':
        return dados.series > 0;
      case 'tempo':
        return dados.tempo.minutos > 0;
      case 'meses':
        return dados.tipo === 'ano' && dados.meses.some((m) => m.total > 0);
      case 'generos':
        return dados.tipo === 'ano' && dados.generos.length > 0;
      case 'top5':
        return dados.tipo === 'ano' && dados.top5.length > 0;
      case 'melhor':
        return dados.melhor !== null;
    }
  });
}

function temDuracaoValida(valor: number | null): valor is number {
  return typeof valor === 'number' && Number.isFinite(valor) && valor > 0;
}

function somarDuracaoTemporada(duracao: DuracaoTemporada | undefined): {
  minutos: number;
  incompleto: boolean;
} {
  if (!duracao) {
    return { minutos: 0, incompleto: true };
  }

  const minutos =
    Number.isFinite(duracao.minutos) && duracao.minutos > 0
      ? Math.round(duracao.minutos)
      : 0;
  const episodios = Math.max(0, Math.round(duracao.episodios));
  const comDuracao = Math.max(0, Math.round(duracao.episodiosComDuracao));
  const incompleto = minutos <= 0 || episodios <= 0 || comDuracao < episodios;

  return { minutos, incompleto };
}

/** Calcula todas as métricas e cenas da Reprise de um período a partir das entradas puras. */
export function calcularReprise(
  periodo: PeriodoReprise,
  entradas: readonly EntradaReprise[],
  opcoes: OpcoesCalculoReprise = {},
): DadosReprise {
  const fora = normalizarFora(opcoes.fora);
  const duracoesTemporadas =
    opcoes.duracoesTemporadas ?? new Map<string, DuracaoTemporada>();
  const selos = opcoes.selos ?? new Set<string>();

  const consideradas = entradas.filter(
    (entrada) => !fora.has(entrada.id) && entradaNoPeriodo(entrada.watchedOn, periodo),
  );

  // Filmes
  const entradasFilmes = consideradas.filter((e) => e.mediaType === 'movie');
  const filmesOrdenadosData = [...entradasFilmes].sort((a, b) => {
    if (a.watchedOn !== b.watchedOn) {
      return a.watchedOn.localeCompare(b.watchedOn);
    }
    return a.title.localeCompare(b.title, 'pt-BR');
  });

  const primeiroFilme: PrimeiroFilmeReprise | null =
    filmesOrdenadosData.length > 0
      ? {
          tmdbId: filmesOrdenadosData[0].tmdbId,
          title: filmesOrdenadosData[0].title,
          posterPath: filmesOrdenadosData[0].posterPath,
          watchedOn: filmesOrdenadosData[0].watchedOn,
        }
      : null;

  const capasFilmes: CapaFilmeReprise[] = [...entradasFilmes]
    .sort((a, b) => {
      const temCapaDiff = (b.posterPath ? 1 : 0) - (a.posterPath ? 1 : 0);
      if (temCapaDiff !== 0) {
        return temCapaDiff;
      }
      const notaA = a.score ?? -1;
      const notaB = b.score ?? -1;
      if (notaA !== notaB) {
        return notaB - notaA;
      }
      if (a.watchedOn !== b.watchedOn) {
        return b.watchedOn.localeCompare(a.watchedOn);
      }
      return a.title.localeCompare(b.title, 'pt-BR');
    })
    .slice(0, 5)
    .map((filme) => ({
      tmdbId: filme.tmdbId,
      title: filme.title,
      posterPath: filme.posterPath,
    }));

  // Séries e temporadas
  const entradasSeries = consideradas.filter((e) => e.mediaType === 'tv');
  const gruposSeries = new Map<
    number,
    {
      tmdbId: number;
      title: string;
      posterPath: string | null;
      temporadas: number[];
      marcadaInteira: boolean;
      maiorNota: number;
      ultimaData: string;
    }
  >();

  let totalTemporadas = 0;
  const temporadasPorSerie = new Map<number, Set<number>>();

  for (const entrada of entradasSeries) {
    let grupo = gruposSeries.get(entrada.tmdbId);
    if (!grupo) {
      grupo = {
        tmdbId: entrada.tmdbId,
        title: entrada.title,
        posterPath: entrada.posterPath,
        temporadas: [],
        marcadaInteira: false,
        maiorNota: -1,
        ultimaData: entrada.watchedOn,
      };
      gruposSeries.set(entrada.tmdbId, grupo);
    }

    if (!grupo.posterPath && entrada.posterPath) {
      grupo.posterPath = entrada.posterPath;
    }
    if (entrada.score !== null && entrada.score > grupo.maiorNota) {
      grupo.maiorNota = entrada.score;
    }
    if (entrada.watchedOn > grupo.ultimaData) {
      grupo.ultimaData = entrada.watchedOn;
    }

    if (entrada.seasonNumber !== null) {
      totalTemporadas += 1;
      grupo.temporadas.push(entrada.seasonNumber);
      let conjunto = temporadasPorSerie.get(entrada.tmdbId);
      if (!conjunto) {
        conjunto = new Set<number>();
        temporadasPorSerie.set(entrada.tmdbId, conjunto);
      }
      conjunto.add(entrada.seasonNumber);
    } else {
      grupo.marcadaInteira = true;
    }
  }

  const destaquesSeries: DestaqueSerieReprise[] = [...gruposSeries.values()]
    .sort((a, b) => {
      if (a.temporadas.length !== b.temporadas.length) {
        return b.temporadas.length - a.temporadas.length;
      }
      if (a.maiorNota !== b.maiorNota) {
        return b.maiorNota - a.maiorNota;
      }
      if (a.ultimaData !== b.ultimaData) {
        return b.ultimaData.localeCompare(a.ultimaData);
      }
      return a.title.localeCompare(b.title, 'pt-BR');
    })
    .map((grupo) => ({
      tmdbId: grupo.tmdbId,
      title: grupo.title,
      posterPath: grupo.posterPath,
      temporadas: [...grupo.temporadas].sort((x, y) => x - y),
      totalTemporadas: grupo.temporadas.length,
      marcadaInteira: grupo.marcadaInteira,
    }));

  // Tempo de tela
  let minutosTotal = 0;
  let tempoIncompleto = false;

  for (const entrada of consideradas) {
    if (entrada.mediaType === 'movie') {
      if (temDuracaoValida(entrada.runtimeMinutes)) {
        minutosTotal += Math.round(entrada.runtimeMinutes);
      } else {
        tempoIncompleto = true;
      }
      continue;
    }

    if (entrada.seasonNumber !== null) {
      const duracao = duracoesTemporadas.get(
        chaveDuracaoTemporada(entrada.tmdbId, entrada.seasonNumber),
      );
      const parcial = somarDuracaoTemporada(duracao);
      minutosTotal += parcial.minutos;
      if (parcial.incompleto) {
        tempoIncompleto = true;
      }
      continue;
    }

    // Série marcada inteira: tempo só entra quando tem 1 temporada (e não foi contada como T1).
    if (entrada.seasonCount === 1) {
      const jaTemTemporada1 = temporadasPorSerie.get(entrada.tmdbId)?.has(1) ?? false;
      if (!jaTemTemporada1) {
        const duracao = duracoesTemporadas.get(chaveDuracaoTemporada(entrada.tmdbId, 1));
        const parcial = somarDuracaoTemporada(duracao);
        minutosTotal += parcial.minutos;
        if (parcial.incompleto) {
          tempoIncompleto = true;
        }
      }
    }
  }

  const horas = Math.floor(minutosTotal / 60);
  const minutosRestantes = minutosTotal % 60;
  const unidadeQuadro: 'hora' | 'dia' = periodo.tipo === 'ano' ? 'dia' : 'hora';
  const quadrosPelicula =
    minutosTotal <= 0
      ? 0
      : Math.max(1, Math.round(minutosTotal / (unidadeQuadro === 'dia' ? 60 * 24 : 60)));

  const tempo: TempoReprise = {
    minutos: minutosTotal,
    horas,
    minutosRestantes,
    incompleto: tempoIncompleto,
    unidadeQuadro,
    quadrosPelicula,
  };

  // Entradas usadas para contagem (remove duplicata série inteira + temporada da mesma série)
  const entradasContagem = deduplicarEntradasSerie(consideradas);

  // O melhor e Os 5 melhores: evita duplicar série inteira e temporada avaliada da mesma série
  const seriesComTemporadaAvaliada = new Set<number>();
  for (const entrada of consideradas) {
    if (
      entrada.mediaType === 'tv' &&
      entrada.seasonNumber !== null &&
      typeof entrada.score === 'number' &&
      Number.isFinite(entrada.score)
    ) {
      seriesComTemporadaAvaliada.add(entrada.tmdbId);
    }
  }

  const avaliados: ItemAvaliadoReprise[] = consideradas
    .filter(
      (entrada): entrada is EntradaReprise & { score: number } =>
        typeof entrada.score === 'number' &&
        Number.isFinite(entrada.score) &&
        !(
          entrada.mediaType === 'tv' &&
          entrada.seasonNumber === null &&
          seriesComTemporadaAvaliada.has(entrada.tmdbId)
        ),
    )
    .map((entrada) => ({
      id: entrada.id,
      mediaType: entrada.mediaType,
      tmdbId: entrada.tmdbId,
      seasonNumber: entrada.seasonNumber,
      title: entrada.title,
      year: entrada.year,
      posterPath: entrada.posterPath,
      watchedOn: entrada.watchedOn,
      score: entrada.score,
      scoreStory: entrada.scoreStory,
      scoreActing: entrada.scoreActing,
      scoreAudiovisual: entrada.scoreAudiovisual,
      temSelo: selos.has(
        chaveSeloReprise(entrada.mediaType, entrada.tmdbId, entrada.seasonNumber),
      ),
    }))
    .sort(compararItensAvaliados);

  const melhor = avaliados[0] ?? null;
  const top5 = avaliados.slice(0, 5);

  // Mês a mês (somente para Reprise anual, sem contar série inteira + temporada como 2)
  let meses: MesReprise[] = [];
  if (periodo.tipo === 'ano') {
    const contagens = Array.from({ length: 12 }, () => 0);
    for (const entrada of entradasContagem) {
      const mes = Number.parseInt(entrada.watchedOn.slice(5, 7), 10);
      if (mes >= 1 && mes <= 12) {
        contagens[mes - 1] += 1;
      }
    }
    const maximo = Math.max(...contagens);
    meses = contagens.map((total, indice) => ({
      mes: indice + 1,
      sigla: MESES_SIGLAS[indice],
      nome: MESES_COMPLETOS[indice],
      total,
      destaque: maximo > 0 && total === maximo,
    }));
  }

  // Gêneros: cada obra distinta `(mediaType, tmdbId)` conta no máximo 1 vez por gênero
  const obrasContadasGeneros = new Set<string>();
  const contagemGeneros = new Map<string, number>();

  for (const entrada of consideradas) {
    const chaveObra = `${entrada.mediaType}:${entrada.tmdbId}`;
    if (obrasContadasGeneros.has(chaveObra)) {
      continue;
    }
    obrasContadasGeneros.add(chaveObra);

    const generosUnicosDaObra = new Set(
      entrada.genres.map((g) => g.trim()).filter((g) => g.length > 0),
    );
    for (const genero of generosUnicosDaObra) {
      contagemGeneros.set(genero, (contagemGeneros.get(genero) ?? 0) + 1);
    }
  }

  const generos: GeneroReprise[] = [...contagemGeneros.entries()]
    .map(([nome, total]) => ({ nome, total }))
    .sort((a, b) => {
      if (a.total !== b.total) {
        return b.total - a.total;
      }
      return a.nome.localeCompare(b.nome, 'pt-BR');
    });

  const temDiasEmLote = detectarDiasEmLote(entradas, periodo).length > 0;

  const base: Omit<DadosReprise, 'cenas'> = {
    tipo: periodo.tipo,
    inicio: periodo.inicio,
    fim: periodo.fim,
    totalRegistros: entradasContagem.length,
    temMinimo: entradasContagem.length >= MINIMO_TITULOS_REPRISE[periodo.tipo],
    filmes: entradasFilmes.length,
    primeiroFilme,
    capasFilmes,
    series: gruposSeries.size,
    temporadas: totalTemporadas,
    destaquesSeries,
    tempo,
    melhor,
    top5,
    meses,
    generos,
    temDiasEmLote,
  };

  return {
    ...base,
    cenas: montarCenasReprise(base),
  };
}
