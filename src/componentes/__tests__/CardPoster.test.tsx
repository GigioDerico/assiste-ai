import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { ThemeProvider } from '../../temas/ThemeProvider';
import { CardPoster } from '../CardPoster';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('CardPoster', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test('exibe os 3 ícones na parte superior, respeita exclusividade e não dispara onPress do card ao clicar nos ícones', async () => {
    const onPressCard = jest.fn();
    const onAlternarQueroAssistir = jest.fn();
    const onAlternarAssistido = jest.fn();
    const onAlternarSelo = jest.fn();

    const { rerender } = await render(
      <ThemeProvider>
        <CardPoster
          titulo="Oppenheimer"
          subtitulo="Filme · 2023"
          posterPath="/opp.jpg"
          statusTexto="Ignorado quando acoesCard ativo"
          accessibilityLabel="Oppenheimer"
          onPress={onPressCard}
          acoesCard={{
            mediaType: 'movie',
            naLista: true,
            assistido: false,
            seloDado: false,
            onAlternarQueroAssistir,
            onAlternarAssistido,
            onAlternarSelo,
          }}
        />
      </ThemeProvider>,
    );

    expect(screen.queryByText('Ignorado quando acoesCard ativo')).toBeNull();

    const botaoLista = screen.getByRole('button', {
      name: 'Tirar Oppenheimer de Próximas atrações',
    });
    const botaoAssistido = screen.getByRole('button', {
      name: 'Marcar Oppenheimer como assistido e classificar',
    });
    const botaoSeloNaoAssistido = screen.getByRole('button', {
      name: 'Dar o selo Assiste Aí para Oppenheimer',
    });

    expect(botaoLista.props.accessibilityState?.selected).toBe(true);
    expect(botaoLista.props.accessibilityState?.disabled).toBe(false);
    expect(botaoSeloNaoAssistido.props.accessibilityState?.disabled).toBe(true);

    await fireEvent.press(botaoLista, { stopPropagation: jest.fn() });
    expect(onAlternarQueroAssistir).toHaveBeenCalledTimes(1);
    expect(onPressCard).not.toHaveBeenCalled();

    await fireEvent.press(botaoAssistido, { stopPropagation: jest.fn() });
    expect(onAlternarAssistido).toHaveBeenCalledTimes(1);
    expect(onPressCard).not.toHaveBeenCalled();

    await rerender(
      <ThemeProvider>
        <CardPoster
          titulo="Oppenheimer"
          subtitulo="Filme · 2023"
          posterPath="/opp.jpg"
          accessibilityLabel="Oppenheimer"
          onPress={onPressCard}
          acoesCard={{
            mediaType: 'movie',
            naLista: false,
            assistido: true,
            seloDado: true,
            onAlternarQueroAssistir,
            onAlternarAssistido,
            onAlternarSelo,
          }}
        />
      </ThemeProvider>,
    );

    const botaoListaDesabilitado = screen.getByRole('button', {
      name: 'Adicionar Oppenheimer em Próximas atrações',
    });
    const botaoDesmarcarAssistido = screen.getByRole('button', {
      name: 'Desmarcar Oppenheimer como assistido',
    });
    const botaoTirarSelo = screen.getByRole('button', {
      name: 'Tirar o selo Assiste Aí de Oppenheimer',
    });

    expect(botaoListaDesabilitado.props.accessibilityState?.disabled).toBe(true);
    expect(botaoDesmarcarAssistido.props.accessibilityState?.selected).toBe(true);
    expect(botaoTirarSelo.props.accessibilityState?.disabled).toBe(false);
    expect(botaoTirarSelo.props.accessibilityState?.selected).toBe(true);

    await fireEvent.press(botaoTirarSelo, { stopPropagation: jest.fn() });
    expect(onAlternarSelo).toHaveBeenCalledTimes(1);
  });
});
