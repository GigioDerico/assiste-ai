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
      expect(
        formatarNascimento('Ator', '1976-05-25', 'Douglas, Irlanda'),
      ).toBe('Ator · nasceu em 25 de maio de 1976, em Douglas, Irlanda');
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
  });
});
