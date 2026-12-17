/** Períodos aceitos pelo ranking de selos na tela Em cartaz. */
export type PeriodoRanking = 'semana' | 'mes' | 'ano' | 'sempre';

/** Tipo de alvo permitido para o Selo Assiste Aí. */
export type TipoSelo = 'filme' | 'temporada';

/** Pessoa que recomendou um título ou temporada com o Selo Assiste Aí. */
export interface RecomendadorSelo {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
}

/** Linha consolidada retornada pela RPC `ranking_selos`. */
export interface ItemRankingSelo {
  tipo: TipoSelo;
  tmdbId: number;
  temporada: number | null;
  total: number;
  ultimoSelo: string;
  quem: RecomendadorSelo[];
  title: string | null;
  year: number | null;
  posterPath: string | null;
}

/** Resumo de selos para um filme (`temporada = null`) ou para uma temporada específica. */
export interface ResumoSelosAlvo {
  temporada: number | null;
  total: number;
  meuSelo: boolean;
  recomendadores: RecomendadorSelo[];
}

const MESES_CURTOS = [
  'jan.',
  'fev.',
  'mar.',
  'abr.',
  'mai.',
  'jun.',
  'jul.',
  'ago.',
  'set.',
  'out.',
  'nov.',
  'dez.',
] as const;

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

export const ABAS_PERIODO_RANKING: ReadonlyArray<{
  id: PeriodoRanking;
  rotulo: string;
}> = [
  { id: 'semana', rotulo: 'Semana' },
  { id: 'mes', rotulo: 'Mês' },
  { id: 'ano', rotulo: 'Ano' },
  { id: 'sempre', rotulo: 'Sempre' },
];

interface DataCalendario {
  ano: number;
  mes: number;
  dia: number;
}

/** Converte `Date` para ano/mês/dia no fuso horário de São Paulo (`America/Sao_Paulo`). */
function dataEmSaoPaulo(data: Date): DataCalendario {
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

function inicioSemanaEmSaoPaulo(hoje: DataCalendario): DataCalendario {
  const utc = new Date(Date.UTC(hoje.ano, hoje.mes - 1, hoje.dia));
  const diaSemana = utc.getUTCDay(); // 0 = dom, 1 = seg, ...
  const diasDesdeSegunda = (diaSemana + 6) % 7;
  utc.setUTCDate(utc.getUTCDate() - diasDesdeSegunda);
  return {
    ano: utc.getUTCFullYear(),
    mes: utc.getUTCMonth() + 1,
    dia: utc.getUTCDate(),
  };
}

function diferencaDias(a: DataCalendario, b: DataCalendario): number {
  const utcA = Date.UTC(a.ano, a.mes - 1, a.dia);
  const utcB = Date.UTC(b.ano, b.mes - 1, b.dia);
  return Math.round((utcA - utcB) / (24 * 60 * 60 * 1000));
}

/** Explica o intervalo de datas considerado na aba selecionada do Em cartaz. */
export function descreverPeriodoRanking(
  periodo: PeriodoRanking,
  referencia: Date = new Date(),
): string {
  const hoje = dataEmSaoPaulo(referencia);

  if (periodo === 'semana') {
    const segunda = inicioSemanaEmSaoPaulo(hoje);
    const mesCurto = MESES_CURTOS[segunda.mes - 1] ?? '';
    return `Selos dados de segunda, ${segunda.dia} de ${mesCurto}, até hoje.`;
  }

  if (periodo === 'mes') {
    const mesCompleto = MESES_COMPLETOS[hoje.mes - 1] ?? '';
    return `Selos dados em ${mesCompleto} de ${hoje.ano}.`;
  }

  if (periodo === 'ano') {
    return `Selos dados em ${hoje.ano}.`;
  }

  return 'Todos os selos desde o começo do app.';
}

/** Formata a data do último selo para o canhoto direito do ranking ("último hoje", "último ontem", "último em 2 de dez."). */
export function formatarUltimoSelo(
  iso: string,
  referencia: Date = new Date(),
): string {
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) {
    return '';
  }

  const hoje = dataEmSaoPaulo(referencia);
  const diaSelo = dataEmSaoPaulo(data);
  const diff = diferencaDias(hoje, diaSelo);

  if (diff <= 0) {
    return 'último hoje';
  }
  if (diff === 1) {
    return 'último ontem';
  }

  const mesCurto = MESES_CURTOS[diaSelo.mes - 1] ?? '';
  return `último em ${diaSelo.dia} de ${mesCurto}`;
}

/** Ordena recomendadores colocando o usuário logado primeiro e preservando os demais na ordem recebida. */
export function ordenarRecomendadores(
  lista: readonly RecomendadorSelo[],
  meuUserId: string | null | undefined,
): RecomendadorSelo[] {
  if (!meuUserId) {
    return [...lista];
  }
  const proprio: RecomendadorSelo[] = [];
  const outros: RecomendadorSelo[] = [];
  for (const item of lista) {
    if (item.userId === meuUserId) {
      proprio.push(item);
    } else {
      outros.push(item);
    }
  }
  return [...proprio, ...outros];
}

/** Gera o texto legível de quem recomendou ("Você", "Você e Ana", "Ana, Beto e mais 2"). */
export function formatarNomesRecomendadores(
  lista: readonly RecomendadorSelo[],
  meuUserId: string | null | undefined,
): string {
  if (lista.length === 0) {
    return '';
  }

  const ordenada = ordenarRecomendadores(lista, meuUserId);
  const nomes = ordenada.map((item) =>
    meuUserId && item.userId === meuUserId ? 'Você' : item.displayName,
  );

  if (nomes.length === 1) {
    return nomes[0];
  }
  if (nomes.length === 2) {
    return `${nomes[0]} e ${nomes[1]}`;
  }
  if (nomes.length === 3) {
    return `${nomes[0]}, ${nomes[1]} e ${nomes[2]}`;
  }

  const restantes = nomes.length - 2;
  return `${nomes[0]}, ${nomes[1]} e mais ${restantes}`;
}

/** Gera o texto de contagem de selos dentro de uma temporada na página da série. */
export function formatarContagemSelosTemporada(
  total: number,
  meuSelo: boolean,
): string {
  if (total <= 0) {
    return '';
  }
  if (total === 1) {
    return meuSelo ? '1 selo (seu)' : '1 selo';
  }
  return meuSelo ? `${total} selos, um é seu` : `${total} selos`;
}

/** Formata a contagem principal de selos na faixa do filme ("1 selo Assiste Aí", "3 selos Assiste Aí"). */
export function formatarTotalSelosTitulo(total: number): string {
  if (total <= 0) {
    return 'Seja o primeiro a dar o selo Assiste Aí';
  }
  if (total === 1) {
    return '1 selo Assiste Aí';
  }
  return `${total} selos Assiste Aí`;
}
