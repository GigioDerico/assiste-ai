import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { useEstadoTitulosUsuario } from '../../../src/dados/consultas/listas';
import { usePessoa } from '../../../src/dados/consultas/pessoa';
import { useTraduzirTexto } from '../../../src/dados/consultas/titulo';
import { criarMapaEstadosUsuario } from '../../../src/dominio/listas';
import type { DetalhesPessoa } from '../../../src/dominio/pessoa';
import { ThemeProvider } from '../../../src/temas/ThemeProvider';
import * as responsivo from '../../../src/temas/useResponsivo';
import PessoaScreen from '../[id]';

const mockBack = jest.fn();
const mockReplace = jest.fn();
const mockPush = jest.fn();
const mockCanGoBack = jest.fn();
const mockUseLocalSearchParams = jest.fn();
const mockRegistrarVisto = jest.fn();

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

jest.mock('../../../src/dados/consultas/pessoa', () => ({
  usePessoa: jest.fn(),
}));

jest.mock('../../../src/dados/consultas/listas', () => ({
  useEstadoTitulosUsuario: jest.fn(),
}));

jest.mock('../../../src/dados/consultas/acoesCard', () => {
  const { useEstadoTitulosUsuario: useEstados } = require('../../../src/dados/consultas/listas');
  const { chaveTitulo } = require('../../../src/dominio/listas');
  return {
    useAcoesCardTitulo: () => {
      const estadoTitulos = useEstados();
      return {
        estadoTitulos,
        meusSelos: { temSelo: () => false, isLoading: false },
        itemClassificar: null,
        fecharClassificar: jest.fn(),
        construirAcoesCard: (item: {
          mediaType: 'movie' | 'tv';
          tmdbId: number;
        }) => {
          const estado = estadoTitulos.mapaEstados.get(
            chaveTitulo(item.mediaType, item.tmdbId),
          );
          const assistido = Boolean(estado?.assistido);
          return {
            mediaType: item.mediaType,
            naLista: !assistido && Boolean(estado?.naLista),
            assistido,
            seloDado: false,
            ocupado: false,
            onAlternarQueroAssistir: jest.fn(),
            onAlternarAssistido: jest.fn(),
            onAlternarSelo: jest.fn(),
          };
        },
      };
    },
  };
});

jest.mock('../../../src/componentes/ModalClassificarRapido', () => ({
  ModalClassificarRapido: () => null,
}));

jest.mock('../../../src/dados/consultas/titulo', () => ({
  useTraduzirTexto: jest.fn(),
  useRegistrarVistoPorUltimo: mockRegistrarVisto,
}));

const mockUsePessoa = usePessoa as jest.MockedFunction<typeof usePessoa>;
const mockUseTraduzirTexto = useTraduzirTexto as jest.MockedFunction<typeof useTraduzirTexto>;
const mockUseEstadoTitulosUsuario = useEstadoTitulosUsuario as jest.MockedFunction<
  typeof useEstadoTitulosUsuario
>;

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

const CILLIAN_MURPHY: DetalhesPessoa = {
  id: 2037,
  name: 'Cillian Murphy',
  department: 'Ator',
  birthday: '1976-05-25',
  placeOfBirth: 'Douglas, Irlanda',
  profilePath: '/cillian.jpg',
  biography:
    'Irish actor who started his career in Cork theatre and won the Academy Award for Oppenheimer.',
  biographyNeedsTranslation: true,
  credits: [
    {
      mediaType: 'movie',
      tmdbId: 170,
      title: 'Extermínio',
      year: 2002,
      role: 'Jim',
      posterPath: '/28days.jpg',
      popularity: 98,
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
      popularity: 90,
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
      tmdbId: 1219685,
      title: 'Pequenas Coisas Como Estas',
      year: 2024,
      role: 'Bill Furlong',
      posterPath: '/small.jpg',
      popularity: 68,
    },
    {
      mediaType: 'movie',
      tmdbId: 999999,
      title: 'Filme Sem Data',
      year: null,
      role: 'Elenco',
      posterPath: null,
      popularity: 12,
    },
  ],
};

async function renderizarTela() {
  return render(
    <ThemeProvider>
      <PessoaScreen />
    </ThemeProvider>,
  );
}

describe('Tela 4 · Página da pessoa (app/pessoa/[id].tsx)', () => {
  let mockMutateAsync: jest.Mock<Promise<string>, [string]>;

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
    mockUseLocalSearchParams.mockReturnValue({ id: '2037' });
    mockMutateAsync = jest.fn<Promise<string>, [string]>();
    mockUseTraduzirTexto.mockReturnValue({
      mutateAsync: mockMutateAsync,
    } as unknown as ReturnType<typeof useTraduzirTexto>);
    mockUseEstadoTitulosUsuario.mockReturnValue({
      mapaEstados: new Map(),
      isLoading: false,
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('exibe carregamento e botão Voltar >= 44px', async () => {
    mockUsePessoa.mockReturnValue(
      criarQueryResultado<DetalhesPessoa>({ isLoading: true, isPending: true }) as unknown as ReturnType<
        typeof usePessoa
      >,
    );

    await renderizarTela();

    expect(screen.getByText('Carregando pessoa...')).toBeTruthy();
    const botaoVoltar = screen.getByRole('button', { name: 'Voltar' });
    const estiloVoltar = StyleSheet.flatten(botaoVoltar.props.style);
    expect(estiloVoltar.minWidth ?? estiloVoltar.width).toBeGreaterThanOrEqual(44);
    expect(estiloVoltar.minHeight ?? estiloVoltar.height).toBeGreaterThanOrEqual(44);
  });

  test('exibe erro e aciona refetch e fallback de voltar para /', async () => {
    const mockRefetch = jest.fn();
    mockCanGoBack.mockReturnValue(false);
    mockUsePessoa.mockReturnValue(
      criarQueryResultado<DetalhesPessoa>({
        isError: true,
        error: new Error('Falha na rede'),
        refetch: mockRefetch,
      }) as unknown as ReturnType<typeof usePessoa>,
    );

    await renderizarTela();

    expect(screen.getByText('Não foi possível carregar esta pessoa')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(mockRefetch).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));
    expect(mockReplace).toHaveBeenCalledWith('/');
  });

  test('renderiza Cillian Murphy com bio traduzível, 3 cards Conhecido por, filmografia deduplicada/ordenada e sem Vistos por último', async () => {
    mockMutateAsync.mockResolvedValue(
      'Ator irlandês que começou no teatro em Cork e venceu o Oscar por Oppenheimer.',
    );
    mockUsePessoa.mockReturnValue(
      criarQueryResultado<DetalhesPessoa>({ data: CILLIAN_MURPHY }) as unknown as ReturnType<
        typeof usePessoa
      >,
    );

    await renderizarTela();

    expect(mockRegistrarVisto).not.toHaveBeenCalled();

    expect(screen.getByLabelText('Foto de Cillian Murphy')).toBeTruthy();
    expect(screen.getByText('Cillian Murphy')).toBeTruthy();
    expect(
      screen.getByText('Ator · nasceu em 25 de maio de 1976, em Douglas, Irlanda'),
    ).toBeTruthy();

    expect(screen.getByText(CILLIAN_MURPHY.biography)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Traduzir' }));
    await waitFor(() => {
      expect(
        screen.getByText(
          'Ator irlandês que começou no teatro em Cork e venceu o Oscar por Oppenheimer.',
        ),
      ).toBeTruthy();
    });
    expect(screen.getByText('Traduzido automaticamente')).toBeTruthy();

    expect(screen.getByText('Conhecido por')).toBeTruthy();
    expect(screen.getAllByTestId('conhecido-por-card')).toHaveLength(3);

    expect(screen.getByText('Filmografia')).toBeTruthy();
    const linhasFilmografia = screen.getAllByTestId('filmografia-linha');
    expect(linhasFilmografia).toHaveLength(5);

    expect(screen.getByText(/J\. Robert Oppenheimer · Produção/)).toBeTruthy();
    expect(screen.getByText('–')).toBeTruthy();

    await fireEvent.press(linhasFilmografia[1]);
    expect(mockPush).toHaveBeenCalledWith('/titulo/filme/872585');

    await fireEvent.press(linhasFilmografia[2]);
    expect(mockPush).toHaveBeenCalledWith('/titulo/serie/60574');
  });

  test('omite bloco de biografia quando vazia e renderiza sidebar + tabela no desktop', async () => {
    jest.spyOn(responsivo, 'useResponsivo').mockReturnValue({
      largura: 1280,
      altura: 800,
      ehDesktop: true,
      ehTelaLarga: true,
    });
    mockUsePessoa.mockReturnValue(
      criarQueryResultado<DetalhesPessoa>({
        data: {
          ...CILLIAN_MURPHY,
          biography: '',
          biographyNeedsTranslation: false,
        },
      }) as unknown as ReturnType<typeof usePessoa>,
    );

    await renderizarTela();

    expect(screen.getByTestId('sidebar-desktop')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Traduzir' })).toBeNull();
    expect(screen.getByText('Ano')).toBeTruthy();
    expect(screen.getByText('Título')).toBeTruthy();
    expect(screen.getByText('Tipo')).toBeTruthy();
    expect(screen.getByText('Personagem')).toBeTruthy();
    expect(screen.getByText('Você')).toBeTruthy();
  });

  test('exibe estado do usuário na Filmografia (Sua nota N e Quero assistir) (P3)', async () => {
    jest.spyOn(responsivo, 'useResponsivo').mockReturnValue({
      largura: 1280,
      altura: 800,
      ehDesktop: true,
      ehTelaLarga: true,
    });
    mockUsePessoa.mockReturnValue(
      criarQueryResultado<DetalhesPessoa>({ data: CILLIAN_MURPHY }) as unknown as ReturnType<
        typeof usePessoa
      >,
    );
    mockUseEstadoTitulosUsuario.mockReturnValue({
      mapaEstados: criarMapaEstadosUsuario(
        [
          {
            mediaType: 'movie',
            tmdbId: 872585,
            title: 'Oppenheimer',
            year: 2023,
            posterPath: null,
            score: 9,
            temporadaNota: null,
            rotuloNota: '9',
            watchedOn: '2026-12-17',
          },
        ],
        [{ mediaType: 'movie', tmdbId: 1219685 }],
      ),
      isLoading: false,
    });

    await renderizarTela();

    expect(screen.getByText('Sua nota 9')).toBeTruthy();
    expect(screen.getByText('Quero assistir')).toBeTruthy();
  });
});
