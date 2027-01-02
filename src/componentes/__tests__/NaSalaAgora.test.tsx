import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { useAssistindoAgoraFeed, type ItemFeed } from '../../dados/consultas/assistindo';
import { ThemeProvider } from '../../temas/ThemeProvider';
import { NaSalaAgora } from '../NaSalaAgora';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
  useFocusEffect: jest.fn(),
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../../temas/useReduzirMovimento', () => ({
  useReduzirMovimento: () => true,
}));
jest.mock('../../dados/consultas/assistindo', () => ({
  useAssistindoAgoraFeed: jest.fn(),
}));

const BASE_MS = Date.UTC(2027, 0, 2, 12, 0, 0);

const item = (extra: Partial<ItemFeed> = {}): ItemFeed => ({
  userId: 'u1',
  nome: 'Bia',
  avatarUrl: null,
  mediaType: 'tv',
  tmdbId: 1,
  ponto: { temporada: 2, episodio: 5 },
  updatedAt: new Date(BASE_MS - 40 * 60_000).toISOString(),
  title: 'Dark',
  posterPath: null,
  grupo: null,
  ...extra,
});

const refetch = jest.fn();
function feed(extra: object) {
  (useAssistindoAgoraFeed as jest.Mock).mockReturnValue({
    itens: [],
    isLoading: false,
    isError: false,
    refetch,
    atualizadoEm: BASE_MS,
    ...extra,
  });
}

const abrir = () =>
  render(
    <ThemeProvider>
      <NaSalaAgora />
    </ThemeProvider>,
  );

beforeEach(() => {
  jest.clearAllMocks();
});

test('mostra título Na sala, até 6 ingressos, selo assistindo vs intervalo e botão Ver todos', async () => {
  const oitoItens: ItemFeed[] = Array.from({ length: 8 }, (_, idx) =>
    item({
      userId: `u${idx + 1}`,
      nome: `Pessoa ${idx + 1}`,
      mediaType: idx % 2 === 0 ? 'movie' : 'tv',
      tmdbId: idx + 1,
      ponto: idx % 2 === 0 ? null : { temporada: 2, episodio: idx + 1 },
      title: `Obra ${idx + 1}`,
      // Primeiros 4 dentro de 3h (assistindo), demais acima de 3h (no intervalo)
      updatedAt: new Date(
        BASE_MS - (idx < 4 ? (idx + 1) * 30 * 60_000 : (idx + 1) * 3600_000),
      ).toISOString(),
    }),
  );

  feed({ itens: oitoItens });
  await abrir();

  expect(screen.getByText('Na sala')).toBeTruthy();
  expect(screen.getByText('Ver todos (8)')).toBeTruthy();
  expect(screen.getByText('Pessoa 1')).toBeTruthy();
  expect(screen.getByText('Pessoa 6')).toBeTruthy();
  expect(screen.queryByText('Pessoa 7')).toBeNull();

  expect(screen.getAllByTestId('selo-assistindo')).toHaveLength(4);
  expect(screen.getAllByTestId('selo-intervalo')).toHaveLength(2);

  await fireEvent.press(
    screen.getByRole('button', {
      name: 'Pessoa 1, Obra 1, assistindo, há 30 min. Abrir o título',
    }),
  );
  await fireEvent.press(
    screen.getByRole('button', {
      name: 'Pessoa 2, Obra 2, assistindo, há 1 h. Abrir o título',
    }),
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Ver todos (8)' }));

  expect(mockPush.mock.calls).toEqual([
    ['/titulo/filme/1'],
    ['/titulo/serie/2'],
    ['/assistindo'],
  ]);
});

test('mostra qualquer pessoa do app mesmo sem grupo em comum', async () => {
  feed({
    itens: [item({ nome: 'Carla', title: 'Maré de Vidro', grupo: null, ponto: null })],
  });
  await abrir();

  expect(screen.getByText('Carla')).toBeTruthy();
  expect(screen.getByText('Maré de Vidro')).toBeTruthy();
  expect(screen.getByText('Filme')).toBeTruthy();
});

test('o tempo acompanha a hora da última leitura', async () => {
  const marcado = BASE_MS - 5 * 60_000;
  const itens = [item({ updatedAt: new Date(marcado).toISOString() })];
  feed({ itens, atualizadoEm: marcado + 5 * 60_000 });
  const { rerender } = await abrir();
  expect(screen.getByText('há 5 min')).toBeTruthy();

  feed({ itens, atualizadoEm: marcado + 5 * 3600_000 });
  await rerender(
    <ThemeProvider>
      <NaSalaAgora />
    </ThemeProvider>,
  );
  expect(screen.getByText('há 5 h')).toBeTruthy();
  expect(screen.getByTestId('selo-intervalo')).toBeTruthy();
});

test('sem ninguém exibe o cartão A sala está vazia com botão Buscar um título', async () => {
  feed({});
  await abrir();

  expect(screen.getByTestId('sala-vazia')).toBeTruthy();
  expect(screen.getByText('A sala está vazia')).toBeTruthy();
  expect(screen.queryByText(/Ver todos/)).toBeNull();

  await fireEvent.press(screen.getByRole('button', { name: 'Buscar um título' }));
  expect(mockPush).toHaveBeenCalledWith('/');
});

test('enquanto carrega não exibe A sala está vazia', async () => {
  feed({ isLoading: true });
  await abrir();
  expect(screen.queryByTestId('sala-vazia')).toBeNull();
});

test('falha mostra Tentar novamente', async () => {
  feed({ isError: true });
  await abrir();
  await fireEvent.press(screen.getByRole('button', { name: 'Tentar novamente' }));
  expect(refetch).toHaveBeenCalled();
});
