export type SearchFilter = 'all' | 'movie' | 'tv' | 'person';

export type SearchItem = {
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
};

export type SearchResponse = {
  results: SearchItem[];
  page: number;
  totalPages: number;
  isMock?: boolean;
};

export type ElencoItem = {
  id: number;
  name: string;
  character: string;
  profilePath: string | null;
};

export type TemporadaResumo = {
  seasonNumber: number;
  name: string;
  year: number | null;
  episodeCount: number;
};

export type ResenhaTmdb = {
  id: string;
  author: string;
  rating: number | null;
  content: string;
  createdAt: string;
  needsTranslation: boolean;
};

export type CreditoPessoaTmdb = {
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  title: string;
  year: number | null;
  role: string;
  posterPath: string | null;
  popularity: number;
  voteCount?: number;
  genreIds?: number[];
  order?: number | null;
  episodeCount?: number | null;
  creditType?: 'cast' | 'crew';
};

export type DetalhesPessoaTmdb = {
  id: number;
  name: string;
  department: string;
  birthday: string | null;
  placeOfBirth: string | null;
  profilePath: string | null;
  biography: string;
  biographyNeedsTranslation: boolean;
  credits: CreditoPessoaTmdb[];
  isMock?: boolean;
};

export type ProvedorStreaming = {
  id: number;
  name: string;
  logoPath: string | null;
};

export type OndeAssistirBrasil = {
  link: string | null;
  flatrate: ProvedorStreaming[];
  rent: ProvedorStreaming[];
  buy: ProvedorStreaming[];
  inTheaters?: boolean;
};

export type DetalhesTituloTmdb = {
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  imdbId: string | null;
  title: string;
  year: number | null;
  endYear: number | null;
  runtimeMinutes: number | null;
  seasonCount: number | null;
  directorOrCreator: string | null;
  genres: string[];
  posterPath: string | null;
  backdropPath: string | null;
  tmdbVoteAverage: number | null;
  overview: string;
  overviewNeedsTranslation: boolean;
  cast: ElencoItem[];
  seasons: TemporadaResumo[];
  reviews: ResenhaTmdb[];
  watchProviders?: OndeAssistirBrasil | null;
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

const DETALHES_MOCK_ESPECIFICOS: Record<string, DetalhesTituloTmdb> = {
  'movie:872585': {
    mediaType: 'movie',
    tmdbId: 872585,
    imdbId: 'tt15398776',
    title: 'Oppenheimer',
    year: 2023,
    endYear: null,
    runtimeMinutes: 181,
    seasonCount: null,
    directorOrCreator: 'Christopher Nolan',
    genres: ['Drama', 'História'],
    posterPath: null,
    backdropPath: null,
    tmdbVoteAverage: 8.1,
    overview:
      'A história de J. Robert Oppenheimer, o físico que comandou o Projeto Manhattan e a criação da bomba atômica na Segunda Guerra, e do preço que ele pagou depois.',
    overviewNeedsTranslation: false,
    cast: [
      {
        id: 2037,
        name: 'Cillian Murphy',
        character: 'J. Robert Oppenheimer',
        profilePath: null,
      },
      {
        id: 5081,
        name: 'Emily Blunt',
        character: 'Kitty Oppenheimer',
        profilePath: null,
      },
      {
        id: 1892,
        name: 'Matt Damon',
        character: 'Leslie Groves',
        profilePath: null,
      },
      {
        id: 3223,
        name: 'Robert Downey Jr.',
        character: 'Lewis Strauss',
        profilePath: null,
      },
    ],
    seasons: [],
    reviews: [
      {
        id: 'mock-oppenheimer-1',
        author: 'Resenha de exemplo',
        rating: 9,
        content:
          'Three hours that fly by. Cillian Murphy carries the film, and the final stretch with the hearings gripped me more than the bomb test itself.',
        createdAt: '2024-01-15T12:00:00.000Z',
        needsTranslation: true,
      },
    ],
    watchProviders: {
      link: 'https://www.themoviedb.org/movie/872585-oppenheimer/watch?locale=BR',
      flatrate: [{ id: 119, name: 'Prime Video', logoPath: null }],
      rent: [
        { id: 2, name: 'Apple TV', logoPath: null },
        { id: 3, name: 'Google Play Filmes', logoPath: null },
      ],
      buy: [
        { id: 2, name: 'Apple TV', logoPath: null },
        { id: 3, name: 'Google Play Filmes', logoPath: null },
      ],
    },
    isMock: true,
  },
  'tv:60574': {
    mediaType: 'tv',
    tmdbId: 60574,
    imdbId: 'tt2442560',
    title: 'Peaky Blinders',
    year: 2013,
    endYear: 2022,
    runtimeMinutes: null,
    seasonCount: 6,
    directorOrCreator: 'Steven Knight',
    genres: ['Crime', 'Drama'],
    posterPath: null,
    backdropPath: null,
    tmdbVoteAverage: 8.5,
    overview:
      'Uma família de gângsteres de Birmingham, na Inglaterra, liderada pelo ambicioso Thomas Shelby, logo após a Primeira Guerra Mundial.',
    overviewNeedsTranslation: false,
    cast: [
      {
        id: 2037,
        name: 'Cillian Murphy',
        character: 'Thomas Shelby',
        profilePath: null,
      },
      {
        id: 17142,
        name: 'Paul Anderson',
        character: 'Arthur Shelby',
        profilePath: null,
      },
      {
        id: 15735,
        name: 'Helen McCrory',
        character: 'Polly Gray',
        profilePath: null,
      },
      {
        id: 130041,
        name: 'Sophie Rundle',
        character: 'Ada Shelby',
        profilePath: null,
      },
    ],
    seasons: [
      { seasonNumber: 1, name: 'Temporada 1', year: 2013, episodeCount: 6 },
      { seasonNumber: 2, name: 'Temporada 2', year: 2014, episodeCount: 6 },
      { seasonNumber: 3, name: 'Temporada 3', year: 2016, episodeCount: 6 },
      { seasonNumber: 4, name: 'Temporada 4', year: 2017, episodeCount: 6 },
      { seasonNumber: 5, name: 'Temporada 5', year: 2019, episodeCount: 6 },
      { seasonNumber: 6, name: 'Temporada 6', year: 2022, episodeCount: 6 },
    ],
    reviews: [
      {
        id: 'mock-peaky-1',
        author: 'Resenha de exemplo',
        rating: 9,
        content:
          'Sharp writing, unforgettable atmosphere, and Cillian Murphy commands every scene as Thomas Shelby.',
        createdAt: '2023-11-10T18:30:00.000Z',
        needsTranslation: true,
      },
    ],
    watchProviders: {
      link: 'https://www.themoviedb.org/tv/60574-peaky-blinders/watch?locale=BR',
      flatrate: [{ id: 8, name: 'Netflix', logoPath: null }],
      rent: [],
      buy: [{ id: 2, name: 'Apple TV', logoPath: null }],
    },
    isMock: true,
  },
};

function clonarDetalhesMock(detalhes: DetalhesTituloTmdb): DetalhesTituloTmdb {
  return {
    ...detalhes,
    genres: [...detalhes.genres],
    cast: detalhes.cast.map((c) => ({ ...c })),
    seasons: detalhes.seasons.map((s) => ({ ...s })),
    reviews: detalhes.reviews.map((r) => ({ ...r })),
    watchProviders: detalhes.watchProviders
      ? {
          link: detalhes.watchProviders.link,
          flatrate: detalhes.watchProviders.flatrate.map((p) => ({ ...p })),
          rent: detalhes.watchProviders.rent.map((p) => ({ ...p })),
          buy: detalhes.watchProviders.buy.map((p) => ({ ...p })),
        }
      : null,
  };
}

/**
 * Retorna detalhes completos de um título do catálogo mock para uso quando
 * `TMDB_READ_TOKEN` está ausente e `ALLOW_MOCK_FALLBACK=true`.
 */
export function buscarDetalhesMockTmdb(
  mediaType: 'movie' | 'tv',
  tmdbId: number,
): DetalhesTituloTmdb | null {
  const especifico = DETALHES_MOCK_ESPECIFICOS[`${mediaType}:${tmdbId}`];
  if (especifico) {
    return clonarDetalhesMock(especifico);
  }

  const fixture = FIXTURES_BUSCA.find(
    ({ item }) => item.kind === mediaType && item.id === tmdbId,
  );
  if (!fixture) {
    return null;
  }

  const { item } = fixture;
  const isRuptura = mediaType === 'tv' && tmdbId === 95396;
  const seasons: TemporadaResumo[] =
    mediaType === 'tv'
      ? isRuptura
        ? [
            { seasonNumber: 1, name: 'Temporada 1', year: 2022, episodeCount: 9 },
            { seasonNumber: 2, name: 'Temporada 2', year: 2025, episodeCount: 10 },
          ]
        : [{ seasonNumber: 1, name: 'Temporada 1', year: item.year, episodeCount: 8 }]
      : [];

  return {
    mediaType,
    tmdbId: item.id,
    imdbId: null,
    title: item.title,
    year: item.year,
    endYear: null,
    runtimeMinutes: mediaType === 'movie' ? 120 : null,
    seasonCount: mediaType === 'tv' ? seasons.length : null,
    directorOrCreator: null,
    genres: [...item.genresOrKnownFor],
    posterPath: item.posterOrProfilePath,
    backdropPath: null,
    tmdbVoteAverage: null,
    overview: `${item.title} (${item.year ?? 's/d'}) — sinopse de demonstração.`,
    overviewNeedsTranslation: false,
    cast: [],
    seasons,
    reviews: [],
    watchProviders: null,
    isMock: true,
  };
}

/**
 * Retorna amostras mockadas de lançamentos de filmes, séries e mais bem avaliados
 * da semana para a tela inicial de Busca.
 */
export function buscarDestaquesMockTmdb(): {
  filmes: SearchItem[];
  series: SearchItem[];
  maisBemAvaliados: SearchItem[];
  pessoas: SearchItem[];
} {
  const clonar = (item: SearchItem): SearchItem => ({
    ...item,
    genresOrKnownFor: [...item.genresOrKnownFor],
  });

  const filmes = FIXTURES_BUSCA.filter(({ item }) => item.kind === 'movie')
    .slice(0, 10)
    .map(({ item }) => clonar(item));

  const series = FIXTURES_BUSCA.filter(({ item }) => item.kind === 'tv')
    .slice(0, 10)
    .map(({ item }) => clonar(item));

  const maisBemAvaliados = FIXTURES_BUSCA.filter(
    ({ item }) => item.kind === 'movie' || item.kind === 'tv',
  )
    .slice(0, 10)
    .map(({ item }) => clonar(item));

  const pessoas = FIXTURES_BUSCA.filter(({ item }) => item.kind === 'person')
    .slice(0, 10)
    .map(({ item }) => clonar(item));

  return { filmes, series, maisBemAvaliados, pessoas };
}

const CILLIAN_MURPHY_MOCK: DetalhesPessoaTmdb = {
  id: 2037,
  name: 'Cillian Murphy',
  department: 'Ator',
  birthday: '1976-05-25',
  placeOfBirth: 'Douglas, Irlanda',
  profilePath: null,
  biography:
    'Irlandês, começou no teatro em Cork. Ficou conhecido como Thomas Shelby em Peaky Blinders e ganhou o Oscar de melhor ator em 2024 por Oppenheimer.',
  biographyNeedsTranslation: false,
  credits: [
    {
      mediaType: 'movie',
      tmdbId: 1219685,
      title: 'Pequenas Coisas Como Estas',
      year: 2024,
      role: 'Bill Furlong',
      posterPath: null,
      popularity: 68,
    },
    {
      mediaType: 'movie',
      tmdbId: 872585,
      title: 'Oppenheimer',
      year: 2023,
      role: 'J. Robert Oppenheimer',
      posterPath: null,
      popularity: 120,
    },
    {
      mediaType: 'tv',
      tmdbId: 60574,
      title: 'Peaky Blinders',
      year: 2013,
      role: 'Thomas Shelby',
      posterPath: null,
      popularity: 110,
    },
    {
      mediaType: 'movie',
      tmdbId: 27205,
      title: 'A Origem',
      year: 2010,
      role: 'Robert Fischer',
      posterPath: null,
      popularity: 92,
    },
    {
      mediaType: 'movie',
      tmdbId: 272,
      title: 'Batman Begins',
      year: 2005,
      role: 'Jonathan Crane, o Espantalho',
      posterPath: null,
      popularity: 85,
    },
    {
      mediaType: 'movie',
      tmdbId: 170,
      title: 'Extermínio',
      year: 2002,
      role: 'Jim',
      posterPath: null,
      popularity: 98,
    },
  ],
  isMock: true,
};

/**
 * Retorna perfil e créditos mockados de uma pessoa quando
 * `TMDB_READ_TOKEN` está ausente e `ALLOW_MOCK_FALLBACK=true`.
 */
export function buscarPessoaMockTmdb(personId: number): DetalhesPessoaTmdb | null {
  if (personId === CILLIAN_MURPHY_MOCK.id) {
    return {
      ...CILLIAN_MURPHY_MOCK,
      credits: CILLIAN_MURPHY_MOCK.credits.map((c) => ({ ...c })),
    };
  }

  const creditosRelacionados: CreditoPessoaTmdb[] = [];
  let nomeEncontrado: string | null = null;
  let fotoEncontrada: string | null = null;

  for (const detalhes of Object.values(DETALHES_MOCK_ESPECIFICOS)) {
    const participacao = detalhes.cast.find((c) => c.id === personId);
    if (participacao) {
      nomeEncontrado = participacao.name;
      fotoEncontrada = participacao.profilePath;
      creditosRelacionados.push({
        mediaType: detalhes.mediaType,
        tmdbId: detalhes.tmdbId,
        title: detalhes.title,
        year: detalhes.year,
        role: participacao.character,
        posterPath: detalhes.posterPath,
        popularity: 80,
      });
    }
  }

  if (!nomeEncontrado) {
    return null;
  }

  return {
    id: personId,
    name: nomeEncontrado,
    department: 'Atuação',
    birthday: null,
    placeOfBirth: null,
    profilePath: fotoEncontrada,
    biography: '',
    biographyNeedsTranslation: false,
    credits: creditosRelacionados,
    isMock: true,
  };
}
