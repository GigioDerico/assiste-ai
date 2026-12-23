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

/** Avança um episódio; no último da temporada aponta a seguinte, se existir. */
export function avancarEpisodio(
  temporadas: readonly TemporadaEpisodios[],
  atual: Ponto,
): { ponto: Ponto; temporadaAcabou: boolean } {
  const total = temporadas.find((t) => t.seasonNumber === atual.temporada)?.episodeCount;
  const temporadaAcabou = Boolean(total) && atual.episodio === total;
  const temSeguinte = temporadas.some((t) => t.seasonNumber === atual.temporada + 1);
  const ponto =
    temporadaAcabou && temSeguinte
      ? { temporada: atual.temporada + 1, episodio: 1 }
      : { temporada: atual.temporada, episodio: atual.episodio + 1 };

  return { ponto, temporadaAcabou };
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
