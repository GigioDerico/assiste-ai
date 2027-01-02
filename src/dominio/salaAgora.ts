/** Limite em horas para considerar que a pessoa ainda está assistindo (vs. no intervalo). */
export const HORAS_ASSISTINDO_AGORA = 3;

const MS_ASSISTINDO_AGORA = HORAS_ASSISTINDO_AGORA * 60 * 60 * 1000;

/** Quantidade de ingressos exibidos diretamente na tela principal do Cineclube. */
export const LIMITE_CARDS_NA_SALA = 6;

interface ItemDaSala {
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  grupo: string | null;
}

interface GrupoDaSala {
  nome: string;
  aprovado: boolean;
  souMembro: boolean;
  mediaType: 'movie' | 'tv' | null;
  tmdbId: number | null;
}

/**
 * Verdadeiro quando a marcação foi feita nas últimas 3 horas (ou levemente no futuro).
 * Acima disso, a pessoa entra em "No intervalo" até completar 7 dias.
 */
export function estaAssistindoAgora(updatedAt: string, agora: Date): boolean {
  const marcadoMs = Date.parse(updatedAt);
  if (!Number.isFinite(marcadoMs)) {
    return false;
  }
  return agora.getTime() - marcadoMs <= MS_ASSISTINDO_AGORA;
}

/** Separa os itens de "Na sala" em Assistindo (≤ 3h) e No intervalo (> 3h), preservando a ordem. */
export function separarNaSala<T extends { updatedAt: string }>(
  itens: readonly T[],
  agora: Date,
): { assistindo: T[]; noIntervalo: T[] } {
  const assistindo: T[] = [];
  const noIntervalo: T[] = [];

  for (const item of itens) {
    if (estaAssistindoAgora(item.updatedAt, agora)) {
      assistindo.push(item);
    } else {
      noIntervalo.push(item);
    }
  }

  return { assistindo, noIntervalo };
}

/**
 * Só o que tem grupo sobre o próprio título. O feed do banco traz tudo o que a pessoa
 * assiste e cita um grupo em comum, que pode ser sobre outro título.
 */
export function soDosMeusGrupos<T extends ItemDaSala>(
  itens: T[],
  grupos: GrupoDaSala[],
): T[] {
  return itens.filter((item) =>
    grupos.some(
      (g) =>
        g.aprovado &&
        g.souMembro &&
        g.nome === item.grupo &&
        g.mediaType === item.mediaType &&
        g.tmdbId === item.tmdbId,
    ),
  );
}
