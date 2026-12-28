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
