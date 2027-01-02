import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { useToggleQueroAssistir } from '../../../src/dados/consultas/avaliacoes';
import { useAssistidos, useQueroAssistir } from '../../../src/dados/consultas/listas';
import { ThemeProvider } from '../../../src/temas/ThemeProvider';
import * as responsivo from '../../../src/temas/useResponsivo';
import ListasScreen from '../listas';

const mockPush = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  useLocalSearchParams: () => ({}),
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

jest.mock('../../../src/dados/consultas/listas', () => ({
  useAssistidos: jest.fn(),
  useQueroAssistir: jest.fn(),
}));

jest.mock('../../../src/dados/consultas/avaliacoes', () => ({
  useToggleQueroAssistir: jest.fn(),
}));

jest.mock('../../../src/dados/consultas/reprise', () => ({
  useColecaoReprises: jest.fn(() => ({ data: undefined })),
}));

const mockAssistindo = jest.fn(() => ({ itens: [] as unknown[], total: 0 }));
jest.mock('../../../src/dados/consultas/assistindo', () => ({
  useAssistindoAgora: () => mockAssistindo(),
  useMarcarAssistindo: () => ({ mutateAsync: jest.fn(), isPending: false }),
  usePararAssistindo: () => ({ mutateAsync: jest.fn(), isPending: false }),
}));

const mockUseAcoesCardTitulo = jest.fn();
jest.mock('../../../src/dados/consultas/acoesCard', () => ({
  useAcoesCardTitulo: () => mockUseAcoesCardTitulo(),
}));

jest.mock('../../../src/componentes/ModalClassificarRapido', () => ({
  ModalClassificarRapido: () => null,
}));

const mockUseAssistidos = useAssistidos as jest.MockedFunction<typeof useAssistidos>;
const mockUseQueroAssistir = useQueroAssistir as jest.MockedFunction<
  typeof useQueroAssistir
>;
const mockUseToggleQueroAssistir = useToggleQueroAssistir as jest.MockedFunction<
  typeof useToggleQueroAssistir
>;

async function renderizarListas() {
  return render(
    <ThemeProvider>
      <ListasScreen />
    </ThemeProvider>,
  );
}

describe('Tela 6 · Minhas listas (app/(abas)/listas.tsx)', () => {
  let mockMutateToggle: jest.Mock;

  test('aba Em exibição mostra a lista e leva ao título', async () => {
    mockAssistindo.mockReturnValue({
      total: 1,
      itens: [
        {
          mediaType: 'tv',
          tmdbId: 1,
          title: 'Dark',
          year: 2017,
          posterPath: null,
          ponto: { temporada: 2, episodio: 5 },
          temporadas: [],
          updatedAt: new Date().toISOString(),
        },
      ],
    });
    await renderizarListas();

    await fireEvent.press(screen.getByRole('tab', { name: 'Em exibição (1)' }));

    expect(screen.getByText('T2 E5')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir Dark' }));
    expect(mockPush).toHaveBeenCalledWith('/titulo/serie/1');
  });

  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    jest.spyOn(responsivo, 'useResponsivo').mockReturnValue({
      largura: 1280,
      altura: 800,
      ehDesktop: true,
      ehTelaLarga: true,
    });

    mockMutateToggle = jest.fn().mockResolvedValue(false);
    mockUseToggleQueroAssistir.mockReturnValue({
      mutateAsync: mockMutateToggle,
      isPending: false,
    } as unknown as ReturnType<typeof useToggleQueroAssistir>);

    mockUseAcoesCardTitulo.mockReturnValue({
      estadoTitulos: { mapaEstados: new Map(), isLoading: false },
      meusSelos: { temSelo: () => false, isLoading: false },
      itemClassificar: null,
      fecharClassificar: jest.fn(),
      construirAcoesCard: (item: { mediaType: 'movie' | 'tv'; tmdbId: number }) => ({
        mediaType: item.mediaType,
        naLista: true,
        assistido: false,
        seloDado: false,
        ocupado: false,
        onAlternarQueroAssistir: () =>
          mockMutateToggle({
            mediaType: item.mediaType,
            tmdbId: item.tmdbId,
            naListaAtual: true,
          }),
        onAlternarAssistido: jest.fn(),
        onAlternarSelo: jest.fn(),
      }),
    });

    mockUseAssistidos.mockReturnValue({
      itens: [
        {
          mediaType: 'movie',
          tmdbId: 872585,
          title: 'Oppenheimer',
          year: 2023,
          posterPath: '/opp.jpg',
          score: 9,
          temporadaNota: null,
          rotuloNota: '9',
          watchedOn: '2026-12-16',
        },
        {
          mediaType: 'tv',
          tmdbId: 136315,
          title: 'O Urso',
          year: 2022,
          posterPath: '/urso.jpg',
          score: 8,
          temporadaNota: 2,
          rotuloNota: 'T2 · nota 8',
          watchedOn: '2026-12-12',
        },
      ],
      total: 2,
      mediaNotas: 8.5,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });

    mockUseQueroAssistir.mockReturnValue({
      itens: [
        {
          mediaType: 'tv',
          tmdbId: 95396,
          title: 'Ruptura',
          year: 2022,
          posterPath: '/ruptura.jpg',
          seasonCount: 2,
          addedAt: '2026-12-17T10:00:00.000Z',
        },
      ],
      total: 1,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('renderiza Assistidos com resumo, média, badges de nota (incluindo temporada) e navega ao título (L1, L2, L4)', async () => {
    await renderizarListas();

    expect(screen.getByText('Programação')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Sessões vistas (2)' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Próximas atrações (1)' })).toBeTruthy();
    expect(
      screen.getByText('2 títulos · média das suas notas 8,5 · mais recentes primeiro'),
    ).toBeTruthy();

    expect(screen.getByText('Oppenheimer')).toBeTruthy();
    expect(screen.getByText('9')).toBeTruthy();
    expect(screen.getByText('O Urso')).toBeTruthy();
    expect(screen.getByText('T2 · 8')).toBeTruthy();

    await fireEvent.press(screen.getByText('O Urso'));
    expect(mockPush).toHaveBeenCalledWith('/titulo/serie/136315');
  });

  test('no celular carimba só as linhas assistidas e diz Visto no rótulo', async () => {
    jest.spyOn(responsivo, 'useResponsivo').mockReturnValue({
      largura: 390,
      altura: 844,
      ehDesktop: false,
      ehTelaLarga: false,
    });

    await renderizarListas();

    expect(screen.getAllByTestId('carimbo-visto')).toHaveLength(2);
    expect(
      screen.getByRole('button', { name: /^Oppenheimer\..*Nota 9\. Visto$/ }),
    ).toBeTruthy();

    await fireEvent.press(screen.getByRole('tab', { name: 'Próximas atrações (1)' }));
    expect(screen.queryByTestId('carimbo-visto')).toBeNull();
  });

  test('alterna para Quero assistir, remove item direto na aba sem abrir título e exibe estado vazio (L1, L3)', async () => {
    await renderizarListas();

    await fireEvent.press(screen.getByRole('tab', { name: 'Próximas atrações (1)' }));

    expect(screen.getByText('1 título · os incluídos por último primeiro')).toBeTruthy();
    expect(screen.getByText('Ruptura')).toBeTruthy();
    expect(screen.getByText('Série · 2022 · 2 temporadas')).toBeTruthy();

    const botaoTirar = screen.getByRole('button', {
      name: 'Tirar Ruptura de Próximas atrações',
    });
    expect(StyleSheet.flatten(botaoTirar.props.style).minHeight).toBeUndefined();

    await fireEvent.press(botaoTirar);
    expect(mockMutateToggle).toHaveBeenCalledWith({
      mediaType: 'tv',
      tmdbId: 95396,
      naListaAtual: true,
    });
    expect(mockPush).not.toHaveBeenCalled();

    mockUseQueroAssistir.mockReturnValue({
      itens: [],
      total: 0,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });
    await renderizarListas();
    await fireEvent.press(screen.getByRole('tab', { name: 'Próximas atrações (0)' }));
    expect(
      screen.getByText(
        'Sua lista está vazia. Use Quero assistir na página de um título.',
      ),
    ).toBeTruthy();
  });

  test('com listas vazias não exibe NaN no resumo', async () => {
    mockUseAssistidos.mockReturnValue({
      itens: [],
      total: 0,
      mediaNotas: null,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });

    await renderizarListas();

    expect(screen.getByText('Nenhum título assistido ainda')).toBeTruthy();
    expect(screen.queryByText(/NaN/)).toBeNull();
  });
});
