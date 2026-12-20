import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ThemeProvider } from '../../temas/ThemeProvider';
import * as responsivo from '../../temas/useResponsivo';
import { IngressoTitulo } from '../IngressoTitulo';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('IngressoTitulo', () => {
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

  test('st2 e st3 exibem carimbo ASSISTIDO, estrelas inline, canhoto DE 10 e confirmação ao desmarcar', async () => {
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

    expect(screen.getByText('ASSISTIDO')).toBeTruthy();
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
});
