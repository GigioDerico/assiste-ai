/** Registro de `watch_entries` enriquecido com metadados do catálogo em `titles`. */
export interface RegistroAssistidoComTitulo {
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  title: string;
  year: number | null;
  posterPath: string | null;
  seasonNumber: number | null;
  score: number | null;
  watchedOn: string;
  updatedAt: string;
}

/** Item único consolidado por obra para exibição na aba Assistidos (L2). */
export interface ItemListaAssistido {
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  title: string;
  year: number | null;
  posterPath: string | null;
  score: number | null;
  temporadaNota: number | null;
  rotuloNota: string;
  watchedOn: string;
}

/** Item salvo na lista Quero assistir (L3). */
export interface ItemQueroAssistir {
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  title: string;
  year: number | null;
  posterPath: string | null;
  seasonCount: number | null;
  addedAt: string;
}

/** Resumo de assistência ou watchlist por obra para consulta rápida na Busca e Filmografia. */
export interface EstadoTituloResumo {
  assistido: boolean;
  score: number | null;
  temporadaNota: number | null;
  naLista: boolean;
}

/** Mapa indexado por `chaveTitulo(mediaType, tmdbId)`. */
export type MapaEstadosUsuario = ReadonlyMap<string, EstadoTituloResumo>;

/** Gera chave única estável `(mediaType, tmdbId)`. */
export function chaveTitulo(mediaType: 'movie' | 'tv', tmdbId: number): string {
  return `${mediaType}:${tmdbId}`;
}

function compararDatasDesc(a: string, b: string): number {
  if (a === b) {
    return 0;
  }
  return b.localeCompare(a);
}

/**
 * Consolida múltiplos registros de `watch_entries` (série inteira e/ou temporadas) em uma única entrada por obra,
 * calcula o total assistido e a média aritmética apenas das notas numéricas válidas.
 */
export function consolidarAssistidos(registros: readonly RegistroAssistidoComTitulo[]): {
  itens: ItemListaAssistido[];
  total: number;
  mediaNotas: number | null;
} {
  const grupos = new Map<string, RegistroAssistidoComTitulo[]>();

  for (const registro of registros) {
    const chave = chaveTitulo(registro.mediaType, registro.tmdbId);
    const lista = grupos.get(chave);
    if (lista) {
      lista.push(registro);
    } else {
      grupos.set(chave, [registro]);
    }
  }

  const itens: ItemListaAssistido[] = [];

  for (const grupo of grupos.values()) {
    const base = grupo[0];
    const registroInteiro = grupo.find((r) => r.seasonNumber === null) ?? null;

    const dataMaisRecente =
      [...grupo].map((r) => r.watchedOn).sort(compararDatasDesc)[0] ?? base.watchedOn;

    if (registroInteiro) {
      const score = registroInteiro.score;
      itens.push({
        mediaType: base.mediaType,
        tmdbId: base.tmdbId,
        title: base.title,
        year: base.year,
        posterPath: base.posterPath,
        score,
        temporadaNota: null,
        rotuloNota: score !== null ? String(score) : '–',
        watchedOn: dataMaisRecente,
      });
      continue;
    }

    const temporadasOrdenadas = [...grupo].sort((a, b) => {
      const temNotaA = a.score !== null ? 1 : 0;
      const temNotaB = b.score !== null ? 1 : 0;
      if (temNotaA !== temNotaB) {
        return temNotaB - temNotaA;
      }

      const diffData = compararDatasDesc(a.watchedOn, b.watchedOn);
      if (diffData !== 0) {
        return diffData;
      }

      return (b.seasonNumber ?? 0) - (a.seasonNumber ?? 0);
    });

    const escolhida = temporadasOrdenadas[0];
    const temporadaNota = escolhida.seasonNumber;
    const score = escolhida.score;
    const rotuloNota =
      score !== null && temporadaNota !== null
        ? `T${temporadaNota} · nota ${score}`
        : score !== null
          ? String(score)
          : '–';

    itens.push({
      mediaType: base.mediaType,
      tmdbId: base.tmdbId,
      title: base.title,
      year: base.year,
      posterPath: base.posterPath,
      score,
      temporadaNota,
      rotuloNota,
      watchedOn: dataMaisRecente,
    });
  }

  itens.sort((a, b) => {
    const diffData = compararDatasDesc(a.watchedOn, b.watchedOn);
    if (diffData !== 0) {
      return diffData;
    }
    return a.title.localeCompare(b.title, 'pt-BR');
  });

  const notasNumericas = itens
    .map((item) => item.score)
    .filter((nota): nota is number => typeof nota === 'number' && Number.isFinite(nota));

  const mediaNotas =
    notasNumericas.length > 0
      ? Math.round(
          (notasNumericas.reduce((soma, n) => soma + n, 0) / notasNumericas.length) * 10,
        ) / 10
      : null;

  return {
    itens,
    total: itens.length,
    mediaNotas,
  };
}

/** Constrói um mapa rápido de estados do usuário para Busca (`B3`) e Filmografia (`P3`). */
export function criarMapaEstadosUsuario(
  assistidos: readonly ItemListaAssistido[],
  watchlistChaves: readonly { mediaType: 'movie' | 'tv'; tmdbId: number }[],
): MapaEstadosUsuario {
  const mapa = new Map<string, EstadoTituloResumo>();

  for (const item of assistidos) {
    mapa.set(chaveTitulo(item.mediaType, item.tmdbId), {
      assistido: true,
      score: item.score,
      temporadaNota: item.temporadaNota,
      naLista: false,
    });
  }

  for (const itemLista of watchlistChaves) {
    const chave = chaveTitulo(itemLista.mediaType, itemLista.tmdbId);
    const existente = mapa.get(chave);
    if (existente) {
      mapa.set(chave, { ...existente, naLista: true });
    } else {
      mapa.set(chave, {
        assistido: false,
        score: null,
        temporadaNota: null,
        naLista: true,
      });
    }
  }

  return mapa;
}

/** Resolve o texto de estado do usuário para os cartões da tela de Busca (`B3`). */
export function resolverEstadoTitulo(
  mediaType: 'movie' | 'tv' | 'person',
  tmdbId: number,
  mapaEstados: MapaEstadosUsuario,
): string | null {
  if (mediaType === 'person') {
    return null;
  }

  const estado = mapaEstados.get(chaveTitulo(mediaType, tmdbId));
  if (!estado) {
    return null;
  }

  if (estado.assistido) {
    if (estado.score !== null && estado.temporadaNota !== null) {
      return `Assistido · T${estado.temporadaNota} nota ${estado.score}`;
    }
    if (estado.score !== null) {
      return `Assistido · sua nota ${estado.score}`;
    }
    return 'Assistido';
  }

  if (estado.naLista) {
    return 'Em Próximas atrações';
  }

  return null;
}

/** Resolve o texto curto de estado do usuário para a coluna "Você" da Filmografia (`P3`). */
export function resolverEstadoFilmografia(
  mediaType: 'movie' | 'tv',
  tmdbId: number,
  mapaEstados: MapaEstadosUsuario,
): string | null {
  const estado = mapaEstados.get(chaveTitulo(mediaType, tmdbId));
  if (!estado) {
    return null;
  }

  if (estado.assistido) {
    if (estado.score !== null && estado.temporadaNota !== null) {
      return `T${estado.temporadaNota} · nota ${estado.score}`;
    }
    if (estado.score !== null) {
      return `Sua nota ${estado.score}`;
    }
    return 'Assistido';
  }

  if (estado.naLista) {
    return 'Quero assistir';
  }

  return null;
}

/** Aparência do ingresso: `normal`, já visto (parado) ou visto recém-marcado (animando). */
export type EstadoIngresso = 'normal' | 'visto' | 'visto_animando';

/** Resolve o estado do ingresso; a animação só vale no momento em que a pessoa marca. */
export function estadoIngresso(p: {
  assistido: boolean;
  temNota: boolean;
  acabouDeMarcar: boolean;
}): EstadoIngresso {
  if (!p.assistido) {
    return 'normal';
  }
  return p.acabouDeMarcar ? 'visto_animando' : 'visto';
}
