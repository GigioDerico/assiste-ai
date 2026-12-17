function ehNumeroValido(valor: number | null): valor is number {
  return valor !== null && Number.isFinite(valor);
}

/** Formata nota decimal com uma casa e vírgula (ex.: `8,3`) ou `–` quando ausente. */
export function formatarNotaDecimal(valor: number | null): string {
  if (!ehNumeroValido(valor)) {
    return '–';
  }
  return valor.toFixed(1).replace('.', ',');
}

/** Formata contagem de votos do IMDb de forma compacta em português. */
export function formatarVotosImdb(votos: number | null): string {
  if (!ehNumeroValido(votos) || votos <= 0) {
    return 'sem votos';
  }
  if (votos >= 1_000_000) {
    const milhoes = (votos / 1_000_000).toFixed(1).replace('.', ',').replace(/,0$/, '');
    return `${milhoes} mi votos`;
  }
  if (votos >= 1_000) {
    const milhares = Math.round(votos / 1_000);
    return `${milhares} mil votos`;
  }
  const arredondado = Math.round(votos);
  return arredondado === 1 ? '1 voto' : `${arredondado} votos`;
}

/** Formata duração em minutos para `XhYY` ou `X min`, ou string vazia quando ausente. */
export function formatarDuracao(minutos: number | null): string {
  if (!ehNumeroValido(minutos) || minutos <= 0) {
    return '';
  }
  const total = Math.round(minutos);
  if (total < 60) {
    return `${total} min`;
  }
  const horas = Math.floor(total / 60);
  const resto = total % 60;
  return `${horas}h${String(resto).padStart(2, '0')}`;
}

/** Formata período de exibição e quantidade de temporadas de uma série. */
export function formatarAnosSerie(
  anoInicio: number | null,
  anoFim: number | null,
  totalTemporadas: number | null,
): string {
  const partes: string[] = [];

  if (ehNumeroValido(anoInicio) && ehNumeroValido(anoFim)) {
    partes.push(anoInicio === anoFim ? `${anoInicio}` : `${anoInicio} a ${anoFim}`);
  } else if (ehNumeroValido(anoInicio)) {
    partes.push(`${anoInicio}`);
  } else if (ehNumeroValido(anoFim)) {
    partes.push(`${anoFim}`);
  }

  if (ehNumeroValido(totalTemporadas) && totalTemporadas > 0) {
    const qtd = Math.round(totalTemporadas);
    partes.push(qtd === 1 ? '1 temporada' : `${qtd} temporadas`);
  }

  return partes.join(' · ');
}

/** Formata porcentagem inteira (ex.: `93%`) ou `–` quando ausente. */
export function formatarPorcentagem(valor: number | null): string {
  if (!ehNumeroValido(valor)) {
    return '–';
  }
  return `${Math.round(valor)}%`;
}

/** Formata nota inteira (ex.: `90`) ou `–` quando ausente. */
export function formatarInteiroNota(valor: number | null): string {
  if (!ehNumeroValido(valor)) {
    return '–';
  }
  return `${Math.round(valor)}`;
}
