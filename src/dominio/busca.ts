export type FiltroBusca = 'all' | 'movie' | 'tv' | 'person';

export interface ItemBusca {
  kind: 'movie' | 'tv' | 'person';
  id: number;
  title: string;
  year: number | null;
  posterOrProfilePath: string | null;
  genresOrKnownFor: string[];
  knownForDepartment?: string;
  tmdbVoteAverage?: number | null;
  imdbRating?: number | null;
  assisteAiRating?: number | null;
  assisteAiVotes?: number | null;
}

export interface RespostaBuscaTmdb {
  results: ItemBusca[];
  page: number;
  totalPages: number;
  isMock?: boolean;
}

const TAMANHO_MINIMO_TERMO = 2;
const LIMITE_ITENS_SUBTITULO = 2;

const ROTULOS_TIPO_MIDIA: Record<'movie' | 'tv', string> = {
  movie: 'Filme',
  tv: 'Série',
};

/** Indica se o termo de busca possui ao menos 2 caracteres úteis. */
export function termoBuscaValido(termo: string): boolean {
  return termo.trim().length >= TAMANHO_MINIMO_TERMO;
}

/** Filtra resultados da busca pelo tipo selecionado, mantendo todos quando `all`. */
export function filtrarResultadosBusca(
  itens: ItemBusca[],
  filtro: FiltroBusca,
): ItemBusca[] {
  if (filtro === 'all') {
    return itens;
  }

  return itens.filter((item) => item.kind === filtro);
}

/** Formata o subtítulo compacto exibido abaixo do título nos resultados da busca. */
export function formatarSubtituloBusca(item: ItemBusca): string {
  const extras = item.genresOrKnownFor
    .map((entrada) => entrada.trim())
    .filter((entrada) => entrada.length > 0)
    .slice(0, LIMITE_ITENS_SUBTITULO)
    .join(', ');

  if (item.kind === 'person') {
    const departamento = item.knownForDepartment?.trim() || 'Pessoa';
    return [departamento, extras].filter(Boolean).join(' · ');
  }

  const rotulo = ROTULOS_TIPO_MIDIA[item.kind];
  const ano =
    typeof item.year === 'number' && Number.isFinite(item.year)
      ? String(item.year)
      : '';

  return [rotulo, ano, extras].filter(Boolean).join(' · ');
}
