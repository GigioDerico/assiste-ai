/** Onde a pessoa parou numa série. */
export interface Ponto {
  temporada: number;
  episodio: number;
}

export interface TemporadaEpisodios {
  seasonNumber: number;
  /** 0 quando o TMDB não informa. */
  episodeCount: number;
}

const DIAS_PARA_PARADO = 7;
const MS_POR_DIA = 24 * 60 * 60 * 1000;

function proximaTemporadaDisponivel(
  temporadas: readonly TemporadaEpisodios[],
  temporadaAtual: number,
): TemporadaEpisodios | null {
  let proxima: TemporadaEpisodios | null = null;
  for (const t of temporadas) {
    if (t.seasonNumber > temporadaAtual) {
      if (!proxima || t.seasonNumber < proxima.seasonNumber) {
        proxima = t;
      }
    }
  }
  return proxima;
}

/** Informa se o ponto já está no último episódio conhecido da última temporada da série. */
export function estaNoUltimoEpisodio(
  temporadas: readonly TemporadaEpisodios[],
  atual: Ponto,
): boolean {
  const total = temporadas.find((t) => t.seasonNumber === atual.temporada)?.episodeCount;
  if (!total || total <= 0 || atual.episodio < total) {
    return false;
  }
  return proximaTemporadaDisponivel(temporadas, atual.temporada) === null;
}

/**
 * Avança um episódio respeitando o total de episódios de cada temporada:
 * no último da temporada aponta para a seguinte se existir, e trava no último da série.
 */
export function avancarEpisodio(
  temporadas: readonly TemporadaEpisodios[],
  atual: Ponto,
): { ponto: Ponto; temporadaAcabou: boolean; noLimite: boolean } {
  const total = temporadas.find((t) => t.seasonNumber === atual.temporada)?.episodeCount;
  const temporadaAcabou = Boolean(total && total > 0) && atual.episodio >= (total ?? 0);
  const proxima = proximaTemporadaDisponivel(temporadas, atual.temporada);

  if (temporadaAcabou && proxima) {
    return {
      ponto: { temporada: proxima.seasonNumber, episodio: 1 },
      temporadaAcabou: true,
      noLimite: false,
    };
  }

  if (temporadaAcabou && total) {
    return {
      ponto: { temporada: atual.temporada, episodio: total },
      temporadaAcabou: true,
      noLimite: true,
    };
  }

  return {
    ponto: { temporada: atual.temporada, episodio: atual.episodio + 1 },
    temporadaAcabou: false,
    noLimite: false,
  };
}

/** Episódio que a folha sugere: o seguinte ao último marcado, ou T1 E1. */
export function proximoEpisodio(
  temporadas: readonly TemporadaEpisodios[],
  atual: Ponto | null,
): Ponto {
  return atual ? avancarEpisodio(temporadas, atual).ponto : { temporada: 1, episodio: 1 };
}

/** Dias sem mudança, ou `null` enquanto não conta como parado. */
export function diasParado(updatedAt: string, agora: Date): number | null {
  const dias = Math.floor((agora.getTime() - Date.parse(updatedAt)) / MS_POR_DIA);
  return dias >= DIAS_PARA_PARADO ? dias : null;
}

export function rotuloEpisodio(temporada: number, episodio: number): string {
  return `T${temporada} E${episodio}`;
}

/** "agora", "há 5 min", "há 2 h", "ontem", "há 3 dias". Data no futuro conta como agora. */
export function tempoRelativo(updatedAt: string, agora: Date): string {
  const minutos = Math.floor((agora.getTime() - Date.parse(updatedAt)) / 60000);
  if (minutos < 1) {
    return 'agora';
  }
  if (minutos < 60) {
    return `há ${minutos} min`;
  }
  const horas = Math.floor(minutos / 60);
  if (horas < 24) {
    return `há ${horas} h`;
  }
  const dias = Math.floor(horas / 24);
  return dias === 1 ? 'ontem' : `há ${dias} dias`;
}
