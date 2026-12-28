import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { useAcoesGrupo, useGrupos } from '../../dados/consultas/conversa';
import { ThemeProvider } from '../../temas/ThemeProvider';
import { GruposDoTitulo } from '../GruposDoTitulo';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../../dados/consultas/conversa', () => ({
  useGrupos: jest.fn(),
  useAcoesGrupo: jest.fn(),
}));

const entrar = jest.fn().mockResolvedValue(undefined);
const grupo = (extra: object) => ({
  id: 'g1',
  nome: 'Terror',
  aprovado: true,
  souMembro: false,
  membros: 2,
  mediaType: 'tv',
  tmdbId: 1,
  ...extra,
});

async function abrir(grupos: object[]) {
  (useGrupos as jest.Mock).mockReturnValue({ grupos });
  (useAcoesGrupo as jest.Mock).mockReturnValue({ entrar });
  await render(
    <ThemeProvider>
      <GruposDoTitulo mediaType="tv" tmdbId={1} />
    </ThemeProvider>,
  );
}

beforeEach(() => jest.clearAllMocks());

test('sem sala aprovada para o título não mostra nada', async () => {
  await abrir([grupo({ aprovado: false }), grupo({ id: 'g2', mediaType: 'movie' })]);
  expect(screen.queryByText('Sala de chat')).toBeNull();
});

test('quem é membro abre direto; quem não é entra e abre', async () => {
  await abrir([
    grupo({ souMembro: true }),
    grupo({ id: 'g2', nome: 'Teorias', membros: 1 }),
  ]);
  await fireEvent.press(screen.getByRole('button', { name: 'Abrir sala Terror' }));
  expect(entrar).not.toHaveBeenCalled();
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: 'Entrar na sala Teorias' }));
  });
  expect(entrar).toHaveBeenCalledWith('g2');
  expect(mockPush.mock.calls).toEqual([['/grupo/g1'], ['/grupo/g2']]);
});

test('mostra as pessoas conversando e explica para que serve a sala', async () => {
  await abrir([grupo({ souMembro: true })]);
  expect(
    screen.getByTestId('pessoas-conversando', { includeHiddenElements: true }),
  ).toBeTruthy();
  expect(screen.getByText('Converse com quem também curte esta série.')).toBeTruthy();
  expect(screen.getByRole('header', { name: 'Sala de chat' })).toBeTruthy();
});
