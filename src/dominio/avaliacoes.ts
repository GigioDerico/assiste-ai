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
  scoreStory?: number | null;
  scoreActing?: number | null;
  scoreAudiovisual?: number | null;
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

/** Formata data ISO (`AAAA-MM-DD`) no padrão brasileiro (`DD/MM/AAAA`). */
export function formatarIsoParaBr(dataIso: string): string {
  const partes = parseDataIso(dataIso);
  if (!partes) {
    return '';
  }
  const dia = String(partes.dia).padStart(2, '0');
  const mes = String(partes.mes).padStart(2, '0');
  return `${dia}/${mes}/${partes.ano}`;
}

/** Converte data no padrão brasileiro (`DD/MM/AAAA`) para ISO (`AAAA-MM-DD`) se válida no calendário. */
export function parseBrParaIso(dataBr: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dataBr.trim());
  if (!match) {
    return null;
  }

  const iso = `${match[3]}-${match[2]}-${match[1]}`;
  return parseDataIso(iso) ? iso : null;
}

/** Aplica máscara progressiva `DD/MM/AAAA` enquanto o usuário digita uma data. */
export function aplicarMascaraDataBr(valor: string): string {
  const digitos = valor.replace(/\D/g, '').slice(0, 8);
  if (digitos.length <= 2) {
    return digitos;
  }
  if (digitos.length <= 4) {
    return `${digitos.slice(0, 2)}/${digitos.slice(2)}`;
  }
  return `${digitos.slice(0, 2)}/${digitos.slice(2, 4)}/${digitos.slice(4)}`;
}

function detalheNotaValido(valor: number | null | undefined): boolean {
  if (valor === undefined || valor === null) {
    return true;
  }
  return Number.isInteger(valor) && valor >= 1 && valor <= 5;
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

  if (
    !detalheNotaValido(entrada.scoreStory) ||
    !detalheNotaValido(entrada.scoreActing) ||
    !detalheNotaValido(entrada.scoreAudiovisual)
  ) {
    return {
      ok: false,
      erro: 'As notas de detalhe devem ser de 1 a 5 estrelas.',
    };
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
      erro: 'Informe uma data válida no formato DD/MM/AAAA (não futura).',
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
