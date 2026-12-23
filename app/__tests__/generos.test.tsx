import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { useAtualizarPerfil, usePerfil } from '../../src/dados/consultas/perfil';
import { ThemeProvider } from '../../src/temas/ThemeProvider';
import GenerosScreen from '../generos';

const mockBack = jest.fn();
const mockReplace = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: mockBack, replace: mockReplace, canGoBack: () => true }),
}));

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    SafeAreaView: ({ children, ...props }: { children: React.ReactNode }) => (
      <View {...props}>{children}</View>
    ),
  };
});

jest.mock('../../src/dados/consultas/perfil', () => ({
  usePerfil: jest.fn(),
  useAtualizarPerfil: jest.fn(),
}));

describe('Gêneros favoritos (app/generos.tsx)', () => {
  const gravar = jest.fn();

  function perfil(genresPromptedAt: string | null, favoriteGenres: string[] = []) {
    (usePerfil as jest.Mock).mockReturnValue({ genresPromptedAt, favoriteGenres });
  }

  async function abrir() {
    await render(
      <ThemeProvider>
        <GenerosScreen />
      </ThemeProvider>,
    );
  }

  const botao = (name: string) => screen.getByRole('button', { name });

  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    gravar.mockResolvedValue(undefined);
    (useAtualizarPerfil as jest.Mock).mockReturnValue({
      mutateAsync: gravar,
      isPending: false,
    });
  });

  test('primeiro acesso: salva na ordem de escolha e vai para a Bilheteria', async () => {
    perfil(null);
    await abrir();
    expect(botao('Salvar').props.accessibilityState.disabled).toBe(true);

    await fireEvent.press(botao('Terror'));
    await fireEvent.press(botao('Ação'));
    expect(screen.getByText('2 de 5')).toBeTruthy();
    await fireEvent.press(botao('Salvar'));

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/'));
    expect(gravar).toHaveBeenCalledWith({
      favoriteGenres: ['terror', 'acao'],
      genresPromptedAt: expect.any(String),
    });
  });

  test('Pular grava só a data', async () => {
    perfil(null);
    await abrir();
    await fireEvent.press(botao('Pular'));

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/'));
    expect(gravar).toHaveBeenCalledWith({ genresPromptedAt: expect.any(String) });
  });

  test('editando: mostra os marcados e Voltar não grava', async () => {
    perfil('2026-12-23T10:00:00Z', ['drama']);
    await abrir();

    expect(botao('Drama').props.accessibilityState.selected).toBe(true);
    expect(screen.queryByRole('button', { name: 'Pular' })).toBeNull();
    await fireEvent.press(botao('Voltar'));
    expect(mockBack).toHaveBeenCalled();
    expect(gravar).not.toHaveBeenCalled();
  });

  test('falha ao gravar mostra erro e não sai', async () => {
    perfil(null);
    gravar.mockRejectedValueOnce(new Error('falhou'));
    await abrir();
    await fireEvent.press(botao('Pular'));

    await waitFor(() =>
      expect(screen.getByText('Não foi possível salvar agora.')).toBeTruthy(),
    );
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
