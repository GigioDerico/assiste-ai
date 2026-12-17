import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { ThemeProvider } from '../../temas/ThemeProvider';
import { Estrelas } from '../Estrelas';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('Estrelas', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test('renderiza 10 estrelas em uma linha única com >= 48px de altura e seleciona nota 8', async () => {
    const aoSelecionar = jest.fn();

    await render(
      <ThemeProvider>
        <Estrelas valor={6} aoSelecionar={aoSelecionar} />
      </ThemeProvider>,
    );

    const grupo = screen.getByTestId('linha-estrelas');
    expect(StyleSheet.flatten(grupo.props.style).flexDirection).toBe('row');

    for (let nota = 1; nota <= 10; nota += 1) {
      const botao = screen.getByRole('button', { name: `Nota ${nota}` });
      const estilo = StyleSheet.flatten(botao.props.style);
      expect(estilo.flex).toBe(1);
      expect(estilo.minHeight).toBeGreaterThanOrEqual(48);
      expect(botao.props.accessibilityState?.selected).toBe(nota <= 6);
    }

    await fireEvent.press(screen.getByRole('button', { name: 'Nota 8' }));
    expect(aoSelecionar).toHaveBeenCalledTimes(1);
    expect(aoSelecionar).toHaveBeenCalledWith(8);
  });
});
