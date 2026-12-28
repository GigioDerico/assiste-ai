import React from 'react';
import { AccessibilityInfo, Animated } from 'react-native';
import { act, render, screen, waitFor } from '@testing-library/react-native';

import { ThemeProvider } from '../../temas/ThemeProvider';
import { PessoasConversando } from '../PessoasConversando';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const start = jest.fn();
const stop = jest.fn();

function abrir() {
  return render(
    <ThemeProvider>
      <PessoasConversando />
    </ThemeProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  jest
    .spyOn(Animated, 'loop')
    .mockReturnValue({ start, stop, reset: jest.fn() } as Animated.CompositeAnimation);
});

afterEach(() => jest.restoreAllMocks());

test('os balões se alternam em ciclo e param ao sair da tela', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  const { unmount } = await abrir();
  await waitFor(() => expect(start).toHaveBeenCalledTimes(1));
  await unmount();
  expect(stop).toHaveBeenCalledTimes(1);
});

test('com reduzir movimento os dois balões ficam parados e visíveis', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  await abrir();
  await act(async () => {});
  expect(start).not.toHaveBeenCalled();
  for (const id of ['balao-esquerda', 'balao-direita']) {
    expect(screen.getByTestId(id, { includeHiddenElements: true })).toHaveStyle({
      opacity: 1,
    });
  }
});

test('o desenho é decorativo e não é lido pelo leitor de tela', async () => {
  await abrir();
  expect(screen.queryByTestId('pessoas-conversando')).toBeNull();
  expect(
    screen.getByTestId('pessoas-conversando', { includeHiddenElements: true }),
  ).toBeTruthy();
});
