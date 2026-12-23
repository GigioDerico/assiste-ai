import React from 'react';
import { AccessibilityInfo, Animated, StyleSheet, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ThemeProvider } from '../../temas/ThemeProvider';
import * as responsivo from '../../temas/useResponsivo';
import { IngressoTitulo, type IngressoTituloProps } from '../IngressoTitulo';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

function ingresso(props: Partial<IngressoTituloProps> = {}) {
  return (
    <ThemeProvider>
      <IngressoTitulo
        mediaType="movie"
        assistido={false}
        naLista={false}
        nota={null}
        dataTexto={null}
        temComentario={false}
        onMarcarAssistido={jest.fn()}
        onAlternarQueroAssistir={jest.fn()}
        onDarNotaRapida={jest.fn()}
        onAbrirNota={jest.fn()}
        onDesmarcarAssistido={jest.fn()}
        {...props}
      />
    </ThemeProvider>
  );
}

function transformCanhoto() {
  return StyleSheet.flatten(screen.getByTestId('canhoto-ingresso').props.style).transform;
}

function usarLayoutEmpilhado() {
  jest.spyOn(responsivo, 'useResponsivo').mockReturnValue({
    largura: 390,
    altura: 844,
    ehDesktop: false,
    ehTelaLarga: false,
  });
}

/** Substitui `Animated.timing` por uma animação que termina assim que começa. */
function espiarAnimacao() {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  return jest.spyOn(Animated, 'timing').mockImplementation(
    () =>
      ({
        start: (fim?: (resultado: { finished: boolean }) => void) =>
          fim?.({ finished: true }),
        stop: () => {},
      }) as Animated.CompositeAnimation,
  );
}

describe('IngressoTitulo', () => {
  test.each([
    ['não visto', {}],
    ['na lista', { naLista: true }],
    ['assistido sem nota', { assistido: true }],
    ['assistido com nota', { assistido: true, nota: 8 }],
  ])('mostra a ação extra dentro do ingresso: %s', async (_nome, props) => {
    await render(ingresso({ ...props, acaoExtra: <Text>extra</Text> }));
    expect(screen.getByText('extra')).toBeTruthy();
  });

  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.spyOn(responsivo, 'useResponsivo').mockReturnValue({
      largura: 1280,
      altura: 800,
      ehDesktop: true,
      ehTelaLarga: true,
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('st0 e st1 exibem ações iniciais e alternam Quero assistir / Já assisti', async () => {
    const onMarcarAssistido = jest.fn();
    const onAlternarQueroAssistir = jest.fn();

    const { rerender } = await render(
      <ThemeProvider>
        <IngressoTitulo
          mediaType="movie"
          assistido={false}
          naLista={false}
          nota={null}
          dataTexto={null}
          temComentario={false}
          onMarcarAssistido={onMarcarAssistido}
          onAlternarQueroAssistir={onAlternarQueroAssistir}
          onDarNotaRapida={jest.fn()}
          onAbrirNota={jest.fn()}
          onDesmarcarAssistido={jest.fn()}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText('Já viu esse filme?')).toBeTruthy();
    expect(screen.getByText('SUA NOTA')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Quero assistir' }));
    expect(onAlternarQueroAssistir).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('button', { name: 'Já assisti' }));
    expect(onMarcarAssistido).toHaveBeenCalledTimes(1);

    await rerender(
      <ThemeProvider>
        <IngressoTitulo
          mediaType="movie"
          assistido={false}
          naLista
          nota={null}
          dataTexto={null}
          temComentario={false}
          onMarcarAssistido={onMarcarAssistido}
          onAlternarQueroAssistir={onAlternarQueroAssistir}
          onDarNotaRapida={jest.fn()}
          onAbrirNota={jest.fn()}
          onDesmarcarAssistido={jest.fn()}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText('Guardado na sua lista')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Tirar da lista' }));
    expect(onAlternarQueroAssistir).toHaveBeenCalledTimes(2);
  });

  test('st2 e st3 exibem carimbo VISTO, estrelas inline, canhoto DE 10 e confirmação ao desmarcar', async () => {
    const onDarNotaRapida = jest.fn();
    const onAbrirNota = jest.fn();
    const onDesmarcarAssistido = jest.fn().mockResolvedValue(undefined);

    const { rerender } = await render(
      <ThemeProvider>
        <IngressoTitulo
          mediaType="tv"
          assistido
          naLista={false}
          nota={null}
          dataTexto="Assistido hoje"
          temComentario={false}
          onMarcarAssistido={jest.fn()}
          onAlternarQueroAssistir={jest.fn()}
          onDarNotaRapida={onDarNotaRapida}
          onAbrirNota={onAbrirNota}
          onDesmarcarAssistido={onDesmarcarAssistido}
        />
      </ThemeProvider>,
    );

    expect(screen.getByLabelText('Visto')).toBeTruthy();
    expect(screen.getByText('?')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Nota 9' }));
    expect(onDarNotaRapida).toHaveBeenCalledWith(9);

    await rerender(
      <ThemeProvider>
        <IngressoTitulo
          mediaType="tv"
          assistido
          naLista={false}
          nota={9}
          dataTexto="Assistido hoje"
          comentario="Temporada impecável"
          temComentario
          onMarcarAssistido={jest.fn()}
          onAlternarQueroAssistir={jest.fn()}
          onDarNotaRapida={onDarNotaRapida}
          onAbrirNota={onAbrirNota}
          onDesmarcarAssistido={onDesmarcarAssistido}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText('9')).toBeTruthy();
    expect(screen.getByText('DE 10')).toBeTruthy();
    expect(screen.getByText('Temporada impecável')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Editar comentário' }));
    expect(onAbrirNota).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('button', { name: 'Desmarcar' }));
    expect(screen.getByText('Remover de Assistidos?')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Confirmar' }));
    await waitFor(() => {
      expect(onDesmarcarAssistido).toHaveBeenCalledTimes(1);
    });
  });

  test('para filme, mostra aviso antes de assistir e alterna Dar selo / Selo dado após assistir', async () => {
    const onAlternarSelo = jest.fn();

    const { rerender } = await render(
      <ThemeProvider>
        <IngressoTitulo
          mediaType="movie"
          assistido={false}
          naLista={false}
          nota={null}
          dataTexto={null}
          temComentario={false}
          seloDado={false}
          onMarcarAssistido={jest.fn()}
          onAlternarQueroAssistir={jest.fn()}
          onDarNotaRapida={jest.fn()}
          onAbrirNota={jest.fn()}
          onDesmarcarAssistido={jest.fn()}
          onAlternarSelo={onAlternarSelo}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText('Selo Assiste Aí depois de assistir')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Dar o selo Assiste Aí' })).toBeNull();

    await rerender(
      <ThemeProvider>
        <IngressoTitulo
          mediaType="movie"
          assistido
          naLista={false}
          nota={9}
          dataTexto="Assistido hoje"
          temComentario={false}
          seloDado={false}
          onMarcarAssistido={jest.fn()}
          onAlternarQueroAssistir={jest.fn()}
          onDarNotaRapida={jest.fn()}
          onAbrirNota={jest.fn()}
          onDesmarcarAssistido={jest.fn()}
          onAlternarSelo={onAlternarSelo}
        />
      </ThemeProvider>,
    );

    const botaoDarSelo = screen.getByRole('button', { name: 'Dar o selo Assiste Aí' });
    expect(botaoDarSelo.props.accessibilityState?.selected).toBe(false);
    expect(screen.getByText('DAR SELO')).toBeTruthy();
    await fireEvent.press(botaoDarSelo);
    expect(onAlternarSelo).toHaveBeenCalledTimes(1);

    await rerender(
      <ThemeProvider>
        <IngressoTitulo
          mediaType="movie"
          assistido
          naLista={false}
          nota={9}
          dataTexto="Assistido hoje"
          temComentario={false}
          seloDado
          onMarcarAssistido={jest.fn()}
          onAlternarQueroAssistir={jest.fn()}
          onDarNotaRapida={jest.fn()}
          onAbrirNota={jest.fn()}
          onDesmarcarAssistido={jest.fn()}
          onAlternarSelo={onAlternarSelo}
        />
      </ThemeProvider>,
    );

    const botaoTirarSelo = screen.getByRole('button', {
      name: 'Tirar o selo Assiste Aí',
    });
    expect(botaoTirarSelo.props.accessibilityState?.selected).toBe(true);
    expect(screen.getByText('SELO DADO')).toBeTruthy();
  });

  test('para série inteira, não exibe botão de selo no canhoto', async () => {
    await render(
      <ThemeProvider>
        <IngressoTitulo
          mediaType="tv"
          assistido
          naLista={false}
          nota={8}
          dataTexto="Assistido hoje"
          temComentario={false}
          seloDado={false}
          onMarcarAssistido={jest.fn()}
          onAlternarQueroAssistir={jest.fn()}
          onDarNotaRapida={jest.fn()}
          onAbrirNota={jest.fn()}
          onDesmarcarAssistido={jest.fn()}
          onAlternarSelo={jest.fn()}
        />
      </ThemeProvider>,
    );

    expect(screen.queryByText('Selo Assiste Aí depois de assistir')).toBeNull();
    expect(screen.queryByRole('button', { name: /selo Assiste Aí/i })).toBeNull();
  });

  test('exibe estrelas pequenas dos detalhes preenchidos quando ingresso tem nota', async () => {
    await render(
      <ThemeProvider>
        <IngressoTitulo
          mediaType="movie"
          assistido
          naLista={false}
          nota={9}
          scoreStory={5}
          scoreActing={4}
          scoreAudiovisual={null}
          dataTexto="Assistido hoje"
          temComentario={false}
          onMarcarAssistido={jest.fn()}
          onAlternarQueroAssistir={jest.fn()}
          onDarNotaRapida={jest.fn()}
          onAbrirNota={jest.fn()}
          onDesmarcarAssistido={jest.fn()}
        />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('resumo-detalhes-avaliacao')).toBeTruthy();
    expect(screen.getByLabelText('Enredo: 5 de 5')).toBeTruthy();
    expect(screen.getByLabelText('Atuação: 4 de 5')).toBeTruthy();
    expect(screen.queryByLabelText(/Imagem e som:/)).toBeNull();
  });

  test.each([null, 9])('assistido (nota %p) carimba e solta o canhoto', async (nota) => {
    await render(ingresso({ assistido: true, nota, dataTexto: 'Assistido hoje' }));

    expect(screen.getByLabelText('Visto')).toBeTruthy();
    expect(screen.queryByText('ASSISTIDO')).toBeNull();
    expect(screen.getByText('Assistido hoje')).toBeTruthy();
    expect(transformCanhoto()).toEqual([
      { translateX: 16 },
      { translateY: 6 },
      { rotate: '4deg' },
    ]);
  });

  test('no layout empilhado o canhoto se solta menos', async () => {
    usarLayoutEmpilhado();

    await render(ingresso({ assistido: true }));

    expect(transformCanhoto()).toEqual([
      { translateX: 4 },
      { translateY: 8 },
      { rotate: '2.5deg' },
    ]);
  });

  test('não assistido não tem carimbo nem rotação', async () => {
    await render(ingresso());

    expect(screen.queryByTestId('carimbo-visto')).toBeNull();
    expect(transformCanhoto()).toBeUndefined();
    // O picote vertical só ganha altura se a faixa for uma linha.
    expect(
      StyleSheet.flatten(screen.getByTestId('picote-ingresso').props.style),
    ).toMatchObject({ flexDirection: 'row' });
  });

  test('já assistido na abertura não anima', async () => {
    const timing = espiarAnimacao();

    await render(ingresso({ assistido: true, nota: 9 }));
    await act(async () => {});

    expect(timing).not.toHaveBeenCalled();
  });

  test.each([false, true])(
    'Já assisti (naLista %p) anima carimbo e canhoto uma vez',
    async (naLista) => {
      const timing = espiarAnimacao();
      const { rerender } = await render(ingresso({ naLista }));

      await fireEvent.press(screen.getByRole('button', { name: 'Já assisti' }));
      await rerender(ingresso({ assistido: true }));
      await waitFor(() => expect(timing).toHaveBeenCalledTimes(2));

      await rerender(ingresso({ assistido: true, nota: 9 }));
      await act(async () => {});
      expect(timing).toHaveBeenCalledTimes(2);
    },
  );

  test('gravação lenta ainda anima quando o dado chega', async () => {
    jest.useFakeTimers();
    try {
      const timing = espiarAnimacao();
      const { rerender } = await render(ingresso());

      await fireEvent.press(screen.getByRole('button', { name: 'Já assisti' }));
      await rerender(ingresso({ ocupado: true }));
      await act(async () => {
        jest.advanceTimersByTime(5000);
      });
      await rerender(ingresso({ assistido: true }));
      await act(async () => {});

      expect(timing).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });

  test('falha ao gravar não deixa a animação para depois', async () => {
    jest.useFakeTimers();
    try {
      const timing = espiarAnimacao();
      const { rerender } = await render(ingresso());

      // A tela trata o erro: a gravação termina e `assistido` continua falso.
      await fireEvent.press(screen.getByRole('button', { name: 'Já assisti' }));
      await rerender(ingresso({ ocupado: true }));
      await rerender(ingresso());
      await act(async () => {
        jest.advanceTimersByTime(1000);
      });
      await rerender(ingresso({ assistido: true }));
      await act(async () => {});

      expect(timing).not.toHaveBeenCalled();
      expect(screen.getByLabelText('Visto')).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  test('visto sem registro geral carimba, mantém Já assisti e só anima depois de gravar', async () => {
    const timing = espiarAnimacao();
    const { rerender } = await render(ingresso({ mediaType: 'tv', visto: true }));

    expect(screen.getByLabelText('Visto')).toBeTruthy();
    expect(screen.queryByTestId('picote-ingresso')).toBeNull();
    expect(transformCanhoto()).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Desmarcar' })).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Já assisti' }));
    await act(async () => {});
    expect(timing).not.toHaveBeenCalled();

    await rerender(ingresso({ mediaType: 'tv', visto: true, assistido: true }));
    await waitFor(() => expect(timing).toHaveBeenCalledTimes(2));
  });

  test('desmarcar tira o carimbo sem animar', async () => {
    const timing = espiarAnimacao();
    const { rerender } = await render(ingresso({ assistido: true, nota: 9 }));

    await fireEvent.press(screen.getByRole('button', { name: 'Desmarcar' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Confirmar' }));
    await rerender(ingresso());
    await act(async () => {});

    expect(screen.queryByTestId('carimbo-visto')).toBeNull();
    expect(transformCanhoto()).toBeUndefined();
    expect(timing).not.toHaveBeenCalled();
  });

  test.each([
    { empilhado: true, assistido: true, margem: 16 },
    { empilhado: true, assistido: false, margem: undefined },
    { empilhado: false, assistido: true, margem: undefined },
  ])(
    'folga embaixo do canhoto solto (empilhado $empilhado, assistido $assistido)',
    async ({ empilhado, assistido, margem }) => {
      if (empilhado) {
        usarLayoutEmpilhado();
      }

      await render(ingresso({ assistido }));

      expect(
        StyleSheet.flatten(screen.getByTestId('ingresso-titulo').props.style)
          .marginBottom,
      ).toBe(margem);
    },
  );
});
