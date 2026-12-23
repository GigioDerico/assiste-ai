import {
  chaveTitulo,
  consolidarAssistidos,
  criarMapaEstadosUsuario,
  estadoIngresso,
  resolverEstadoFilmografia,
  resolverEstadoTitulo,
  type RegistroAssistidoComTitulo,
} from '../listas';

describe('domínio/listas', () => {
  test('consolidarAssistidos não duplica série inteira + temporada e ignora assistidos sem nota na média', () => {
    const registros: RegistroAssistidoComTitulo[] = [
      {
        mediaType: 'movie',
        tmdbId: 872585,
        title: 'Oppenheimer',
        year: 2023,
        posterPath: '/opp.jpg',
        seasonNumber: null,
        score: 9,
        watchedOn: '2026-12-17',
        updatedAt: '2026-12-17T10:00:00.000Z',
      },
      {
        mediaType: 'tv',
        tmdbId: 60574,
        title: 'Peaky Blinders',
        year: 2013,
        posterPath: '/peaky.jpg',
        seasonNumber: null,
        score: 8,
        watchedOn: '2026-12-15',
        updatedAt: '2026-12-15T10:00:00.000Z',
      },
      {
        mediaType: 'tv',
        tmdbId: 60574,
        title: 'Peaky Blinders',
        year: 2013,
        posterPath: '/peaky.jpg',
        seasonNumber: 2,
        score: 10,
        watchedOn: '2026-12-16',
        updatedAt: '2026-12-16T10:00:00.000Z',
      },
      {
        mediaType: 'tv',
        tmdbId: 136315,
        title: 'O Urso',
        year: 2022,
        posterPath: '/urso.jpg',
        seasonNumber: 2,
        score: 8,
        watchedOn: '2026-12-10',
        updatedAt: '2026-12-10T10:00:00.000Z',
      },
      {
        mediaType: 'movie',
        tmdbId: 27205,
        title: 'A Origem',
        year: 2010,
        posterPath: '/origem.jpg',
        seasonNumber: null,
        score: null,
        watchedOn: '2026-12-14',
        updatedAt: '2026-12-14T10:00:00.000Z',
      },
    ];

    const resultado = consolidarAssistidos(registros);

    expect(resultado.total).toBe(4);
    expect(resultado.itens.map((i) => i.title)).toEqual([
      'Oppenheimer',
      'Peaky Blinders',
      'A Origem',
      'O Urso',
    ]);

    const peaky = resultado.itens.find((i) => i.tmdbId === 60574);
    expect(peaky?.score).toBe(8);
    expect(peaky?.temporadaNota).toBeNull();
    expect(peaky?.rotuloNota).toBe('8');
    expect(peaky?.watchedOn).toBe('2026-12-16');

    const urso = resultado.itens.find((i) => i.tmdbId === 136315);
    expect(urso?.score).toBe(8);
    expect(urso?.temporadaNota).toBe(2);
    expect(urso?.rotuloNota).toBe('T2 · nota 8');

    const origem = resultado.itens.find((i) => i.tmdbId === 27205);
    expect(origem?.score).toBeNull();
    expect(origem?.rotuloNota).toBe('–');

    // Média: (9 + 8 + 8) / 3 = 8.333... -> 8.3 (A Origem com score null não entra)
    expect(resultado.mediaNotas).toBe(8.3);
  });

  test('consolidarAssistidos com 0 notas numéricas retorna mediaNotas null e nunca NaN', () => {
    const vazio = consolidarAssistidos([]);
    expect(vazio).toEqual({ itens: [], total: 0, mediaNotas: null });

    const semNotas = consolidarAssistidos([
      {
        mediaType: 'movie',
        tmdbId: 872585,
        title: 'Oppenheimer',
        year: 2023,
        posterPath: null,
        seasonNumber: null,
        score: null,
        watchedOn: '2026-12-17',
        updatedAt: '2026-12-17T10:00:00.000Z',
      },
    ]);
    expect(semNotas.total).toBe(1);
    expect(semNotas.mediaNotas).toBeNull();
  });

  test('resolverEstadoTitulo e resolverEstadoFilmografia exibem badges esperados (B3, P3)', () => {
    const { itens } = consolidarAssistidos([
      {
        mediaType: 'movie',
        tmdbId: 872585,
        title: 'Oppenheimer',
        year: 2023,
        posterPath: null,
        seasonNumber: null,
        score: 9,
        watchedOn: '2026-12-17',
        updatedAt: '',
      },
      {
        mediaType: 'tv',
        tmdbId: 136315,
        title: 'O Urso',
        year: 2022,
        posterPath: null,
        seasonNumber: 2,
        score: 8,
        watchedOn: '2026-12-10',
        updatedAt: '',
      },
      {
        mediaType: 'movie',
        tmdbId: 27205,
        title: 'A Origem',
        year: 2010,
        posterPath: null,
        seasonNumber: null,
        score: null,
        watchedOn: '2026-12-11',
        updatedAt: '',
      },
    ]);

    const mapa = criarMapaEstadosUsuario(itens, [
      { mediaType: 'movie', tmdbId: 1219685 },
    ]);

    expect(chaveTitulo('movie', 872585)).toBe('movie:872585');
    expect(resolverEstadoTitulo('movie', 872585, mapa)).toBe('Assistido · sua nota 9');
    expect(resolverEstadoTitulo('tv', 136315, mapa)).toBe('Assistido · T2 nota 8');
    expect(resolverEstadoTitulo('movie', 27205, mapa)).toBe('Assistido');
    expect(resolverEstadoTitulo('movie', 1219685, mapa)).toBe('Em Próximas atrações');
    expect(resolverEstadoTitulo('movie', 999, mapa)).toBeNull();

    expect(resolverEstadoFilmografia('movie', 872585, mapa)).toBe('Sua nota 9');
    expect(resolverEstadoFilmografia('tv', 136315, mapa)).toBe('T2 · nota 8');
    expect(resolverEstadoFilmografia('movie', 27205, mapa)).toBe('Assistido');
    expect(resolverEstadoFilmografia('movie', 1219685, mapa)).toBe('Quero assistir');
    expect(resolverEstadoFilmografia('movie', 999, mapa)).toBeNull();
  });

  test('estadoIngresso', () => {
    expect(
      estadoIngresso({ assistido: false, temNota: false, acabouDeMarcar: true }),
    ).toBe('normal');
    expect(
      estadoIngresso({ assistido: true, temNota: false, acabouDeMarcar: false }),
    ).toBe('visto');
    expect(estadoIngresso({ assistido: true, temNota: true, acabouDeMarcar: true })).toBe(
      'visto_animando',
    );
  });

  test('série com registro só da temporada 2 conta como assistida', () => {
    const { itens } = consolidarAssistidos([
      {
        mediaType: 'tv',
        tmdbId: 136315,
        title: 'O Urso',
        year: 2022,
        posterPath: null,
        seasonNumber: 2,
        score: null,
        watchedOn: '2026-12-10',
        updatedAt: '2026-12-10T10:00:00.000Z',
      },
    ]);

    const mapa = criarMapaEstadosUsuario(itens, []);

    expect(mapa.get(chaveTitulo('tv', 136315))?.assistido).toBe(true);
  });
});
