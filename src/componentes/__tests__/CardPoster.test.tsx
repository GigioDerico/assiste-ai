import React from 'react';
import { AccessibilityInfo, Animated, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ThemeProvider } from '../../temas/ThemeProvider';
import { CardPoster, type AcoesCardPoster, type CardPosterProps } from '../CardPoster';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

function acoes(extra: Partial<AcoesCardPoster> = {}): AcoesCardPoster {
  return {
    mediaType: 'movie',
    naLista: false,
    assistido: false,
    seloDado: false,
    onAlternarQueroAssistir: jest.fn(),
    onAlternarAssistido: jest.fn(),
    onAlternarSelo: jest.fn(),
    ...extra,
  };
}

function card(props: Partial<CardPosterProps> = {}) {
  return (
    <ThemeProvider>
      <CardPoster
        titulo="Oppenheimer"
        posterPath="/opp.jpg"
        accessibilityLabel="Oppenheimer"
        onPress={jest.fn()}
        {...props}
      />
    </ThemeProvider>
  );
}

function estilo(testID: string) {
  return StyleSheet.flatten(screen.getByTestId(testID).props.style);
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

describe('CardPoster', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('assistido solta o canhoto e carimba o pôster', async () => {
    await render(card({ acoesCard: acoes({ assistido: true }) }));

    expect(screen.getByTestId('carimbo-visto')).toBeTruthy();
    expect(screen.queryByTestId('picote-card')).toBeNull();
    expect(estilo('canhoto-card').transform).toEqual([
      { translateX: 4 },
      { translateY: 8 },
      { rotate: '2.5deg' },
    ]);
  });

  test('o botão do card anuncia Visto só quando assistido', async () => {
    const { rerender } = await render(card({ acoesCard: acoes() }));
    expect(screen.getByRole('button', { name: 'Oppenheimer' })).toBeTruthy();

    await rerender(card({ acoesCard: acoes({ assistido: true }) }));
    expect(screen.getByRole('button', { name: 'Oppenheimer. Visto' })).toBeTruthy();
    expect(estilo('topo-card').overflow).toBeUndefined();
  });

  test('não assistido mantém o picote e o canhoto no lugar', async () => {
    await render(card({ acoesCard: acoes() }));

    expect(screen.queryByTestId('carimbo-visto')).toBeNull();
    expect(estilo('picote-card').overflow).toBe('hidden');
    expect(estilo('canhoto-card').transform).toBeUndefined();
  });

  test('statusAssistido sem acoesCard também mostra o carimbo', async () => {
    await render(card({ statusAssistido: true, statusTexto: 'Assistido' }));

    expect(screen.getByTestId('carimbo-visto')).toBeTruthy();
    expect(screen.queryByTestId('picote-card')).toBeNull();
  });

  test('assistido move o badge inferior para a esquerda, fora do carimbo', async () => {
    await render(card({ badgeNota: 9, acoesCard: acoes({ assistido: true }) }));

    expect(estilo('badge-card')).toMatchObject({ bottom: 8, left: 8, right: 'auto' });
  });

  test('recém-marcado anima carimbo e canhoto e avisa o fim uma vez', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const timing = espiarAnimacao();
    const onFim = jest.fn();

    await render(
      card({
        acoesCard: acoes({
          assistido: true,
          acabouDeMarcar: true,
          onFimAnimacao: onFim,
        }),
      }),
    );

    await waitFor(() => expect(timing).toHaveBeenCalledTimes(2));
    expect(onFim).toHaveBeenCalledTimes(1);
  });

  test('recém-marcado com reduzir movimento mostra parado', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const timing = espiarAnimacao();
    const onFim = jest.fn();

    await render(
      card({
        acoesCard: acoes({
          assistido: true,
          acabouDeMarcar: true,
          onFimAnimacao: onFim,
        }),
      }),
    );
    await act(async () => {});

    expect(timing).not.toHaveBeenCalled();
    expect(onFim).toHaveBeenCalledTimes(1);
    expect(estilo('canhoto-card').transform).toContainEqual({ rotate: '2.5deg' });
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

describe('ícone Assistindo agora', () => {
  test('só aparece quando há ação e reflete o estado', async () => {
    const onAlternarAssistindo = jest.fn();
    await render(card({ acoesCard: acoes({ assistido: true, onAlternarAssistindo }) }));

    const icone = screen.getByRole('button', {
      name: 'Marcar Oppenheimer como Assistindo agora',
    });
    await fireEvent.press(icone);
    expect(onAlternarAssistindo).toHaveBeenCalled();
  });

  test('filme em exibição oferece parar; série oferece atualizar', async () => {
    await render(
      card({
        acoesCard: acoes({ assistindo: true, onAlternarAssistindo: jest.fn() }),
      }),
    );
    expect(
      screen.getByRole('button', { name: 'Parar de assistir Oppenheimer' }),
    ).toBeTruthy();
  });

  test('série em exibição', async () => {
    await render(
      card({
        acoesCard: acoes({
          mediaType: 'tv',
          assistindo: true,
          onAlternarAssistindo: jest.fn(),
        }),
      }),
    );
    expect(
      screen.getByRole('button', { name: 'Atualizar episódio de Oppenheimer' }),
    ).toBeTruthy();
  });
});
