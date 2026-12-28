import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { useAtualizarPerfil, usePerfil } from '../../src/dados/consultas/perfil';
import { ThemeProvider } from '../../src/temas/ThemeProvider';
import EstreiaScreen from '../estreia';

const mockReplace = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-router', () => ({ useRouter: () => ({ replace: mockReplace }) }));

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

describe('Sessão de estreia (app/estreia.tsx)', () => {
  const gravar = jest.fn();
  const agora = expect.any(String);

  async function abrir(displayName: string | null = null, extra = {}) {
    (usePerfil as jest.Mock).mockReturnValue({
      carregado: true,
      isError: false,
      displayName,
      favoriteGenres: [],
      ehDiretor: false,
      ...extra,
    });
    await render(
      <ThemeProvider>
        <EstreiaScreen />
      </ThemeProvider>,
    );
  }

  const botao = (name: string) => screen.getByRole('button', { name });
  const campoNome = () => screen.getByLabelText('Como você quer ser chamado');

  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    gravar.mockResolvedValue(undefined);
    (useAtualizarPerfil as jest.Mock).mockReturnValue({
      mutateAsync: gravar,
      isPending: false,
    });
  });

  test('convite com nome já vem preenchido', async () => {
    await abrir('Marina');
    expect(campoNome().props.value).toBe('Marina');
  });

  test('convite sem nome deixa o campo vazio e o ingresso à espera', async () => {
    await abrir(null);
    expect(campoNome().props.value).toBe('');
    expect(screen.getByText('Seu nome aqui')).toBeTruthy();
  });

  test('o nome tem limite de 80 letras', async () => {
    await abrir();
    expect(campoNome().props.maxLength).toBe(80);
  });

  test('Continuar grava nome e tema antes de abrir os gêneros', async () => {
    await abrir();
    await fireEvent.changeText(campoNome(), 'Ana');
    await fireEvent.press(botao('Tema Suspense e terror'));
    expect(gravar).not.toHaveBeenCalled();

    await fireEvent.press(botao('Continuar'));

    await waitFor(() => expect(screen.getByText('Passo 2 de 2')).toBeTruthy());
    expect(gravar).toHaveBeenCalledWith({ displayName: 'Ana', theme: 'suspense' });
  });

  test('Continuar sem mexer em nada não apaga o nome do convite', async () => {
    await abrir('Marina');
    await fireEvent.press(botao('Continuar'));
    await waitFor(() => expect(screen.getByText('Passo 2 de 2')).toBeTruthy());
    expect(gravar).not.toHaveBeenCalled();
  });

  test('Entrar no app grava os gêneros e o fim, e só então abre a Bilheteria', async () => {
    let concluir!: () => void;
    await abrir('Marina');
    await fireEvent.press(botao('Continuar'));
    await waitFor(() => expect(botao('Terror')).toBeTruthy());
    await fireEvent.press(botao('Terror'));
    gravar.mockReturnValue(new Promise<void>((resolve) => (concluir = resolve)));

    await fireEvent.press(botao('Entrar no app'));
    expect(gravar).toHaveBeenCalledWith({
      favoriteGenres: ['terror'],
      genresPromptedAt: agora,
      onboardingFinishedAt: agora,
    });
    expect(mockReplace).not.toHaveBeenCalled();

    concluir();
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/'));
  });

  test('Pular no passo 1 encerra os dois passos e mantém o tema escolhido', async () => {
    await abrir();
    await fireEvent.press(botao('Tema Romance'));
    await fireEvent.press(botao('Pular'));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/'));
    expect(gravar).toHaveBeenCalledWith({
      theme: 'romance',
      genresPromptedAt: agora,
      onboardingFinishedAt: agora,
    });
  });

  test('Pular no passo 2 não grava os gêneros tocados', async () => {
    await abrir('Marina');
    await fireEvent.press(botao('Continuar'));
    await waitFor(() => expect(botao('Terror')).toBeTruthy());
    await fireEvent.press(botao('Terror'));
    await fireEvent.press(botao('Pular'));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/'));
    expect(gravar).toHaveBeenCalledWith({
      genresPromptedAt: agora,
      onboardingFinishedAt: agora,
    });
  });

  test('Voltar retorna ao passo 1 com o nome digitado', async () => {
    await abrir();
    await fireEvent.changeText(campoNome(), 'Ana');
    await fireEvent.press(botao('Continuar'));
    await waitFor(() => expect(botao('Voltar')).toBeTruthy());
    await fireEvent.press(botao('Voltar'));
    expect(campoNome().props.value).toBe('Ana');
  });

  test('erro ao gravar mantém o passo e avisa', async () => {
    gravar.mockRejectedValue(new Error('rede'));
    await abrir();
    await fireEvent.changeText(campoNome(), 'Ana');
    await fireEvent.press(botao('Continuar'));
    await waitFor(() =>
      expect(screen.getByText('Não foi possível salvar agora.')).toBeTruthy(),
    );
    expect(screen.getByText('Passo 1 de 2')).toBeTruthy();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  test('espera o perfil carregar antes de mostrar o campo', async () => {
    await abrir(null, { carregado: false });
    expect(screen.queryByLabelText('Como você quer ser chamado')).toBeNull();
  });
});
