import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { compartilharImagem } from '../../dados/compartilharImagem';
import { ThemeProvider } from '../../temas/ThemeProvider';
import { CartazCompartilhar } from '../CartazCompartilhar';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../../dados/compartilharImagem', () => ({
  ROTULO_COMPARTILHAR: 'Compartilhar',
  compartilharImagem: jest.fn(),
}));

const compartilhar = compartilharImagem as jest.Mock;

async function abrir(posterPath: string | null, ponto = { temporada: 2, episodio: 5 }) {
  await render(
    <ThemeProvider>
      <CartazCompartilhar
        titulo="Dark"
        posterPath={posterPath}
        ponto={ponto}
        aoFechar={jest.fn()}
      />
    </ThemeProvider>,
  );
}

const botao = () => screen.getByRole('button', { name: 'Compartilhar' });

beforeEach(() => {
  jest.clearAllMocks();
  compartilhar.mockResolvedValue(undefined);
});

test('mostra o ingresso e só libera o envio com o pôster carregado', async () => {
  await abrir('/p.jpg');
  for (const texto of ['ASSISTINDO AGORA', 'Dark', 'T2 E5', 'assisteai.io']) {
    expect(screen.getByText(texto)).toBeTruthy();
  }
  expect(botao().props.accessibilityState.disabled).toBe(true);

  await fireEvent(screen.getByTestId('cartaz-poster'), 'load', {
    nativeEvent: { source: {}, cacheType: 'none' },
  });
  await fireEvent.press(botao());

  expect(compartilhar).toHaveBeenCalledTimes(1);
});

test('o canhoto aparece destacado do ingresso', async () => {
  await abrir(null);
  const estilo = StyleSheet.flatten(screen.getByTestId('cartaz-canhoto').props.style);
  expect(estilo.transform).toEqual([
    { translateY: expect.any(Number) },
    { rotate: '3deg' },
  ]);
});

test('sem pôster libera na hora e avisa se falhar', async () => {
  compartilhar.mockRejectedValueOnce(new Error('x'));
  await abrir(null);
  await fireEvent.press(botao());

  await waitFor(() =>
    expect(screen.getByText('Não foi possível gerar a imagem.')).toBeTruthy(),
  );
});
