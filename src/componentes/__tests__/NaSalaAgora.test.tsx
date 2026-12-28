import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { useAssistindoAgoraFeed, type ItemFeed } from '../../dados/consultas/assistindo';
import { useGrupos } from '../../dados/consultas/conversa';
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
jest.mock('../../dados/consultas/assistindo', () => ({
  useAssistindoAgoraFeed: jest.fn(),
}));
jest.mock('../../dados/consultas/conversa', () => ({ useGrupos: jest.fn() }));

const item = (extra: Partial<ItemFeed> = {}): ItemFeed => ({
  userId: 'u1',
  nome: 'Bia',
  avatarUrl: null,
  mediaType: 'tv',
  tmdbId: 1,
  ponto: { temporada: 2, episodio: 5 },
  updatedAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
  title: 'Dark',
  posterPath: null,
  grupo: 'Terror',
  ...extra,
});

const refetch = jest.fn();
function feed(extra: object) {
  (useAssistindoAgoraFeed as jest.Mock).mockReturnValue({
    itens: [],
    isLoading: false,
    isError: false,
    refetch,
    atualizadoEm: Date.now(),
    ...extra,
  });
}
const abrir = () =>
  render(
    <ThemeProvider>
      <NaSalaAgora />
    </ThemeProvider>,
  );

const grupo = (extra: object = {}) => ({
  nome: 'Terror',
  aprovado: true,
  souMembro: true,
  mediaType: 'tv',
  tmdbId: 1,
  ...extra,
});
const refetchGrupos = jest.fn();
function meusGrupos(grupos: object[], extra: object = {}) {
  (useGrupos as jest.Mock).mockReturnValue({
    grupos,
    isLoading: false,
    isError: false,
    refetch: refetchGrupos,
    ...extra,
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  meusGrupos([grupo(), grupo({ mediaType: 'movie', tmdbId: 2 })]);
});

test('mostra pessoa, título e tempo; o cartão abre o título', async () => {
  feed({
    itens: [
      item(),
      item({
        userId: 'u2',
        nome: 'Caio',
        mediaType: 'movie',
        tmdbId: 2,
        ponto: null,
        title: 'Duna',
      }),
    ],
  });
  await abrir();

  for (const texto of ['Na sala agora', 'Bia', 'Dark', 'Caio', 'Duna']) {
    expect(screen.getByText(texto)).toBeTruthy();
  }
  expect(screen.getAllByText(/há 2 h/)).toHaveLength(2);
  await fireEvent.press(screen.getByRole('button', { name: 'Abrir Dark' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Abrir Duna' }));
  expect(mockPush.mock.calls).toEqual([['/titulo/serie/1'], ['/titulo/filme/2']]);
});

test('o tempo acompanha a hora da última leitura', async () => {
  const marcado = Date.now() - 5 * 60_000;
  const itens = [item({ updatedAt: new Date(marcado).toISOString() })];
  feed({ itens, atualizadoEm: marcado + 5 * 60_000 });
  const { rerender } = await abrir();
  expect(screen.getByText('há 5 min')).toBeTruthy();

  feed({ itens, atualizadoEm: marcado + 3 * 3600_000 });
  await rerender(
    <ThemeProvider>
      <NaSalaAgora />
    </ThemeProvider>,
  );
  expect(screen.getByText('há 3 h')).toBeTruthy();
});

test('sem ninguém avisa que a sala está vazia', async () => {
  feed({});
  await abrir();
  expect(screen.getByText(/Ninguém dos seus grupos/)).toBeTruthy();
});

test('falha mostra Tentar novamente', async () => {
  feed({ isError: true });
  await abrir();
  await fireEvent.press(screen.getByRole('button', { name: 'Tentar novamente' }));
  expect(refetch).toHaveBeenCalled();
});

test('título sem grupo meu não aparece, mesmo de quem divide outro grupo comigo', async () => {
  meusGrupos([grupo({ nome: 'Harry Potter', tmdbId: 9 })]);
  feed({ itens: [item({ title: 'Dexter', grupo: 'Harry Potter' })] });
  await abrir();
  expect(screen.queryByText('Dexter')).toBeNull();
  expect(screen.getByText(/Ninguém dos seus grupos/)).toBeTruthy();
});

test('enquanto os grupos carregam não diz que a sala está vazia', async () => {
  meusGrupos([], { isLoading: true });
  feed({ itens: [item()] });
  await abrir();
  expect(screen.queryByText(/Ninguém dos seus grupos/)).toBeNull();
});

test('falha ao ler os grupos também deixa tentar de novo', async () => {
  meusGrupos([], { isError: true });
  feed({ itens: [item()] });
  await abrir();
  await fireEvent.press(screen.getByRole('button', { name: 'Tentar novamente' }));
  expect(refetchGrupos).toHaveBeenCalled();
});
