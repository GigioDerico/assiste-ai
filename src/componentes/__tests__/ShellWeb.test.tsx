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
    expect(screen.queryByRole('button', { name: 'Programação' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Bastidores' })).toBeNull();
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

    const botaoBuscar = screen.getByRole('button', { name: 'Bilheteria' });
    const botaoCartaz = screen.getByRole('button', { name: 'Em cartaz' });
    const botaoListas = screen.getByRole('button', { name: 'Programação' });
    const botaoAjustes = screen.getByRole('button', { name: 'Bastidores' });

    expect(botaoBuscar.props.accessibilityState?.selected).toBe(true);
    expect(botaoCartaz.props.accessibilityState?.selected).toBe(false);
    expect(botaoListas.props.accessibilityState?.selected).toBe(false);
    expect(StyleSheet.flatten(botaoBuscar.props.style).backgroundColor).toBe(
      temaNeutro.cor.destaqueSuave,
    );
    expect(StyleSheet.flatten(botaoBuscar.props.style).minHeight).toBeGreaterThanOrEqual(
      44,
    );
    expect(StyleSheet.flatten(botaoCartaz.props.style).minHeight).toBeGreaterThanOrEqual(
      44,
    );
    expect(StyleSheet.flatten(botaoListas.props.style).minHeight).toBeGreaterThanOrEqual(
      44,
    );
    expect(StyleSheet.flatten(botaoAjustes.props.style).minHeight).toBeGreaterThanOrEqual(
      44,
    );

    expect(screen.getByText('Tema')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Alternar para tema Romance' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Alternar para tema Suspense e terror' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Alternar para tema Dica Streaming' }),
    ).toBeTruthy();

    await fireEvent.press(botaoCartaz);
    expect(mockPush).toHaveBeenCalledWith('/em-cartaz');

    await fireEvent.press(botaoListas);
    expect(mockPush).toHaveBeenCalledWith('/listas');

    await fireEvent.press(botaoAjustes);
    expect(mockPush).toHaveBeenCalledWith('/ajustes');

    await fireEvent.press(screen.getByRole('button', { name: 'Ir para Bilheteria' }));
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
    expect(estiloAi.color).toBe(temaDicaStreaming.cor.destaque);
    expect(estiloAi.color).not.toBe(temaDicaStreaming.cor.superficie);
  });

  test('para tablets entre 768 e 960px desativa a barra lateral (usa menu inferior igual mobile)', async () => {
    const RN = require('react-native');
    jest.spyOn(RN, 'useWindowDimensions').mockReturnValue({
      width: 820,
      height: 1180,
      scale: 2,
      fontScale: 1,
    });

    await render(
      <ThemeProvider>
        <ShellWeb abaAtiva="buscar">
          <Text>Conteúdo tablet</Text>
        </ShellWeb>
      </ThemeProvider>,
    );

    expect(screen.getByText('Conteúdo tablet')).toBeTruthy();
    expect(screen.queryByTestId('sidebar-desktop')).toBeNull();
  });

  test('no desktop (> 960px) permite retrair a sidebar deixando apenas os ícones e expandir novamente', async () => {
    jest.spyOn(responsivo, 'useResponsivo').mockReturnValue({
      largura: 1280,
      altura: 800,
      ehTablet: false,
      ehDesktop: true,
      ehTelaLarga: true,
    });

    await render(
      <ThemeProvider>
        <ShellWeb abaAtiva="buscar">
          <Text>Conteúdo retrátil</Text>
        </ShellWeb>
      </ThemeProvider>,
    );

    expect(screen.getByText('Bilheteria')).toBeTruthy();
    expect(screen.getByText('Em cartaz')).toBeTruthy();

    const botaoRetrair = screen.getByRole('button', { name: 'Retrair menu lateral' });
    await fireEvent.press(botaoRetrair);

    expect(screen.queryByText('Bilheteria')).toBeNull();
    expect(screen.queryByText('Em cartaz')).toBeNull();
    expect(screen.queryByText('Tema')).toBeNull();

    const botaoCartazIcone = screen.getByRole('button', { name: 'Em cartaz' });
    await fireEvent.press(botaoCartazIcone);
    expect(mockPush).toHaveBeenCalledWith('/em-cartaz');

    const botaoExpandir = screen.getByRole('button', { name: 'Expandir menu lateral' });
    await fireEvent.press(botaoExpandir);

    expect(screen.getByText('Bilheteria')).toBeTruthy();
    expect(screen.getByText('Tema')).toBeTruthy();
  });
});
