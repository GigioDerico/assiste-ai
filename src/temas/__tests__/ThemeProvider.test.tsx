import React from 'react';
import { Pressable, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ThemeProvider, useTema } from '../ThemeProvider';
import { temaNeutro } from '../neutro';
import type { Tema, TemaId } from '../tokens';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

function hexParaRgb(hex: string): [number, number, number] {
  const limpo = hex.replace('#', '');
  const valor = parseInt(limpo, 16);
  return [(valor >> 16) & 255, (valor >> 8) & 255, valor & 255];
}

function luminanciaRelativa(hex: string): number {
  const canais = hexParaRgb(hex).map((c) => {
    const srgb = c / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * canais[0] + 0.7152 * canais[1] + 0.0722 * canais[2];
}

function razaoContraste(corA: string, corB: string): number {
  const l1 = luminanciaRelativa(corA);
  const l2 = luminanciaRelativa(corB);
  const maisClaro = Math.max(l1, l2);
  const maisEscuro = Math.min(l1, l2);
  return (maisClaro + 0.05) / (maisEscuro + 0.05);
}

const temaRomanceStub: Tema = {
  ...temaNeutro,
  id: 'romance',
  rotulo: 'Romance',
  descricao: 'Tema de teste romance',
  cor: {
    ...temaNeutro.cor,
    fundo: '#FFF5F7',
  },
};

function ConsumidorTema({ proximoTema = 'romance' }: { proximoTema?: TemaId }) {
  const { tema, temaId, definirTema } = useTema();
  return (
    <View>
      <Text testID="tema-id">{temaId}</Text>
      <Text testID="tema-fundo">{tema.cor.fundo}</Text>
      <Pressable testID="trocar-tema" onPress={() => void definirTema(proximoTema)}>
        <Text>Trocar</Text>
      </Pressable>
    </View>
  );
}

describe('ThemeProvider', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  test('usa o temaNeutro (#FBF8F4) por padrão quando não há tema salvo', async () => {
    await render(
      <ThemeProvider temas={{ neutro: temaNeutro }}>
        <ConsumidorTema />
      </ThemeProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('tema-id').props.children).toBe('neutro');
      expect(screen.getByTestId('tema-fundo').props.children).toBe('#FBF8F4');
    });
  });

  test('lê a chave assisteai.tema ao montar e aplica tema disponível', async () => {
    await AsyncStorage.setItem('assisteai.tema', 'romance');

    await render(
      <ThemeProvider temas={{ neutro: temaNeutro, romance: temaRomanceStub }}>
        <ConsumidorTema />
      </ThemeProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('tema-id').props.children).toBe('romance');
      expect(screen.getByTestId('tema-fundo').props.children).toBe('#FFF5F7');
    });
  });

  test('faz fallback seguro para temaNeutro se o TemaId persistido ainda não estiver em temas', async () => {
    await AsyncStorage.setItem('assisteai.tema', 'suspense');

    await render(
      <ThemeProvider temas={{ neutro: temaNeutro }}>
        <ConsumidorTema />
      </ThemeProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('tema-id').props.children).toBe('neutro');
      expect(screen.getByTestId('tema-fundo').props.children).toBe('#FBF8F4');
    });
  });

  test('definirTema atualiza o estado e persiste na chave assisteai.tema', async () => {
    await render(
      <ThemeProvider temas={{ neutro: temaNeutro, romance: temaRomanceStub }}>
        <ConsumidorTema proximoTema="romance" />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('tema-id').props.children).toBe('neutro');

    await fireEvent.press(screen.getByTestId('trocar-tema'));

    await waitFor(() => {
      expect(screen.getByTestId('tema-id').props.children).toBe('romance');
      expect(screen.getByTestId('tema-fundo').props.children).toBe('#FFF5F7');
    });

    expect(await AsyncStorage.getItem('assisteai.tema')).toBe('romance');
  });
});

describe('temaNeutro - contraste WCAG 2.1', () => {
  test('atende razão >= 4,5:1 nos pares principais de texto e destaque', () => {
    const { cor } = temaNeutro;

    expect(razaoContraste(cor.texto, cor.fundo)).toBeGreaterThanOrEqual(4.5);
    expect(razaoContraste(cor.texto, cor.superficie)).toBeGreaterThanOrEqual(4.5);
    expect(razaoContraste(cor.textoSuave, cor.fundo)).toBeGreaterThanOrEqual(4.5);
    expect(razaoContraste(cor.textoSuave, cor.superficie)).toBeGreaterThanOrEqual(4.5);
    expect(razaoContraste(cor.sobreDestaque, cor.destaque)).toBeGreaterThanOrEqual(4.5);
  });
});
