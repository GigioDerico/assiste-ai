import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';

import {
  useAssistindoAgoraFeed,
  type ItemFeed,
} from '../../src/dados/consultas/assistindo';
import { ThemeProvider } from '../../src/temas/ThemeProvider';
import AssistindoScreen from '../assistindo';

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    back: mockBack,
    replace: mockReplace,
    canGoBack: () => true,
  }),
  useFocusEffect: jest.fn(),
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('../../src/componentes/ShellWeb', () => ({
  ShellWeb: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('../../src/temas/useReduzirMovimento', () => ({
  useReduzirMovimento: () => true,
}));

jest.mock('../../src/dados/consultas/assistindo', () => ({
  useAssistindoAgoraFeed: jest.fn(),
}));

const BASE_MS = Date.UTC(2027, 0, 2, 12, 0, 0);

const criarItem = (extra: Partial<ItemFeed>): ItemFeed => ({
  userId: 'u1',
  nome: 'Carla',
  avatarUrl: null,
  mediaType: 'movie',
  tmdbId: 10,
  ponto: null,
  updatedAt: new Date(BASE_MS - 12 * 60_000).toISOString(),
  title: 'Maré de Vidro',
  posterPath: null,
  grupo: null,
  ...extra,
});

const refetch = jest.fn();

function configurarFeed(extra: object) {
  (useAssistindoAgoraFeed as jest.Mock).mockReturnValue({
    itens: [],
    isLoading: false,
    isError: false,
    refetch,
    atualizadoEm: BASE_MS,
    ...extra,
  });
}

beforeEach(() => {
  jest.clearAllMocks();
});

test('separa quem marcou nas últimas 3 horas (Assistindo) de quem está No intervalo', async () => {
  configurarFeed({
    itens: [
      criarItem({
        userId: 'u1',
        nome: 'Carla',
        title: 'Maré de Vidro',
        updatedAt: new Date(BASE_MS - 12 * 60_000).toISOString(),
      }),
      criarItem({
        userId: 'u2',
        nome: 'Diego',
        mediaType: 'tv',
        tmdbId: 20,
        ponto: { temporada: 1, episodio: 3 },
        title: 'Estação Penumbra',
        updatedAt: new Date(BASE_MS - 5 * 3600_000).toISOString(),
      }),
    ],
  });

  await render(
    <ThemeProvider>
      <AssistindoScreen />
    </ThemeProvider>,
  );

  expect(screen.getByText('Na sala')).toBeTruthy();
  expect(screen.getByText('Assistindo')).toBeTruthy();
  expect(screen.getByText('Marcaram nas últimas 3 horas.')).toBeTruthy();
  expect(screen.getByText('No intervalo')).toBeTruthy();
  expect(
    screen.getByText('Marcaram há mais de 3 horas. Sai da lista depois de 7 dias.'),
  ).toBeTruthy();

  expect(screen.getByText('Carla')).toBeTruthy();
  expect(screen.getByText('Diego')).toBeTruthy();
  expect(screen.getByText('T1 E3')).toBeTruthy();
  expect(screen.getAllByTestId('selo-assistindo')).toHaveLength(1);
  expect(screen.getAllByTestId('selo-intervalo')).toHaveLength(1);

  await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));
  expect(mockBack).toHaveBeenCalledTimes(1);
});

test('exibe SalaVazia quando não há ninguém nos últimos 7 dias', async () => {
  configurarFeed({ itens: [] });

  await render(
    <ThemeProvider>
      <AssistindoScreen />
    </ThemeProvider>,
  );

  expect(screen.getByTestId('sala-vazia')).toBeTruthy();
  expect(screen.getByText('A sala está vazia')).toBeTruthy();
  expect(screen.queryByText('Assistindo')).toBeNull();
  expect(screen.queryByText('No intervalo')).toBeNull();
});
