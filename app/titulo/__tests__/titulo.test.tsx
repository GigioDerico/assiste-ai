import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AccessibilityInfo, Animated, StyleSheet } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import {
  useDesmarcarAssistido,
  useEstadoTitulo,
  useMarcarAssistido,
  useSalvarNota,
  useToggleQueroAssistir,
} from '../../../src/dados/consultas/avaliacoes';
import { usePerfil } from '../../../src/dados/consultas/perfil';
import { useSelosTitulo, useToggleSelo } from '../../../src/dados/consultas/selos';
import { useSession } from '../../../src/dados/sessao';
import {
  useAvaliacoesComunidadeTitulo,
  useNotasExternas,
  useRegistrarVistoPorUltimo,
  useTituloDetalhes,
  useTraduzirTexto,
  type AvaliacaoComunidadeTitulo,
  type DetalhesTitulo,
  type NotasExternas,
} from '../../../src/dados/consultas/titulo';
import { ThemeProvider } from '../../../src/temas/ThemeProvider';
import * as responsivo from '../../../src/temas/useResponsivo';
import TituloScreen from '../[tipo]/[id]';

const mockBack = jest.fn();
const mockReplace = jest.fn();
const mockPush = jest.fn();
const mockCanGoBack = jest.fn();
const mockUseLocalSearchParams = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-router', () => ({
  useRouter: () => ({
    back: mockBack,
    replace: mockReplace,
    push: mockPush,
    canGoBack: mockCanGoBack,
  }),
  useLocalSearchParams: () => mockUseLocalSearchParams(),
}));

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    SafeAreaView: ({ children, ...props }: { children: React.ReactNode }) => (
      <View {...props}>{children}</View>
    ),
  };
});

jest.mock('../../../src/componentes/GruposDoTitulo', () => ({
  GruposDoTitulo: () => null,
}));
jest.mock('../../../src/componentes/Assistindo', () => {
  const { Text } = require('react-native');
  return { AssistindoNoTitulo: () => <Text>bloco assistindo</Text> };
});

jest.mock('../../../src/dados/consultas/titulo', () => {
  const actual = jest.requireActual('../../../src/dados/consultas/titulo');
  return {
    converterTipoRotaParaMedia: actual.converterTipoRotaParaMedia,
    useAvaliacoesComunidadeTitulo: jest.fn(() => ({ data: [] })),
    useTituloDetalhes: jest.fn(),
    useNotasExternas: jest.fn(),
    useTraduzirTexto: jest.fn(),
    useRegistrarVistoPorUltimo: jest.fn(),
  };
});

jest.mock('../../../src/dados/consultas/avaliacoes', () => ({
  useEstadoTitulo: jest.fn(),
  useMarcarAssistido: jest.fn(),
  useSalvarNota: jest.fn(),
  useDesmarcarAssistido: jest.fn(),
  useToggleQueroAssistir: jest.fn(),
}));

jest.mock('../../../src/dados/consultas/perfil', () => ({
  usePerfil: jest.fn(),
}));

jest.mock('../../../src/dados/consultas/selos', () => ({
  useSelosTitulo: jest.fn(),
  useToggleSelo: jest.fn(),
}));

jest.mock('../../../src/dados/sessao', () => ({
  useSession: jest.fn(),
  useSessionOpcional: () => null,
}));

const mockUseAvaliacoesComunidadeTitulo =
  useAvaliacoesComunidadeTitulo as jest.MockedFunction<
    typeof useAvaliacoesComunidadeTitulo
  >;
const mockUseTituloDetalhes = useTituloDetalhes as jest.MockedFunction<
  typeof useTituloDetalhes
>;
const mockUseNotasExternas = useNotasExternas as jest.MockedFunction<
  typeof useNotasExternas
>;
const mockUseTraduzirTexto = useTraduzirTexto as jest.MockedFunction<
  typeof useTraduzirTexto
>;
const mockUseRegistrarVistoPorUltimo = useRegistrarVistoPorUltimo as jest.MockedFunction<
  typeof useRegistrarVistoPorUltimo
>;
const mockUseEstadoTitulo = useEstadoTitulo as jest.MockedFunction<
  typeof useEstadoTitulo
>;
const mockUseMarcarAssistido = useMarcarAssistido as jest.MockedFunction<
  typeof useMarcarAssistido
>;
const mockUseSalvarNota = useSalvarNota as jest.MockedFunction<typeof useSalvarNota>;
const mockUseDesmarcarAssistido = useDesmarcarAssistido as jest.MockedFunction<
  typeof useDesmarcarAssistido
>;
const mockUseToggleQueroAssistir = useToggleQueroAssistir as jest.MockedFunction<
  typeof useToggleQueroAssistir
>;
const mockUsePerfil = usePerfil as jest.MockedFunction<typeof usePerfil>;
const mockUseSelosTitulo = useSelosTitulo as jest.MockedFunction<typeof useSelosTitulo>;
const mockUseToggleSelo = useToggleSelo as jest.MockedFunction<typeof useToggleSelo>;
const mockUseSession = useSession as jest.MockedFunction<typeof useSession>;

function criarQueryResultado<T>(sobreposicao: Record<string, unknown> = {}) {
  return {
    data: undefined as T | undefined,
    isLoading: false,
    isPending: false,
    isError: false,
    error: null,
    refetch: jest.fn(),
    ...sobreposicao,
  };
}

const OPPENHEIMER: DetalhesTitulo = {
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
  posterPath: '/oppenheimer.jpg',
  backdropPath: '/oppenheimer-bg.jpg',
  tmdbVoteAverage: 8.1,
  overview:
    'A história de J. Robert Oppenheimer, o físico que comandou o Projeto Manhattan e a criação da bomba atômica na Segunda Guerra, e do preço que ele pagou depois.',
  overviewNeedsTranslation: false,
  cast: [
    {
      id: 2037,
      name: 'Cillian Murphy',
      character: 'J. Robert Oppenheimer',
      profilePath: '/cillian.jpg',
    },
    {
      id: 5081,
      name: 'Emily Blunt',
      character: 'Kitty Oppenheimer',
      profilePath: null,
    },
  ],
  seasons: [],
  reviews: [
    {
      id: 'rev-1',
      author: 'Resenha de exemplo',
      rating: 9,
      content: 'Three hours that fly by. Cillian Murphy carries the film.',
      createdAt: '2024-01-15T12:00:00.000Z',
      needsTranslation: true,
    },
  ],
  watchProviders: {
    link: 'https://www.themoviedb.org/movie/872585/watch?locale=BR',
    flatrate: [{ id: 119, name: 'Prime Video', logoPath: '/prime.jpg' }],
    rent: [{ id: 2, name: 'Apple TV', logoPath: '/apple.jpg' }],
    buy: [{ id: 3, name: 'Google Play Filmes', logoPath: '/gplay.jpg' }],
  },
};

const NOTAS_OPPENHEIMER: NotasExternas = {
  imdbId: 'tt15398776',
  imdbRating: 8.3,
  imdbVotes: 954000,
  rottenTomatoes: 93,
  metacritic: 90,
};

const PEAKY_BLINDERS: DetalhesTitulo = {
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
  posterPath: '/peaky.jpg',
  backdropPath: null,
  tmdbVoteAverage: 8.5,
  overview: 'Uma família de gângsteres de Birmingham liderada por Thomas Shelby.',
  overviewNeedsTranslation: false,
  cast: [
    {
      id: 2037,
      name: 'Cillian Murphy',
      character: 'Thomas Shelby',
      profilePath: '/cillian.jpg',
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
  reviews: [],
};

async function renderizarTela() {
  return render(
    <ThemeProvider>
      <TituloScreen />
    </ThemeProvider>,
  );
}

describe('Tela 3 · Página do título (app/titulo/[tipo]/[id].tsx)', () => {
  let mockMutateAsync: jest.Mock<Promise<string>, [string]>;
  let mockMarcarAssistido: jest.Mock;
  let mockSalvarNota: jest.Mock;
  let mockDesmarcarAssistido: jest.Mock;
  let mockToggleQueroAssistir: jest.Mock;

  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    jest.spyOn(responsivo, 'useResponsivo').mockReturnValue({
      largura: 390,
      altura: 844,
      ehDesktop: false,
      ehTelaLarga: false,
    });

    mockCanGoBack.mockReturnValue(true);
    mockUseLocalSearchParams.mockReturnValue({ tipo: 'filme', id: '872585' });
    mockMutateAsync = jest.fn<Promise<string>, [string]>();
    mockMarcarAssistido = jest.fn().mockResolvedValue(undefined);
    mockSalvarNota = jest.fn().mockResolvedValue(undefined);
    mockDesmarcarAssistido = jest.fn().mockResolvedValue(undefined);
    mockToggleQueroAssistir = jest.fn().mockResolvedValue(true);

    mockUseAvaliacoesComunidadeTitulo.mockReturnValue(
      criarQueryResultado<AvaliacaoComunidadeTitulo[]>({
        data: [],
      }) as unknown as ReturnType<typeof useAvaliacoesComunidadeTitulo>,
    );
    mockUseTraduzirTexto.mockReturnValue({
      mutateAsync: mockMutateAsync,
    } as unknown as ReturnType<typeof useTraduzirTexto>);

    mockUseEstadoTitulo.mockReturnValue({
      registros: [],
      naLista: false,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });
    mockUseSession.mockReturnValue({
      sessao: { user: { id: 'u1', email: 'u@exemplo.com' } },
    } as unknown as ReturnType<typeof useSession>);
    mockUseSelosTitulo.mockReturnValue({
      registros: [],
      paraFilme: () => ({
        temporada: null,
        total: 0,
        meuSelo: false,
        recomendadores: [],
      }),
      paraTemporada: (temporada: number) => ({
        temporada,
        total: 0,
        meuSelo: false,
        recomendadores: [],
      }),
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    } as unknown as ReturnType<typeof useSelosTitulo>);
    mockUseToggleSelo.mockReturnValue({
      mutateAsync: jest.fn().mockResolvedValue(true),
      isPending: false,
    } as unknown as ReturnType<typeof useToggleSelo>);
    mockUseMarcarAssistido.mockReturnValue({
      mutateAsync: mockMarcarAssistido,
      isPending: false,
    } as unknown as ReturnType<typeof useMarcarAssistido>);
    mockUseSalvarNota.mockReturnValue({
      mutateAsync: mockSalvarNota,
      isPending: false,
    } as unknown as ReturnType<typeof useSalvarNota>);
    mockUseDesmarcarAssistido.mockReturnValue({
      mutateAsync: mockDesmarcarAssistido,
      isPending: false,
    } as unknown as ReturnType<typeof useDesmarcarAssistido>);
    mockUseToggleQueroAssistir.mockReturnValue({
      mutateAsync: mockToggleQueroAssistir,
      isPending: false,
    } as unknown as ReturnType<typeof useToggleQueroAssistir>);
    mockUsePerfil.mockReturnValue({
      theme: 'neutro',
      showTranslate: true,
      showWatching: true,
      displayName: null,
      avatarUrl: null,
      role: 'critic',
      ehDiretor: false,
      nomeExibicao: 'Usuário',
      inicial: 'U',
      email: 'u@exemplo.com',
      favoriteGenres: [],
      genresPromptedAt: null,
      onboardingFinishedAt: null,
      appTourSeenAt: null,
      carregado: true,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });
    mockUseSession.mockReturnValue({
      sessao: { user: { id: 'u1', email: 'u@exemplo.com' } },
    } as unknown as ReturnType<typeof useSession>);
    mockUseSelosTitulo.mockReturnValue({
      registros: [],
      paraFilme: () => ({
        temporada: null,
        total: 0,
        meuSelo: false,
        recomendadores: [],
      }),
      paraTemporada: (temporada: number) => ({
        temporada,
        total: 0,
        meuSelo: false,
        recomendadores: [],
      }),
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    } as unknown as ReturnType<typeof useSelosTitulo>);
    mockUseToggleSelo.mockReturnValue({
      mutateAsync: jest.fn().mockResolvedValue(true),
      isPending: false,
    } as unknown as ReturnType<typeof useToggleSelo>);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('exibe carregamento e botão Voltar >= 44px antes de concluir busca do título', async () => {
    mockUseTituloDetalhes.mockReturnValue(
      criarQueryResultado<DetalhesTitulo>({
        isLoading: true,
        isPending: true,
      }) as unknown as ReturnType<typeof useTituloDetalhes>,
    );
    mockUseNotasExternas.mockReturnValue(
      criarQueryResultado<NotasExternas | null>() as unknown as ReturnType<
        typeof useNotasExternas
      >,
    );

    await renderizarTela();

    expect(screen.getByText('Carregando título...')).toBeTruthy();
    const botaoVoltar = screen.getByRole('button', { name: 'Voltar' });
    const estiloVoltar = StyleSheet.flatten(botaoVoltar.props.style);
    expect(estiloVoltar.minWidth ?? estiloVoltar.width).toBeGreaterThanOrEqual(44);
    expect(estiloVoltar.minHeight ?? estiloVoltar.height).toBeGreaterThanOrEqual(44);
    expect(mockUseRegistrarVistoPorUltimo).toHaveBeenCalledWith('movie', 872585, false);
  });

  test('exibe estado de erro com "Tentar novamente" e botão Voltar com fallback para /', async () => {
    const mockRefetch = jest.fn();
    mockCanGoBack.mockReturnValue(false);
    mockUseTituloDetalhes.mockReturnValue(
      criarQueryResultado<DetalhesTitulo>({
        isError: true,
        error: new Error('Falha na rede'),
        refetch: mockRefetch,
      }) as unknown as ReturnType<typeof useTituloDetalhes>,
    );
    mockUseNotasExternas.mockReturnValue(
      criarQueryResultado<NotasExternas | null>() as unknown as ReturnType<
        typeof useNotasExternas
      >,
    );

    await renderizarTela();

    expect(screen.getByText('Não foi possível carregar este título')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(mockRefetch).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));
    expect(mockReplace).toHaveBeenCalledWith('/');
    expect(mockBack).not.toHaveBeenCalled();
  });

  test('renderiza filme (Oppenheimer): 5 notas, metadados, sinopse, elenco clicável e resenha traduzível', async () => {
    mockMutateAsync.mockResolvedValue(
      'Três horas que passam voando. Cillian Murphy carrega o filme.',
    );
    mockUseTituloDetalhes.mockReturnValue(
      criarQueryResultado<DetalhesTitulo>({ data: OPPENHEIMER }) as unknown as ReturnType<
        typeof useTituloDetalhes
      >,
    );
    mockUseNotasExternas.mockReturnValue(
      criarQueryResultado<NotasExternas | null>({
        data: NOTAS_OPPENHEIMER,
      }) as unknown as ReturnType<typeof useNotasExternas>,
    );

    await renderizarTela();

    expect(mockUseRegistrarVistoPorUltimo).toHaveBeenCalledWith('movie', 872585, true);

    expect(screen.getByText('Oppenheimer')).toBeTruthy();
    expect(screen.getByText('Filme · 2023 · 3h01')).toBeTruthy();
    expect(screen.getByText('Direção de Christopher Nolan')).toBeTruthy();
    expect(screen.getByText('Drama')).toBeTruthy();
    expect(screen.getByText('História')).toBeTruthy();

    expect(screen.getAllByTestId('cartao-nota')).toHaveLength(6);
    expect(screen.getByText('8,3')).toBeTruthy();
    expect(screen.getByText('IMDb · 954 mil votos')).toBeTruthy();
    expect(screen.getByText('93%')).toBeTruthy();
    expect(screen.getByText('90')).toBeTruthy();
    expect(screen.getByText('8,1')).toBeTruthy();
    expect(screen.getByText('Assiste Aí · sem avaliações')).toBeTruthy();
    expect(screen.getByText('Sua nota')).toBeTruthy();

    expect(screen.getByRole('button', { name: 'Já assisti' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Quero assistir' })).toBeTruthy();
    expect(screen.getByText('Já viu esse filme?')).toBeTruthy();

    expect(screen.getByText('Onde assistir')).toBeTruthy();
    expect(screen.getByText('No Brasil')).toBeTruthy();
    expect(screen.getByText('ASSINATURA')).toBeTruthy();
    expect(screen.getByText('Prime Video')).toBeTruthy();
    expect(screen.getByText('ALUGUEL')).toBeTruthy();
    expect(screen.getByText('Apple TV')).toBeTruthy();
    expect(screen.getByText('COMPRA')).toBeTruthy();
    expect(screen.getByText('Google Play Filmes')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ver todas as opções' })).toBeTruthy();

    expect(screen.getByText('Sinopse')).toBeTruthy();
    expect(screen.getByText(OPPENHEIMER.overview)).toBeTruthy();

    expect(screen.getByText('Elenco')).toBeTruthy();
    expect(screen.getByText('Cillian Murphy')).toBeTruthy();
    expect(screen.getByText('J. Robert Oppenheimer')).toBeTruthy();

    await fireEvent.press(screen.getByText('Cillian Murphy'));
    expect(mockPush).toHaveBeenCalledWith('/pessoa/2037');

    expect(screen.getByText('Avaliações e resenhas')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Assiste Aí (0)' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'TMDB (1)' }));
    expect(screen.getByText('Resenha de exemplo · nota 9')).toBeTruthy();
    expect(screen.getByText(OPPENHEIMER.reviews[0].content)).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Traduzir' }));

    await waitFor(() => {
      expect(
        screen.getByText('Três horas que passam voando. Cillian Murphy carrega o filme.'),
      ).toBeTruthy();
    });
    expect(screen.getByText('Traduzido automaticamente')).toBeTruthy();
    expect(mockMutateAsync).toHaveBeenCalledWith(OPPENHEIMER.reviews[0].content);

    await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  test('renderiza série (Peaky Blinders) com metadados de série, 6 temporadas e resenhas vazias', async () => {
    mockUseLocalSearchParams.mockReturnValue({ tipo: 'serie', id: '60574' });
    mockUseTituloDetalhes.mockReturnValue(
      criarQueryResultado<DetalhesTitulo>({
        data: PEAKY_BLINDERS,
      }) as unknown as ReturnType<typeof useTituloDetalhes>,
    );
    mockUseNotasExternas.mockReturnValue(
      criarQueryResultado<NotasExternas | null>({
        data: {
          imdbId: 'tt2442560',
          imdbRating: 8.7,
          imdbVotes: 710000,
          rottenTomatoes: 93,
          metacritic: 77,
        },
      }) as unknown as ReturnType<typeof useNotasExternas>,
    );

    await renderizarTela();

    expect(mockUseRegistrarVistoPorUltimo).toHaveBeenCalledWith('tv', 60574, true);
    expect(screen.getByText('Peaky Blinders')).toBeTruthy();
    expect(screen.getByText('Série · 2013 a 2022 · 6 temporadas')).toBeTruthy();
    expect(screen.getByText('Criação de Steven Knight')).toBeTruthy();

    expect(screen.getAllByText('Temporadas').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Temporada 1')).toBeTruthy();
    expect(screen.getByText('Temporada 6')).toBeTruthy();
    expect(screen.getByText('2013 · 6 episódios')).toBeTruthy();
    expect(screen.getByText('2022 · 6 episódios')).toBeTruthy();
    expect(screen.getAllByText('Dar nota')).toHaveLength(6);

    expect(screen.getByText('Onde assistir')).toBeTruthy();
    expect(screen.getByText('Não está em streaming no Brasil agora.')).toBeTruthy();

    expect(
      screen.getByText(
        'Nenhuma avaliação no Assiste Aí ainda. Seja o primeiro a avaliar!',
      ),
    ).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'TMDB (0)' }));
    expect(
      screen.getByText('Ainda não há resenhas do TMDB para este título.'),
    ).toBeTruthy();
  });

  test('exibe traço nas notas externas quando useNotasExternas retorna null', async () => {
    mockUseTituloDetalhes.mockReturnValue(
      criarQueryResultado<DetalhesTitulo>({ data: OPPENHEIMER }) as unknown as ReturnType<
        typeof useTituloDetalhes
      >,
    );
    mockUseNotasExternas.mockReturnValue(
      criarQueryResultado<NotasExternas | null>({ data: null }) as unknown as ReturnType<
        typeof useNotasExternas
      >,
    );

    await renderizarTela();

    expect(screen.getByText('Oppenheimer')).toBeTruthy();
    expect(screen.getAllByTestId('cartao-nota')).toHaveLength(6);
    expect(screen.getAllByText('–')).toHaveLength(6);
    expect(screen.getByText('IMDb · sem votos')).toBeTruthy();
    expect(screen.getByText('Assiste Aí · sem avaliações')).toBeTruthy();
    expect(screen.getByText('8,1')).toBeTruthy();
  });

  test('mantém texto original da resenha visível quando tradução falha', async () => {
    mockMutateAsync.mockRejectedValue(new Error('Erro na tradução'));
    mockUseTituloDetalhes.mockReturnValue(
      criarQueryResultado<DetalhesTitulo>({ data: OPPENHEIMER }) as unknown as ReturnType<
        typeof useTituloDetalhes
      >,
    );
    mockUseNotasExternas.mockReturnValue(
      criarQueryResultado<NotasExternas | null>({ data: null }) as unknown as ReturnType<
        typeof useNotasExternas
      >,
    );

    await renderizarTela();

    await fireEvent.press(screen.getByRole('tab', { name: 'TMDB (1)' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Traduzir' }));

    await waitFor(() => {
      expect(screen.getByText('Tradução offline no momento.')).toBeTruthy();
    });
    expect(screen.getByText(OPPENHEIMER.reviews[0].content)).toBeTruthy();
  });

  test('no desktop (> 1080px) exibe barra lateral e cartão Detalhes na segunda coluna', async () => {
    jest.spyOn(responsivo, 'useResponsivo').mockReturnValue({
      largura: 1280,
      altura: 800,
      ehDesktop: true,
      ehTelaLarga: true,
    });
    mockUseTituloDetalhes.mockReturnValue(
      criarQueryResultado<DetalhesTitulo>({ data: OPPENHEIMER }) as unknown as ReturnType<
        typeof useTituloDetalhes
      >,
    );
    mockUseNotasExternas.mockReturnValue(
      criarQueryResultado<NotasExternas | null>({
        data: NOTAS_OPPENHEIMER,
      }) as unknown as ReturnType<typeof useNotasExternas>,
    );

    await renderizarTela();

    expect(screen.getByTestId('sidebar-desktop')).toBeTruthy();
    expect(screen.getByText('Detalhes')).toBeTruthy();
    expect(screen.getByText('Christopher Nolan')).toBeTruthy();
    expect(screen.getByText('Drama, História')).toBeTruthy();
  });

  test('conecta Assistido, Incluir na lista, Desmarcar com confirmação, Sua nota e clique em temporada (T3, T6)', async () => {
    mockUseTituloDetalhes.mockReturnValue(
      criarQueryResultado<DetalhesTitulo>({ data: OPPENHEIMER }) as unknown as ReturnType<
        typeof useTituloDetalhes
      >,
    );
    mockUseNotasExternas.mockReturnValue(
      criarQueryResultado<NotasExternas | null>({
        data: NOTAS_OPPENHEIMER,
      }) as unknown as ReturnType<typeof useNotasExternas>,
    );

    await renderizarTela();

    await fireEvent.press(screen.getByRole('button', { name: 'Quero assistir' }));
    expect(mockToggleQueroAssistir).toHaveBeenCalledWith({
      mediaType: 'movie',
      tmdbId: 872585,
      naListaAtual: false,
    });

    await fireEvent.press(screen.getByRole('button', { name: 'Já assisti' }));
    await waitFor(() => {
      expect(mockMarcarAssistido).toHaveBeenCalledWith({
        mediaType: 'movie',
        tmdbId: 872585,
      });
    });

    mockUseLocalSearchParams.mockReturnValue({ tipo: 'serie', id: '60574' });
    mockUseTituloDetalhes.mockReturnValue(
      criarQueryResultado<DetalhesTitulo>({
        data: PEAKY_BLINDERS,
      }) as unknown as ReturnType<typeof useTituloDetalhes>,
    );
    mockUseEstadoTitulo.mockReturnValue({
      registros: [
        {
          id: 'r-serie',
          user_id: 'u1',
          media_type: 'tv',
          tmdb_id: 60574,
          season_number: null,
          score: 9,
          score_story: null,
          score_acting: null,
          score_audiovisual: null,
          comment: 'Clássico',
          watched_on: '2026-12-16',
          created_at: '',
          updated_at: '',
        },
        {
          id: 'r-t2',
          user_id: 'u1',
          media_type: 'tv',
          tmdb_id: 60574,
          season_number: 2,
          score: 8,
          score_story: null,
          score_acting: null,
          score_audiovisual: null,
          comment: null,
          watched_on: '2026-12-17',
          created_at: '',
          updated_at: '',
        },
      ],
      naLista: false,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });

    await renderizarTela();

    expect(screen.getByLabelText('Visto')).toBeTruthy();
    expect(screen.getByText('8')).toBeTruthy();
    expect(screen.getByText('Clássico')).toBeTruthy();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Dar nota para Temporada 2' }),
    );
    expect(mockPush).toHaveBeenCalledWith('/nota/serie/60574?temporada=2');

    await fireEvent.press(screen.getByRole('button', { name: 'Desmarcar' }));
    expect(screen.getByText('Remover de Assistidos?')).toBeTruthy();
    expect(mockDesmarcarAssistido).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Confirmar' }));
    await waitFor(() => {
      expect(mockDesmarcarAssistido).toHaveBeenCalledWith({
        mediaType: 'tv',
        tmdbId: 60574,
        seasonNumber: null,
      });
    });
  });

  test('oculta botão Traduzir nas resenhas quando showTranslate do perfil é false (A2)', async () => {
    mockUsePerfil.mockReturnValue({
      theme: 'neutro',
      showTranslate: false,
      showWatching: true,
      displayName: null,
      avatarUrl: null,
      role: 'critic',
      ehDiretor: false,
      nomeExibicao: 'Usuário',
      inicial: 'U',
      email: 'u@exemplo.com',
      favoriteGenres: [],
      genresPromptedAt: null,
      onboardingFinishedAt: null,
      appTourSeenAt: null,
      carregado: true,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });
    mockUseTituloDetalhes.mockReturnValue(
      criarQueryResultado<DetalhesTitulo>({ data: OPPENHEIMER }) as unknown as ReturnType<
        typeof useTituloDetalhes
      >,
    );
    mockUseNotasExternas.mockReturnValue(
      criarQueryResultado<NotasExternas | null>({ data: null }) as unknown as ReturnType<
        typeof useNotasExternas
      >,
    );

    await renderizarTela();

    await fireEvent.press(screen.getByRole('tab', { name: 'TMDB (1)' }));
    expect(screen.getByText(OPPENHEIMER.reviews[0].content)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Traduzir' })).toBeNull();
  });

  test('exibe faixa de selos no filme assistido e botão de selo por temporada avaliada na série', async () => {
    const mockToggle = jest.fn().mockResolvedValue(true);
    mockUseToggleSelo.mockReturnValue({
      mutateAsync: mockToggle,
      isPending: false,
    } as unknown as ReturnType<typeof useToggleSelo>);
    mockUseSelosTitulo.mockReturnValue({
      registros: [],
      paraFilme: () => ({
        temporada: null,
        total: 2,
        meuSelo: true,
        recomendadores: [
          { userId: 'u1', displayName: 'Usuário', avatarUrl: null },
          { userId: 'u2', displayName: 'Ana', avatarUrl: null },
        ],
      }),
      paraTemporada: (temporada: number) =>
        temporada === 2
          ? {
              temporada: 2,
              total: 3,
              meuSelo: true,
              recomendadores: [{ userId: 'u1', displayName: 'Usuário', avatarUrl: null }],
            }
          : { temporada, total: 0, meuSelo: false, recomendadores: [] },
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    } as unknown as ReturnType<typeof useSelosTitulo>);

    mockUseLocalSearchParams.mockReturnValue({ tipo: 'filme', id: '872585' });
    mockUseTituloDetalhes.mockReturnValue(
      criarQueryResultado<DetalhesTitulo>({ data: OPPENHEIMER }) as unknown as ReturnType<
        typeof useTituloDetalhes
      >,
    );
    mockUseNotasExternas.mockReturnValue(
      criarQueryResultado<NotasExternas | null>({ data: null }) as unknown as ReturnType<
        typeof useNotasExternas
      >,
    );
    mockUseEstadoTitulo.mockReturnValue({
      registros: [
        {
          id: 'r1',
          user_id: 'u1',
          media_type: 'movie',
          tmdb_id: 872585,
          season_number: null,
          score: 9,
          score_story: null,
          score_acting: null,
          score_audiovisual: null,
          comment: null,
          watched_on: '2026-12-17',
          created_at: '',
          updated_at: '',
        },
      ],
      naLista: false,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });

    await renderizarTela();

    expect(screen.getByText('2 selos Assiste Aí')).toBeTruthy();
    expect(screen.getByText('Você e Ana recomendaram')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Ver no Em cartaz' }));
    expect(mockPush).toHaveBeenCalledWith('/em-cartaz');

    mockUseLocalSearchParams.mockReturnValue({
      tipo: 'serie',
      id: '60574',
      temporada: '2',
    });
    mockUseTituloDetalhes.mockReturnValue(
      criarQueryResultado<DetalhesTitulo>({
        data: PEAKY_BLINDERS,
      }) as unknown as ReturnType<typeof useTituloDetalhes>,
    );
    mockUseEstadoTitulo.mockReturnValue({
      registros: [
        {
          id: 'r-t2',
          user_id: 'u1',
          media_type: 'tv',
          tmdb_id: 60574,
          season_number: 2,
          score: 8,
          score_story: null,
          score_acting: null,
          score_audiovisual: null,
          comment: null,
          watched_on: '2026-12-17',
          created_at: '',
          updated_at: '',
        },
      ],
      naLista: false,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });

    await renderizarTela();

    expect(screen.getByText(/3 selos, um é seu/)).toBeTruthy();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Tirar o selo Assiste Aí da Temporada 2' }),
    );
    expect(mockToggle).toHaveBeenCalledWith({
      tipo: 'temporada',
      tmdbId: 60574,
      temporada: 2,
      seloAtual: true,
      displayName: null,
      avatarUrl: null,
    });
  });

  test('exibe destaque NOS CINEMAS no bloco Onde assistir quando filme sem streaming está em cartaz', async () => {
    mockUseTituloDetalhes.mockReturnValue(
      criarQueryResultado<DetalhesTitulo>({
        data: {
          ...OPPENHEIMER,
          watchProviders: {
            link: null,
            flatrate: [],
            rent: [],
            buy: [],
            inTheaters: true,
          },
        },
      }) as unknown as ReturnType<typeof useTituloDetalhes>,
    );
    mockUseNotasExternas.mockReturnValue(
      criarQueryResultado<NotasExternas | null>({ data: null }) as unknown as ReturnType<
        typeof useNotasExternas
      >,
    );

    await renderizarTela();

    expect(screen.getByText('Onde assistir')).toBeTruthy();
    expect(screen.getByText('NOS CINEMAS')).toBeTruthy();
    expect(screen.getByText('em cartaz no Brasil')).toBeTruthy();
    expect(screen.getByLabelText('Logo Cinemas')).toBeTruthy();
    expect(screen.getByText('Cinemas')).toBeTruthy();
    expect(screen.queryByText('Não está em streaming no Brasil agora.')).toBeNull();
  });

  test('exibe média e contagem do Assiste Aí na faixa de notas a partir das avaliações dos usuários', async () => {
    mockUseTituloDetalhes.mockReturnValue(
      criarQueryResultado<DetalhesTitulo>({ data: OPPENHEIMER }) as unknown as ReturnType<
        typeof useTituloDetalhes
      >,
    );
    mockUseNotasExternas.mockReturnValue(
      criarQueryResultado<NotasExternas | null>({
        data: NOTAS_OPPENHEIMER,
      }) as unknown as ReturnType<typeof useNotasExternas>,
    );
    mockUseAvaliacoesComunidadeTitulo.mockReturnValue(
      criarQueryResultado<AvaliacaoComunidadeTitulo[]>({
        data: [
          {
            id: 'av-1',
            userId: 'u-1',
            displayName: 'Ana',
            avatarUrl: null,
            seasonNumber: null,
            score: 8,
            scoreStory: null,
            scoreActing: null,
            scoreAudiovisual: null,
            comment: 'Muito bom',
            watchedOn: '2026-12-10',
            updatedAt: '2026-12-10T12:00:00Z',
          },
          {
            id: 'av-2',
            userId: 'u-2',
            displayName: 'Beto',
            avatarUrl: null,
            seasonNumber: null,
            score: 9,
            scoreStory: null,
            scoreActing: null,
            scoreAudiovisual: null,
            comment: null,
            watchedOn: '2026-12-11',
            updatedAt: '2026-12-11T12:00:00Z',
          },
        ],
      }) as unknown as ReturnType<typeof useAvaliacoesComunidadeTitulo>,
    );

    await renderizarTela();

    expect(screen.getByText('8,5')).toBeTruthy();
    expect(screen.getByText('Assiste Aí · 2 avaliações')).toBeTruthy();
  });

  test('série só com uma temporada vista parece usada e mantém Já assisti', async () => {
    mockUseLocalSearchParams.mockReturnValue({ tipo: 'serie', id: '60574' });
    mockUseTituloDetalhes.mockReturnValue(
      criarQueryResultado<DetalhesTitulo>({
        data: PEAKY_BLINDERS,
      }) as unknown as ReturnType<typeof useTituloDetalhes>,
    );
    mockUseNotasExternas.mockReturnValue(
      criarQueryResultado<NotasExternas | null>({ data: null }) as unknown as ReturnType<
        typeof useNotasExternas
      >,
    );
    mockUseEstadoTitulo.mockReturnValue({
      registros: [
        {
          id: 'r-t2',
          user_id: 'u1',
          media_type: 'tv',
          tmdb_id: 60574,
          season_number: 2,
          score: 8,
          score_story: null,
          score_acting: null,
          score_audiovisual: null,
          comment: null,
          watched_on: '2026-12-17',
          created_at: '',
          updated_at: '',
        },
      ],
      naLista: false,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });

    await renderizarTela();

    expect(screen.getByLabelText('Visto')).toBeTruthy();
    expect(screen.queryByTestId('picote-ingresso')).toBeNull();
    expect(screen.getByRole('button', { name: 'Já assisti' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Desmarcar' })).toBeNull();
  });

  test('marcação pendente não anima o carimbo de outro título já assistido', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const timing = jest.spyOn(Animated, 'timing');
    mockMarcarAssistido.mockReturnValue(new Promise(() => {}));
    const comTitulo = (data: DetalhesTitulo) =>
      mockUseTituloDetalhes.mockReturnValue(
        criarQueryResultado<DetalhesTitulo>({ data }) as unknown as ReturnType<
          typeof useTituloDetalhes
        >,
      );
    comTitulo(OPPENHEIMER);
    mockUseNotasExternas.mockReturnValue(
      criarQueryResultado<NotasExternas | null>({ data: null }) as unknown as ReturnType<
        typeof useNotasExternas
      >,
    );
    const { rerender } = await renderizarTela();
    await fireEvent.press(screen.getByRole('button', { name: 'Já assisti' }));

    mockUseLocalSearchParams.mockReturnValue({ tipo: 'serie', id: '60574' });
    comTitulo(PEAKY_BLINDERS);
    mockUseEstadoTitulo.mockReturnValue({
      registros: [
        {
          id: 'r-serie',
          user_id: 'u1',
          media_type: 'tv',
          tmdb_id: 60574,
          season_number: null,
          score: 9,
          score_story: null,
          score_acting: null,
          score_audiovisual: null,
          comment: null,
          watched_on: '2026-12-16',
          created_at: '',
          updated_at: '',
        },
      ],
      naLista: false,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });
    await rerender(
      <ThemeProvider>
        <TituloScreen />
      </ThemeProvider>,
    );

    expect(screen.getByLabelText('Visto')).toBeTruthy();
    expect(timing).not.toHaveBeenCalled();
  });
});
