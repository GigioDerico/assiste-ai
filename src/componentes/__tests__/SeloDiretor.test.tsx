import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { ThemeProvider } from '../../temas/ThemeProvider';
import { LISTA_TEMAS } from '../../temas/indice';
import { SeloDiretor } from '../SeloDiretor';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('SeloDiretor', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test.each(LISTA_TEMAS.map((t) => [t.id, t]))(
    'renderiza selo inclinado com cadeira de diretor no tema %s (padrão e invertido)',
    async (temaId, tema) => {
      await AsyncStorage.setItem('assisteai.tema', temaId);

      const { rerender } = await render(
        <ThemeProvider>
          <SeloDiretor />
        </ThemeProvider>,
      );

      const selo = await screen.findByTestId('selo-diretor');
      const estilo = StyleSheet.flatten(selo.props.style);
      expect(estilo.borderColor).toBe(tema.cor.destaqueTexto);
      expect(estilo.backgroundColor).toBe(tema.cor.superficie);
      expect(screen.getByText('DIRETOR')).toBeTruthy();

      await rerender(
        <ThemeProvider>
          <SeloDiretor invertido compacto />
        </ThemeProvider>,
      );

      const seloInvertido = screen.getByTestId('selo-diretor');
      const estiloInvertido = StyleSheet.flatten(seloInvertido.props.style);
      expect(estiloInvertido.borderColor).toBe(tema.cor.sobreDestaque);
      expect(estiloInvertido.backgroundColor).toBe(tema.cor.sobreDestaque);
    },
  );
});
