import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { render, screen, waitFor } from '@testing-library/react-native';

import { ThemeProvider } from '../../temas/ThemeProvider';
import { temaNeutro } from '../../temas/neutro';
import type { Tema } from '../../temas/tokens';
import { Logo } from '../Logo';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const LABEL_LOGO = 'Logo do Assiste Aí: três pessoas no sofá com pipoca e play';

function hexParaArgb(hex: string): string {
  const limpo = hex.replace('#', '');
  const argb = (0xff000000 | parseInt(limpo, 16)) >>> 0;
  return String(argb);
}

const temaSuspenseStub: Tema = {
  ...temaNeutro,
  id: 'suspense',
  rotulo: 'Suspense e terror',
  descricao: 'Tema escuro de teste',
  cor: {
    ...temaNeutro.cor,
    fundo: '#0E0D0D',
    texto: '#EDE6E3',
    sobreDestaque: '#FFFFFF',
  },
  extras: {
    ...temaNeutro.extras,
    logo: {
      sofa: '#B3201F',
      sofaBrilho: '#D2413A',
      traco: '#EDE6E3',
      brilho: '#E5534B',
      listra: '#B3201F',
      pipoca: '#F4EDEA',
      textoAi: '#E5534B',
      fundoIcone: '#050505',
    },
  },
};

describe('Logo', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test('renderiza SVG com accessibilityLabel e wordmark ASSISTE AÍ', async () => {
    await render(
      <ThemeProvider>
        <Logo comTexto />
      </ThemeProvider>,
    );

    const svg = screen.getByLabelText(LABEL_LOGO);
    expect(svg).toBeTruthy();
    expect(svg.props.accessibilityRole).toBe('image');
    expect(svg.props.vbWidth).toBe(120);
    expect(svg.props.vbHeight).toBe(94);
    expect(screen.getByText(/ASSISTE/)).toBeTruthy();
    expect(screen.getByText('AÍ')).toBeTruthy();
  });

  test('omite o wordmark quando comTexto é false ou omitido', async () => {
    await render(
      <ThemeProvider>
        <Logo />
      </ThemeProvider>,
    );

    expect(screen.getByLabelText(LABEL_LOGO)).toBeTruthy();
    expect(screen.queryByText('AÍ')).toBeNull();
  });

  test('aplica as dimensões proporcionais 120:94 para pequeno, medio e grande', async () => {
    const { rerender } = await render(
      <ThemeProvider>
        <Logo tamanho="pequeno" />
      </ThemeProvider>,
    );
    expect(screen.getByLabelText(LABEL_LOGO).props.width).toBe(64);
    expect(screen.getByLabelText(LABEL_LOGO).props.height).toBe(50);

    await rerender(
      <ThemeProvider>
        <Logo tamanho="medio" />
      </ThemeProvider>,
    );
    expect(screen.getByLabelText(LABEL_LOGO).props.width).toBe(96);
    expect(screen.getByLabelText(LABEL_LOGO).props.height).toBe(75);

    await rerender(
      <ThemeProvider>
        <Logo tamanho="grande" />
      </ThemeProvider>,
    );
    expect(screen.getByLabelText(LABEL_LOGO).props.width).toBe(150);
    expect(screen.getByLabelText(LABEL_LOGO).props.height).toBe(118);
  });

  test('adapta fundo, traços e palavra ASSISTE na variante icone', async () => {
    await render(
      <ThemeProvider>
        <Logo variante="icone" comTexto />
      </ThemeProvider>,
    );

    const container = screen.getByTestId('logo-container');
    expect(container.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          backgroundColor: temaNeutro.extras.logo.fundoIcone,
        }),
      ]),
    );

    const assiste = screen.getByText(/ASSISTE/);
    expect(assiste.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          color: temaNeutro.cor.sobreDestaque,
          fontFamily: temaNeutro.fonte.titulo,
        }),
      ]),
    );

    const ai = screen.getByText('AÍ');
    expect(ai.props.style).toEqual(
      expect.objectContaining({
        color: temaNeutro.extras.logo.textoAi,
      }),
    );

    const svgJson = JSON.stringify(screen.toJSON());
    expect(svgJson).toContain(hexParaArgb('#F4F7FB'));
    expect(svgJson).toContain(hexParaArgb(temaNeutro.extras.logo.sofa));
  });

  test('usa os tokens do tema ativo para cores da logo e wordmark', async () => {
    await AsyncStorage.setItem('assisteai.tema', 'suspense');

    await render(
      <ThemeProvider temas={{ neutro: temaNeutro, suspense: temaSuspenseStub }}>
        <Logo comTexto />
      </ThemeProvider>,
    );

    await waitFor(() => {
      const ai = screen.getByText('AÍ');
      expect(ai.props.style).toEqual(
        expect.objectContaining({
          color: temaSuspenseStub.extras.logo.textoAi,
        }),
      );
    });

    const svgJson = JSON.stringify(screen.toJSON());
    expect(svgJson).toContain(hexParaArgb(temaSuspenseStub.extras.logo.sofa));
    expect(svgJson).toContain(hexParaArgb(temaSuspenseStub.cor.fundo));
  });
});
