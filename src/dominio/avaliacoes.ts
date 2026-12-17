/** Limite máximo de caracteres para comentários pessoais (compatível com o CHECK do Postgres). */
export const MAX_COMENTARIO_CARACTERES = 5000;

const MESES_CURTOS_PT_BR = [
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

/** Parâmetros validados ao salvar uma avaliação em `watch_entries`. */
export interface EntradaNota {
  nota: number | null;
  comentario: string;
  dataIso: string;
  mediaType: 'movie' | 'tv';
  temporada: number | null;
}

/** Resultado discriminado da validação de entrada de nota. */
export type ResultadoValidacaoNota =
  | { ok: true }
  | { ok: false; erro: string };

/** Retorna a data local de hoje formatada como `YYYY-MM-DD`. */
export function dataHojeIso(agora: Date = new Date()): string {
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

function parseDataIso(
  dataIso: string,
): { ano: number; mes: number; dia: number } | null {
  const correspondencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dataIso.trim());
  if (!correspondencia) {
    return null;
  }

  const ano = Number.parseInt(correspondencia[1], 10);
  const mes = Number.parseInt(correspondencia[2], 10);
  const dia = Number.parseInt(correspondencia[3], 10);

  if (ano < 1888 || mes < 1 || mes > 12 || dia < 1 || dia > 31) {
    return null;
  }

  const verificacao = new Date(Date.UTC(ano, mes - 1, dia));
  if (
    verificacao.getUTCFullYear() !== ano ||
    verificacao.getUTCMonth() !== mes - 1 ||
    verificacao.getUTCDate() !== dia
  ) {
    return null;
  }

  return { ano, mes, dia };
}

/** Valida se a data está no formato `YYYY-MM-DD`, é válida no calendário e não é futura. */
export function validarDataIso(
  dataIso: string,
  hojeIso: string = dataHojeIso(),
): boolean {
  const limpa = dataIso.trim();
  if (!parseDataIso(limpa)) {
    return false;
  }
  return limpa <= hojeIso;
}

/** Valida nota inteira (1..10), comentário (<= 5.000 chars), data e alvo filme/série/temporada. */
export function validarEntradaNota(entrada: EntradaNota): ResultadoValidacaoNota {
  if (
    typeof entrada.nota !== 'number' ||
    !Number.isInteger(entrada.nota) ||
    entrada.nota < 1 ||
    entrada.nota > 10
  ) {
    return { ok: false, erro: 'Escolha uma nota de 1 a 10.' };
  }

  if (entrada.comentario.trim().length > MAX_COMENTARIO_CARACTERES) {
    return {
      ok: false,
      erro: 'O comentário deve ter no máximo 5.000 caracteres.',
    };
  }

  if (entrada.mediaType === 'movie' && entrada.temporada !== null) {
    return { ok: false, erro: 'Temporada não se aplica a filmes.' };
  }

  if (
    entrada.temporada !== null &&
    (!Number.isInteger(entrada.temporada) || entrada.temporada < 1)
  ) {
    return { ok: false, erro: 'Selecione uma temporada válida.' };
  }

  if (!validarDataIso(entrada.dataIso)) {
    return {
      ok: false,
      erro: 'Informe uma data válida no formato AAAA-MM-DD (não futura).',
    };
  }

  return { ok: true };
}

/** Formata data ISO curta para exibição em português (ex.: `'hoje'` ou `'16 de dez.'`). */
export function formatarDataCurtaPtBr(
  dataIso: string,
  hojeIso: string = dataHojeIso(),
): string {
  const limpa = dataIso.trim();
  if (limpa === hojeIso) {
    return 'hoje';
  }

  const partes = parseDataIso(limpa);
  if (!partes) {
    return dataIso;
  }

  const hojePartes = parseDataIso(hojeIso);
  const mesmoAno = hojePartes ? partes.ano === hojePartes.ano : false;
  const base = `${partes.dia} de ${MESES_CURTOS_PT_BR[partes.mes - 1]}`;

  return mesmoAno ? base : `${base} de ${partes.ano}`;
}
