import {
  formatarNascimento,
  organizarFilmografia,
  selecionarConhecidoPor,
  type CreditoPessoa,
} from '../pessoa';

const CREDITOS_EXEMPLO: CreditoPessoa[] = [
  {
    mediaType: 'movie',
    tmdbId: 170,
    title: 'Extermínio',
    year: 2002,
    role: 'Jim',
    posterPath: '/28days.jpg',
    popularity: 80,
  },
  {
    mediaType: 'movie',
    tmdbId: 872585,
    title: 'Oppenheimer',
    year: 2023,
    role: 'J. Robert Oppenheimer',
    posterPath: '/opp.jpg',
    popularity: 120,
  },
  {
    mediaType: 'movie',
    tmdbId: 872585,
    title: 'Oppenheimer',
    year: 2023,
    role: 'Produção',
    posterPath: null,
    popularity: 95,
  },
  {
    mediaType: 'tv',
    tmdbId: 60574,
    title: 'Peaky Blinders',
    year: 2013,
    role: 'Thomas Shelby',
    posterPath: '/peaky.jpg',
    popularity: 110,
  },
  {
    mediaType: 'movie',
    tmdbId: 999999,
    title: 'Projeto Futuro',
    year: null,
    role: 'Protagonista',
    posterPath: null,
    popularity: 40,
  },
  {
    mediaType: 'movie',
    tmdbId: 27205,
    title: 'A Origem',
    year: 2010,
    role: 'Robert Fischer',
    posterPath: '/inception.jpg',
    popularity: 92,
  },
];

describe('domínio/pessoa', () => {
  describe('formatarNascimento', () => {
    test('formata departamento, data completa em pt-BR e local', () => {
      expect(formatarNascimento('Ator', '1976-05-25', 'Douglas, Irlanda')).toBe(
        'Ator · nasceu em 25 de maio de 1976, em Douglas, Irlanda',
      );
    });

    test('formata graciosamente quando falta local de nascimento', () => {
      expect(formatarNascimento('Atriz', '1983-02-23', null)).toBe(
        'Atriz · nasceu em 23 de fevereiro de 1983',
      );
      expect(formatarNascimento('Atriz', '1983-02-23', '   ')).toBe(
        'Atriz · nasceu em 23 de fevereiro de 1983',
      );
    });

    test('formata quando falta data de nascimento ou quando data é inválida sem gerar undefined', () => {
      expect(formatarNascimento('Ator', null, null)).toBe('Ator');
      expect(formatarNascimento('Ator', null, 'Cork, Irlanda')).toBe(
        'Ator · Cork, Irlanda',
      );
      expect(formatarNascimento('Direção', 'data-invalida', null)).toBe('Direção');
      expect(formatarNascimento('', null, null)).toBe('Artista');
    });
  });

  describe('organizarFilmografia', () => {
    test('deduplica títulos repetidos em cast + crew combinando papéis sem duplicar entrada', () => {
      const filmografia = organizarFilmografia(CREDITOS_EXEMPLO);

      const oppenheimers = filmografia.filter(
        (item) => item.mediaType === 'movie' && item.tmdbId === 872585,
      );
      expect(oppenheimers).toHaveLength(1);
      expect(oppenheimers[0].role).toBe('J. Robert Oppenheimer · Produção');
      expect(oppenheimers[0].posterPath).toBe('/opp.jpg');
      expect(oppenheimers[0].popularity).toBe(120);
    });

    test('ordena do mais novo para o mais antigo e coloca títulos sem ano ao final sem NaN', () => {
      const filmografia = organizarFilmografia(CREDITOS_EXEMPLO);

      expect(filmografia.map((item) => item.title)).toEqual([
        'Oppenheimer',
        'Peaky Blinders',
        'A Origem',
        'Extermínio',
        'Projeto Futuro',
      ]);
      expect(filmografia[filmografia.length - 1].year).toBeNull();
    });
  });

  describe('selecionarConhecidoPor', () => {
    test('retorna no máximo 3 títulos únicos ordenados por relevância e com capa priorizada', () => {
      const top3 = selecionarConhecidoPor(CREDITOS_EXEMPLO);

      expect(top3).toHaveLength(3);
      expect(top3.map((item) => item.title)).toEqual([
        'Oppenheimer',
        'Peaky Blinders',
        'A Origem',
      ]);
    });

    test('filtra Self, talk shows e produções futuras sem votos no caso Robert Downey Jr.', () => {
      const rdjCreditos: CreditoPessoa[] = [
        {
          mediaType: 'movie',
          tmdbId: 1003596,
          title: 'Vingadores: Doutor Destino',
          year: 2026,
          role: 'Victor von Doom / Doctor Doom',
          posterPath: '/doom.jpg',
          popularity: 350,
          voteCount: 0,
          genreIds: [28, 12],
          order: 0,
          creditType: 'cast',
        },
        {
          mediaType: 'tv',
          tmdbId: 59941,
          title: 'The Tonight Show com Jimmy Fallon',
          year: 2014,
          role: 'Self - Guest',
          posterPath: '/fallon.jpg',
          popularity: 420,
          voteCount: 300,
          genreIds: [10767],
          order: 0,
          creditType: 'cast',
        },
        {
          mediaType: 'tv',
          tmdbId: 2224,
          title: 'The Daily Show com Trevor Noah',
          year: 1996,
          role: 'Self',
          posterPath: '/daily.jpg',
          popularity: 390,
          voteCount: 400,
          genreIds: [10767, 35],
          order: 0,
          creditType: 'cast',
        },
        {
          mediaType: 'movie',
          tmdbId: 990001,
          title: 'Lorne',
          year: 2026,
          role: 'Self (archive footage)',
          posterPath: '/lorne.jpg',
          popularity: 120,
          voteCount: 10,
          genreIds: [99],
          order: 20,
          creditType: 'cast',
        },
        {
          mediaType: 'movie',
          tmdbId: 1726,
          title: 'Homem de Ferro',
          year: 2008,
          role: 'Tony Stark / Iron Man',
          posterPath: '/ironman.jpg',
          popularity: 95,
          voteCount: 26200,
          genreIds: [28, 878],
          order: 0,
          creditType: 'cast',
        },
        {
          mediaType: 'movie',
          tmdbId: 299534,
          title: 'Vingadores: Ultimato',
          year: 2019,
          role: 'Tony Stark / Iron Man',
          posterPath: '/endgame.jpg',
          popularity: 110,
          voteCount: 26000,
          genreIds: [12, 878],
          order: 0,
          creditType: 'cast',
        },
        {
          mediaType: 'movie',
          tmdbId: 872585,
          title: 'Oppenheimer',
          year: 2023,
          role: 'Lewis Strauss',
          posterPath: '/opp.jpg',
          popularity: 85,
          voteCount: 9500,
          genreIds: [18, 36],
          order: 2,
          creditType: 'cast',
        },
        {
          mediaType: 'tv',
          tmdbId: 138505,
          title: 'VisionQuest',
          year: 2026,
          role: 'Victor von Doom / Doctor Doom (uncredited)',
          posterPath: '/vision.jpg',
          popularity: 180,
          voteCount: 40,
          genreIds: [10765],
          episodeCount: 1,
          creditType: 'cast',
        },
      ];

      const filmografia = organizarFilmografia(rdjCreditos);
      expect(filmografia.some((c) => c.title.includes('Tonight Show'))).toBe(false);
      expect(filmografia.some((c) => c.title.includes('Daily Show'))).toBe(false);
      expect(filmografia.some((c) => c.title === 'Lorne')).toBe(false);
      expect(filmografia.some((c) => c.title === 'Vingadores: Doutor Destino')).toBe(
        true,
      );

      const conhecidoPor = selecionarConhecidoPor(rdjCreditos);
      expect(conhecidoPor.map((c) => c.title)).toEqual([
        'Homem de Ferro',
        'Vingadores: Ultimato',
        'Oppenheimer',
      ]);
    });
  });
});
