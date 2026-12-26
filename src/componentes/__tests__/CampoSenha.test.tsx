import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { ThemeProvider } from '../../temas/ThemeProvider';
import { CampoSenha } from '../CampoSenha';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

test('o olho mostra e volta a esconder a senha', async () => {
  await render(
    <ThemeProvider>
      <CampoSenha accessibilityLabel="Senha" value="segredo" />
    </ThemeProvider>,
  );
  expect(screen.getByLabelText('Senha').props.secureTextEntry).toBe(true);

  const mostrar = screen.getByRole('button', { name: 'Mostrar senha' });
  const estilo = StyleSheet.flatten(mostrar.props.style);
  expect(estilo.minHeight).toBeGreaterThanOrEqual(44);
  expect(estilo.width).toBeGreaterThanOrEqual(44);

  await fireEvent.press(mostrar);
  expect(screen.getByLabelText('Senha').props.secureTextEntry).toBe(false);

  await fireEvent.press(screen.getByRole('button', { name: 'Ocultar senha' }));
  expect(screen.getByLabelText('Senha').props.secureTextEntry).toBe(true);
});
