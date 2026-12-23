import React from 'react';
import { AccessibilityInfo, Animated } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen, waitFor } from '@testing-library/react-native';

import { ThemeProvider } from '../../temas/ThemeProvider';
import { CarimboVisto, type CarimboVistoProps } from '../CarimboVisto';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

function carimbo(props: Partial<CarimboVistoProps> = {}) {
  return (
    <ThemeProvider>
      <CarimboVisto tamanho={76} {...props} />
    </ThemeProvider>
  );
}

/** Substitui `Animated.timing` por uma animação que termina assim que começa. */
function espiarAnimacao() {
  return jest.spyOn(Animated, 'timing').mockImplementation(
    () =>
      ({
        start: (fim?: (resultado: { finished: boolean }) => void) =>
          fim?.({ finished: true }),
        stop: () => {},
      }) as Animated.CompositeAnimation,
  );
}

describe('CarimboVisto', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('anuncia Visto', async () => {
    await render(carimbo());

    expect(screen.getByLabelText('Visto')).toBeTruthy();
    expect(screen.getByTestId('carimbo-visto').props.pointerEvents).toBe('none');
    expect(screen.getByTestId('carimbo-visto').props.accessibilityRole).toBe('image');
  });

  test('sem animar chama onFimAnimacao nunca', async () => {
    const onFim = jest.fn();
    const timing = espiarAnimacao();

    await render(carimbo({ animar: false, onFimAnimacao: onFim }));
    await act(async () => {});

    expect(onFim).not.toHaveBeenCalled();
    expect(timing).not.toHaveBeenCalled();
  });

  test('com reduzir movimento encerra na hora', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const timing = espiarAnimacao();
    const onFim = jest.fn();

    await render(carimbo({ animar: true, onFimAnimacao: onFim }));

    await waitFor(() => expect(onFim).toHaveBeenCalledTimes(1));
    expect(timing).not.toHaveBeenCalled();
  });

  test('anima uma única vez em 350 ms e avisa o fim', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const timing = espiarAnimacao();
    const onFim = jest.fn();

    const { rerender } = await render(
      carimbo({ animar: true, onFimAnimacao: () => onFim() }),
    );
    await waitFor(() => expect(onFim).toHaveBeenCalledTimes(1));
    await rerender(carimbo({ animar: true, onFimAnimacao: () => onFim() }));

    expect(timing).toHaveBeenCalledTimes(1);
    expect(timing.mock.calls[0][1]).toMatchObject({ toValue: 1, duration: 350 });
    expect(onFim).toHaveBeenCalledTimes(1);
  });

  test('com reduzir movimento, avisa o callback passado junto com animar', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const timing = espiarAnimacao();
    const onFim = jest.fn();

    const { rerender } = await render(carimbo({ animar: false }));
    await act(async () => {});
    await rerender(carimbo({ animar: true, onFimAnimacao: onFim }));

    expect(onFim).toHaveBeenCalledTimes(1);
    expect(timing).not.toHaveBeenCalled();
  });
});
