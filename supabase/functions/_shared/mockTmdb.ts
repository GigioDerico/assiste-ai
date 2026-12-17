export type SearchFilter = 'all' | 'movie' | 'tv' | 'person';

export type SearchItem = {
  kind: 'movie' | 'tv' | 'person';
  id: number;
  title: string;
  year: number | null;
  posterOrProfilePath: string | null;
  genresOrKnownFor: string[];
  knownForDepartment?: string;
};

export type SearchResponse = {
  results: SearchItem[];
  page: number;
  totalPages: number;
  isMock?: boolean;
};

type FixtureBusca = {
  item: SearchItem;
  keywords: string[];
};

const FIXTURES_BUSCA: FixtureBusca[] = [
  {
    item: {
      kind: 'person',
      id: 2037,
      title: 'Cillian Murphy',
      year: null,
      posterOrProfilePath: null,
      knownForDepartment: 'Ator',
      genresOrKnownFor: ['Oppenheimer', 'Peaky Blinders'],
    },
    keywords: ['cillian', 'murphy', 'cillian murphy', 'ator'],
  },
  {
    item: {
      kind: 'movie',
      id: 872585,
      title: 'Oppenheimer',
      year: 2023,
      posterOrProfilePath: null,
      genresOrKnownFor: ['Drama', 'História'],
    },
    keywords: ['oppenheimer', 'cillian', 'cillian murphy', 'christopher nolan', 'nolan'],
  },
  {
    item: {
      kind: 'tv',
      id: 60574,
      title: 'Peaky Blinders',
      year: 2013,
      posterOrProfilePath: null,
      genresOrKnownFor: ['Crime', 'Drama'],
    },
    keywords: ['peaky', 'peaky blinders', 'cillian', 'cillian murphy', 'thomas shelby'],
  },
  {
    item: {
      kind: 'movie',
      id: 1219685,
      title: 'Pequenas Coisas Como Estas',
      year: 2024,
      posterOrProfilePath: null,
      genresOrKnownFor: ['Drama'],
    },
    keywords: ['pequenas coisas', 'small things like these', 'cillian', 'cillian murphy'],
  },
  {
    item: {
      kind: 'movie',
      id: 170,
      title: 'Extermínio',
      year: 2002,
      posterOrProfilePath: null,
      genresOrKnownFor: ['Terror'],
    },
    keywords: ['exterminio', '28 days later', 'cillian', 'cillian murphy'],
  },
  {
    item: {
      kind: 'movie',
      id: 27205,
      title: 'A Origem',
      year: 2010,
      posterOrProfilePath: null,
      genresOrKnownFor: ['Ficção científica', 'Ação'],
    },
    keywords: ['a origem', 'origem', 'inception', 'nolan'],
  },
  {
    item: {
      kind: 'movie',
      id: 272,
      title: 'Batman Begins',
      year: 2005,
      posterOrProfilePath: null,
      genresOrKnownFor: ['Ação', 'Drama'],
    },
    keywords: ['batman', 'batman begins', 'nolan'],
  },
  {
    item: {
      kind: 'tv',
      id: 95396,
      title: 'Ruptura',
      year: 2022,
      posterOrProfilePath: null,
      genresOrKnownFor: ['Drama', 'Mistério'],
    },
    keywords: ['ruptura', 'severance'],
  },
  {
    item: {
      kind: 'movie',
      id: 693134,
      title: 'Duna: Parte Dois',
      year: 2024,
      posterOrProfilePath: null,
      genresOrKnownFor: ['Ficção científica', 'Aventura'],
    },
    keywords: ['duna', 'dune', 'duna parte dois', 'dune part two'],
  },
];

function normalizarTexto(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Executa busca em fixtures locais alinhadas ao protótipo quando `TMDB_READ_TOKEN`
 * não está configurado e `ALLOW_MOCK_FALLBACK=true`.
 */
export function buscarMockTmdb(
  query: string,
  filter: SearchFilter = 'all',
  page = 1,
): SearchResponse {
  const termo = normalizarTexto(query);
  const resultados = FIXTURES_BUSCA.filter(({ item, keywords }) => {
    if (filter !== 'all' && item.kind !== filter) {
      return false;
    }
    const tituloNormalizado = normalizarTexto(item.title);
    if (tituloNormalizado.includes(termo)) {
      return true;
    }
    return keywords.some((kw) => normalizarTexto(kw).includes(termo));
  }).map(({ item }) => ({
    ...item,
    genresOrKnownFor: [...item.genresOrKnownFor],
  }));

  const paginaSegura = page >= 1 ? page : 1;
  return {
    results: paginaSegura === 1 ? resultados : [],
    page: paginaSegura,
    totalPages: 1,
    isMock: true,
  };
}
