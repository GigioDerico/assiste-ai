import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { useRankingSelos } from '../../../src/dados/consultas/selos';
import { useSession } from '../../../src/dados/sessao';
import type { ItemRankingSelo } from '../../../src/dominio/selos';
import { ThemeProvider } from '../../../src/temas/ThemeProvider';
import * as responsivo from '../../../src/temas/useResponsivo';
import EmCartazScreen from '../em-cartaz';

const mockPush = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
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

jest.mock('../../../src/dados/consultas/selos', () => ({
  useRankingSelos: jest.fn(),
}));

jest.mock('../../../src/dados/sessao', () => ({
  useSession: jest.fn(),
}));

const mockUseRankingSelos = useRankingSelos as jest.MockedFunction<
  typeof useRankingSelos
>;
const mockUseSession = useSession as jest.MockedFunction<typeof useSession>;

const ITENS_RANKING: ItemRankingSelo[] = [
  {
    tipo: 'filme',
    tmdbId: 693134,
    temporada: null,
    total: 4,
    ultimoSelo: new Date().toISOString(),
    quem: [
      { userId: 'u2', displayName: 'Ana', avatarUrl: null },
      { userId: 'u1', displayName: 'Giorgio', avatarUrl: null },
      { userId: 'u3', displayName: 'Beto', avatarUrl: null },
      { userId: 'u4', displayName: 'Carla', avatarUrl: null },
    ],
    title: 'Duna: Parte Dois',
    year: 2024,
    posterPath: '/duna2.jpg',
  },
  {
    tipo: 'temporada',
    tmdbId: 95396,
    temporada: 1,
    total: 2,
    ultimoSelo: new Date().toISOString(),
    quem: [{ userId: 'u2', displayName: 'Ana', avatarUrl: null }],
    title: 'Ruptura',
    year: 2022,
    posterPath: '/ruptura.jpg',
  },
];

async function renderizarEmCartaz() {
  return render(
    <ThemeProvider>
      <EmCartazScreen />
    </ThemeProvider>,
  );
}

describe('Tela Em cartaz (app/(abas)/em-cartaz.tsx)', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    jest.spyOn(responsivo, 'useResponsivo').mockReturnValue({
      largura: 1280,
      altura: 800,
      ehDesktop: true,
      ehTelaLarga: true,
    });

    mockUseSession.mockReturnValue({
      sessao: { user: { id: 'u1', email: 'g@exemplo.com' } },
    } as unknown as ReturnType<typeof useSession>);

    mockUseRankingSelos.mockReturnValue({
      data: ITENS_RANKING,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    } as unknown as ReturnType<typeof useRankingSelos>);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('renderiza título, 4 abas de período, ranking em formato ingresso e navega para filme/temporada', async () => {
    await renderizarEmCartaz();

    expect(screen.getByText('Em cartaz')).toBeTruthy();
    expect(
      screen.getByText('O que a turma mais recomendou com o selo Assiste Aí.'),
    ).toBeTruthy();

    const abaSemana = screen.getByRole('tab', { name: 'Semana' });
    const abaMes = screen.getByRole('tab', { name: 'Mês' });
    const abaAno = screen.getByRole('tab', { name: 'Ano' });
    const abaSempre = screen.getByRole('tab', { name: 'Sempre' });

    expect(abaSemana.props.accessibilityState?.selected).toBe(true);
    expect(abaMes.props.accessibilityState?.selected).toBe(false);
    expect(mockUseRankingSelos).toHaveBeenCalledWith('semana', 50);

    expect(screen.getByText('1º')).toBeTruthy();
    expect(screen.getByText('Duna: Parte Dois')).toBeTruthy();
    expect(screen.getByText('Você, Ana e mais 2')).toBeTruthy();

    expect(screen.getByText('2º')).toBeTruthy();
    expect(screen.getByText('Ruptura · Temporada 1')).toBeTruthy();

    await fireEvent.press(screen.getByText('Duna: Parte Dois'));
    expect(mockPush).toHaveBeenCalledWith('/titulo/filme/693134');

    await fireEvent.press(screen.getByText('Ruptura · Temporada 1'));
    expect(mockPush).toHaveBeenCalledWith('/titulo/serie/95396?temporada=1');

    await fireEvent.press(abaMes);
    expect(mockUseRankingSelos).toHaveBeenLastCalledWith('mes', 50);

    await fireEvent.press(abaAno);
    expect(mockUseRankingSelos).toHaveBeenLastCalledWith('ano', 50);

    await fireEvent.press(abaSempre);
    expect(mockUseRankingSelos).toHaveBeenLastCalledWith('sempre', 50);
    expect(
      screen.getByText('Todos os selos desde o começo do app.'),
    ).toBeTruthy();
  });

  test('exibe estado vazio com link para a Bilheteria quando não há selos no período', async () => {
    mockUseRankingSelos.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    } as unknown as ReturnType<typeof useRankingSelos>);

    await renderizarEmCartaz();

    expect(screen.getByText('Nenhum selo neste período ainda.')).toBeTruthy();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Ir para a Bilheteria' }),
    );
    expect(mockPush).toHaveBeenCalledWith('/');
  });
});
