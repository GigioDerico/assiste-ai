import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ThemeProvider } from '../../temas/ThemeProvider';
import { temaNeutro } from '../../temas/neutro';
import { BlocoTraduzivel } from '../BlocoTraduzivel';
import { FaixaDeNotas } from '../FaixaDeNotas';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('FaixaDeNotas', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test('renderiza os 6 cards de avaliação com valores formatados e destaque para Sua nota', async () => {
    await render(
      <ThemeProvider>
        <FaixaDeNotas
          imdbRating={8.3}
          imdbVotes={954120}
          rottenTomatoes={93}
          metacritic={90}
          tmdbVoteAverage={8.1}
          assisteAiRating={8.5}
          assisteAiVotes={2}
          minhaNota={9}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText('8,3')).toBeTruthy();
    expect(screen.getByText('IMDb · 954 mil votos')).toBeTruthy();

    expect(screen.getByText('93%')).toBeTruthy();
    expect(screen.getByText('Rotten Tomatoes')).toBeTruthy();

    expect(screen.getByText('90')).toBeTruthy();
    expect(screen.getByText('Metacritic')).toBeTruthy();

    expect(screen.getByText('8,1')).toBeTruthy();
    expect(screen.getByText('TMDB')).toBeTruthy();

    expect(screen.getByText('8,5')).toBeTruthy();
    expect(screen.getByText('Assiste Aí · 2 avaliações')).toBeTruthy();

    const minhaNotaValor = screen.getByText('9');
    expect(minhaNotaValor).toBeTruthy();
    expect(screen.getByText('Sua nota')).toBeTruthy();
    expect(StyleSheet.flatten(minhaNotaValor.props.style)).toEqual(
      expect.objectContaining({
        color: temaNeutro.cor.destaqueTexto,
        fontFamily: temaNeutro.fonte.titulo,
        fontVariant: ['tabular-nums'],
        fontSize: 22,
      }),
    );

    const cards = screen.getAllByTestId('cartao-nota');
    expect(cards).toHaveLength(6);
    expect(StyleSheet.flatten(cards[0].props.style)).toEqual(
      expect.objectContaining({
        backgroundColor: temaNeutro.cor.superficie,
        borderColor: temaNeutro.cor.borda,
        borderRadius: temaNeutro.raio.pequeno,
      }),
    );
  });

  test('exibe traço e sem votos quando notas estão ausentes', async () => {
    await render(
      <ThemeProvider>
        <FaixaDeNotas
          imdbRating={null}
          imdbVotes={null}
          rottenTomatoes={null}
          metacritic={null}
          tmdbVoteAverage={null}
          minhaNota={null}
        />
      </ThemeProvider>,
    );

    expect(screen.getAllByText('–')).toHaveLength(6);
    expect(screen.getByText('IMDb · sem votos')).toBeTruthy();
    expect(screen.getByText('Rotten Tomatoes · sem nota na fonte')).toBeTruthy();
    expect(screen.getByText('Metacritic · sem nota na fonte')).toBeTruthy();
    expect(screen.getByText('TMDB')).toBeTruthy();
    expect(screen.getByText('Assiste Aí · sem avaliações')).toBeTruthy();
    expect(screen.getByText('Sua nota')).toBeTruthy();
  });
});

describe('BlocoTraduzivel', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test('não exibe botão Traduzir quando precisaTraduzir é falso', async () => {
    const aoTraduzir = jest.fn();

    await render(
      <ThemeProvider>
        <BlocoTraduzivel
          textoOriginal="Sinopse já em português."
          precisaTraduzir={false}
          aoTraduzir={aoTraduzir}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText('Sinopse já em português.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Traduzir/i })).toBeNull();
    expect(aoTraduzir).not.toHaveBeenCalled();
  });

  test('não exibe botão Traduzir quando habilitado é falso', async () => {
    const aoTraduzir = jest.fn();

    await render(
      <ThemeProvider>
        <BlocoTraduzivel
          textoOriginal="Original text in English."
          precisaTraduzir
          habilitado={false}
          aoTraduzir={aoTraduzir}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText('Original text in English.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Traduzir/i })).toBeNull();
    expect(aoTraduzir).not.toHaveBeenCalled();
  });

  test('alterna Traduzir -> Traduzido automaticamente + Ver original -> original -> Traduzir em cache', async () => {
    let resolverTraducao: ((valor: string) => void) | undefined;
    const aoTraduzir = jest.fn(
      () =>
        new Promise<string>((resolve) => {
          resolverTraducao = resolve;
        }),
    );

    await render(
      <ThemeProvider>
        <BlocoTraduzivel
          textoOriginal="Three hours that fly by."
          precisaTraduzir
          aoTraduzir={aoTraduzir}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText('Three hours that fly by.')).toBeTruthy();
    const botaoTraduzir = screen.getByRole('button', { name: 'Traduzir' });
    expect(
      StyleSheet.flatten(botaoTraduzir.props.style).minHeight,
    ).toBeGreaterThanOrEqual(44);

    await fireEvent.press(botaoTraduzir);

    expect(aoTraduzir).toHaveBeenCalledTimes(1);
    expect(aoTraduzir).toHaveBeenCalledWith('Three hours that fly by.');

    const botaoCarregando = screen.getByRole('button', { name: 'Traduzindo...' });
    expect(botaoCarregando.props.accessibilityState?.busy).toBe(true);
    expect(botaoCarregando.props.accessibilityState?.disabled).toBe(true);

    await act(async () => {
      resolverTraducao?.('Três horas que passam rápido.');
    });

    await waitFor(() => {
      expect(screen.getByText('Três horas que passam rápido.')).toBeTruthy();
    });
    expect(screen.getByText('Traduzido automaticamente')).toBeTruthy();
    expect(screen.queryByText('Three hours that fly by.')).toBeNull();

    const botaoVerOriginal = screen.getByRole('button', { name: 'Ver original' });
    expect(
      StyleSheet.flatten(botaoVerOriginal.props.style).minHeight,
    ).toBeGreaterThanOrEqual(44);

    await fireEvent.press(botaoVerOriginal);

    expect(screen.getByText('Three hours that fly by.')).toBeTruthy();
    expect(screen.queryByText('Traduzido automaticamente')).toBeNull();
    expect(aoTraduzir).toHaveBeenCalledTimes(1);

    const botaoTraduzirDeNovo = screen.getByRole('button', { name: 'Traduzir' });
    await fireEvent.press(botaoTraduzirDeNovo);

    expect(screen.getByText('Três horas que passam rápido.')).toBeTruthy();
    expect(screen.getByText('Traduzido automaticamente')).toBeTruthy();
    expect(aoTraduzir).toHaveBeenCalledTimes(1);
  });

  test('mantém texto original visível e exibe erro curto ao falhar, permitindo tentar novamente', async () => {
    const aoTraduzir = jest
      .fn<Promise<string>, [string]>()
      .mockRejectedValueOnce(new Error('Falha de rede'))
      .mockResolvedValueOnce('Texto traduzido na segunda tentativa.');

    await render(
      <ThemeProvider>
        <BlocoTraduzivel
          textoOriginal="Original text on error."
          precisaTraduzir
          aoTraduzir={aoTraduzir}
        />
      </ThemeProvider>,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Traduzir' }));

    await waitFor(() => {
      expect(screen.getByText('Tradução offline no momento.')).toBeTruthy();
    });
    expect(screen.getByText('Original text on error.')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Traduzir' }));

    await waitFor(() => {
      expect(screen.getByText('Texto traduzido na segunda tentativa.')).toBeTruthy();
    });
    expect(screen.queryByText('Tradução offline no momento.')).toBeNull();
    expect(aoTraduzir).toHaveBeenCalledTimes(2);
  });
});
