import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StyleSheet, Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { ThemeProvider } from '../../temas/ThemeProvider';
import { temaDicaStreaming } from '../../temas/dica';
import { temaNeutro } from '../../temas/neutro';
import * as responsivo from '../../temas/useResponsivo';
import { ShellWeb } from '../ShellWeb';

const mockPush = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

describe('ShellWeb', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('no mobile (<= 760px) renderiza apenas o conteúdo sem sidebar lateral', async () => {
    jest.spyOn(responsivo, 'useResponsivo').mockReturnValue({
      largura: 390,
      altura: 844,
      ehDesktop: false,
      ehTelaLarga: false,
    });

    await render(
      <ThemeProvider>
        <ShellWeb abaAtiva="buscar">
          <Text>Conteúdo interno</Text>
        </ShellWeb>
      </ThemeProvider>,
    );

    expect(screen.getByText('Conteúdo interno')).toBeTruthy();
    expect(screen.queryByTestId('sidebar-desktop')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Minhas listas' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Ajustes' })).toBeNull();
  });

  test('no desktop (> 760px) renderiza sidebar com logo, links >= 44px, aba ativa destacada e navegação', async () => {
    jest.spyOn(responsivo, 'useResponsivo').mockReturnValue({
      largura: 1280,
      altura: 800,
      ehDesktop: true,
      ehTelaLarga: true,
    });

    await render(
      <ThemeProvider>
        <ShellWeb abaAtiva="buscar">
          <Text>Conteúdo desktop</Text>
        </ShellWeb>
      </ThemeProvider>,
    );

    expect(screen.getByTestId('sidebar-desktop')).toBeTruthy();
    expect(screen.getByText('Conteúdo desktop')).toBeTruthy();
    expect(
      screen.getByLabelText('Logo do Assiste Aí: três pessoas no sofá com pipoca e play'),
    ).toBeTruthy();

    const botaoBuscar = screen.getByRole('button', { name: 'Buscar' });
    const botaoListas = screen.getByRole('button', { name: 'Minhas listas' });
    const botaoAjustes = screen.getByRole('button', { name: 'Ajustes' });

    expect(botaoBuscar.props.accessibilityState?.selected).toBe(true);
    expect(botaoListas.props.accessibilityState?.selected).toBe(false);
    expect(StyleSheet.flatten(botaoBuscar.props.style).backgroundColor).toBe(
      temaNeutro.cor.destaqueSuave,
    );
    expect(StyleSheet.flatten(botaoBuscar.props.style).minHeight).toBeGreaterThanOrEqual(44);
    expect(StyleSheet.flatten(botaoListas.props.style).minHeight).toBeGreaterThanOrEqual(44);
    expect(StyleSheet.flatten(botaoAjustes.props.style).minHeight).toBeGreaterThanOrEqual(44);

    expect(screen.getByText('Tema · Neutro')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Alternar para tema Romance' })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Alternar para tema Suspense e terror' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Alternar para tema Dica Streaming' }),
    ).toBeTruthy();

    await fireEvent.press(botaoListas);
    expect(mockPush).toHaveBeenCalledWith('/listas');

    await fireEvent.press(botaoAjustes);
    expect(mockPush).toHaveBeenCalledWith('/ajustes');

    await fireEvent.press(screen.getByRole('button', { name: 'Ir para Buscar' }));
    expect(mockPush).toHaveBeenCalledWith('/');
  });

  test('no tema Dica Streaming mantém contraste visível em AÍ sobre a barra lateral branca', async () => {
    jest.spyOn(responsivo, 'useResponsivo').mockReturnValue({
      largura: 1280,
      altura: 800,
      ehDesktop: true,
      ehTelaLarga: true,
    });

    await AsyncStorage.setItem('assisteai.tema', 'dica_streaming');

    await render(
      <ThemeProvider>
        <ShellWeb abaAtiva="buscar">
          <Text>Conteúdo</Text>
        </ShellWeb>
      </ThemeProvider>,
    );

    const textoAi = await screen.findByText('AÍ');
    const estiloAi = StyleSheet.flatten(textoAi.props.style);
    expect(estiloAi.color).toBe(temaDicaStreaming.cor.fundoPagina);
    expect(estiloAi.color).not.toBe(temaDicaStreaming.cor.superficie);
  });
});
