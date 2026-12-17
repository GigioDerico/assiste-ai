import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StyleSheet, Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { ThemeProvider } from '../../temas/ThemeProvider';
import { temaNeutro } from '../../temas/neutro';
import { Botao } from '../Botao';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('Botao', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test('Botao respeita desabilitado e garante minHeight >= 44', async () => {
    const onPress = jest.fn();
    await render(
      <ThemeProvider>
        <Botao titulo="Salvar" onPress={onPress} desabilitado />
      </ThemeProvider>,
    );

    const btn = screen.getByRole('button', { name: 'Salvar' });
    await fireEvent.press(btn);

    expect(onPress).not.toHaveBeenCalled();
    expect(btn.props.accessibilityState?.disabled).toBe(true);

    const estilo = StyleSheet.flatten(btn.props.style);
    expect(estilo.minHeight).toBeGreaterThanOrEqual(44);
  });

  test('chama onPress quando habilitado', async () => {
    const onPress = jest.fn();
    await render(
      <ThemeProvider>
        <Botao titulo="Entrar" onPress={onPress} />
      </ThemeProvider>,
    );

    const btn = screen.getByRole('button', { name: 'Entrar' });
    await fireEvent.press(btn);

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(btn.props.accessibilityState?.disabled).toBe(false);
    expect(btn.props.accessibilityState?.busy).toBe(false);
  });

  test('respeita estado carregando com busy=true, disabled=true e bloqueia onPress', async () => {
    const onPress = jest.fn();
    await render(
      <ThemeProvider>
        <Botao titulo="Enviar" onPress={onPress} carregando />
      </ThemeProvider>,
    );

    const btn = screen.getByRole('button', { name: 'Enviar' });
    await fireEvent.press(btn);

    expect(onPress).not.toHaveBeenCalled();
    expect(btn.props.accessibilityState?.disabled).toBe(true);
    expect(btn.props.accessibilityState?.busy).toBe(true);
  });

  test('aplica tokens do tema nas variantes primario, secundario e fantasma e suporta icone e accessibilityLabel', async () => {
    const { rerender } = await render(
      <ThemeProvider>
        <Botao titulo="Primario" onPress={jest.fn()} variante="primario" />
      </ThemeProvider>,
    );

    let btn = screen.getByRole('button', { name: 'Primario' });
    expect(StyleSheet.flatten(btn.props.style)).toEqual(
      expect.objectContaining({
        backgroundColor: temaNeutro.cor.destaque,
        borderRadius: temaNeutro.raio.botao,
      }),
    );

    await rerender(
      <ThemeProvider>
        <Botao titulo="Secundario" onPress={jest.fn()} variante="secundario" />
      </ThemeProvider>,
    );

    btn = screen.getByRole('button', { name: 'Secundario' });
    expect(StyleSheet.flatten(btn.props.style)).toEqual(
      expect.objectContaining({
        backgroundColor: temaNeutro.cor.superficie,
        borderColor: temaNeutro.cor.destaqueTexto,
        borderWidth: 1.5,
      }),
    );

    await rerender(
      <ThemeProvider>
        <Botao
          titulo="Fantasma"
          onPress={jest.fn()}
          variante="fantasma"
          icone={<Text testID="icone-teste">+</Text>}
          accessibilityLabel="Adicionar item"
        />
      </ThemeProvider>,
    );

    btn = screen.getByRole('button', { name: 'Adicionar item' });
    expect(StyleSheet.flatten(btn.props.style)).toEqual(
      expect.objectContaining({
        backgroundColor: 'transparent',
      }),
    );
    expect(screen.getByTestId('icone-teste')).toBeTruthy();
  });
});
