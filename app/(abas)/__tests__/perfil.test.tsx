import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { useAssistidos, useQueroAssistir } from '../../../src/dados/consultas/listas';
import {
  useAtualizarAvatar,
  useAtualizarPerfil,
  usePerfil,
  useRemoverAvatar,
} from '../../../src/dados/consultas/perfil';
import { useSession } from '../../../src/dados/sessao';
import { ThemeProvider } from '../../../src/temas/ThemeProvider';
import * as responsivo from '../../../src/temas/useResponsivo';
import PerfilScreen from '../perfil';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const mockPush = jest.fn();

jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    SafeAreaView: ({ children, ...props }: { children: React.ReactNode }) => (
      <View {...props}>{children}</View>
    ),
  };
});

jest.mock('../../../src/dados/sessao', () => ({
  useSession: jest.fn(),
}));

jest.mock('../../../src/dados/consultas/perfil', () => ({
  usePerfil: jest.fn(),
  useAtualizarPerfil: jest.fn(),
  useAtualizarAvatar: jest.fn(),
  useRemoverAvatar: jest.fn(),
}));

jest.mock('../../../src/dados/consultas/listas', () => ({
  useAssistidos: jest.fn(),
  useQueroAssistir: jest.fn(),
}));

jest.mock('../../../src/dados/consultas/reprise', () => ({
  useColecaoReprises: jest.fn(() => ({ data: undefined })),
}));

const mockUseSession = useSession as jest.MockedFunction<typeof useSession>;
const mockUsePerfil = usePerfil as jest.MockedFunction<typeof usePerfil>;
const mockUseAtualizarPerfil = useAtualizarPerfil as jest.MockedFunction<
  typeof useAtualizarPerfil
>;
const mockUseAtualizarAvatar = useAtualizarAvatar as jest.MockedFunction<
  typeof useAtualizarAvatar
>;
const mockUseRemoverAvatar = useRemoverAvatar as jest.MockedFunction<
  typeof useRemoverAvatar
>;
const mockUseAssistidos = useAssistidos as jest.MockedFunction<typeof useAssistidos>;
const mockUseQueroAssistir = useQueroAssistir as jest.MockedFunction<
  typeof useQueroAssistir
>;

function criarSessao(email = 'giorgio@exemplo.com'): Session {
  return {
    access_token: 'tok',
    refresh_token: 'ref',
    expires_in: 3600,
    token_type: 'bearer',
    user: {
      id: 'user-123',
      email,
      app_metadata: {},
      user_metadata: {},
      aud: 'authenticated',
      created_at: '',
    },
  };
}

describe('Tela de Perfil (app/(abas)/perfil.tsx)', () => {
  let mockSair: jest.Mock;
  let mockMutatePerfil: jest.Mock;
  let mockMutateAvatar: jest.Mock;
  let mockMutateRemoverAvatar: jest.Mock;

  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    jest.spyOn(responsivo, 'useResponsivo').mockReturnValue({
      largura: 1280,
      altura: 800,
      ehDesktop: true,
      ehTelaLarga: true,
    });

    mockSair = jest.fn().mockResolvedValue(undefined);
    mockMutatePerfil = jest.fn().mockResolvedValue(undefined);
    mockMutateAvatar = jest.fn().mockResolvedValue('https://exemplo.com/avatar.jpg');
    mockMutateRemoverAvatar = jest.fn().mockResolvedValue(undefined);

    mockUseSession.mockReturnValue({
      sessao: criarSessao(),
      carregando: false,
      sair: mockSair,
      enviarLinkAcesso: jest.fn(),
      entrarComSenha: jest.fn(),
      enviarLinkNovaSenha: jest.fn(),
      atualizarSenha: jest.fn(),
    });

    mockUsePerfil.mockReturnValue({
      theme: 'neutro',
      showTranslate: true,
      showWatching: true,
      displayName: 'Giorgio',
      avatarUrl: null,
      role: 'director',
      ehDiretor: true,
      nomeExibicao: 'Giorgio',
      inicial: 'G',
      email: 'giorgio@exemplo.com',
      favoriteGenres: ['drama', 'terror'],
      genresPromptedAt: '2026-12-23T10:00:00Z',
      onboardingFinishedAt: null,
      appTourSeenAt: null,
      carregado: true,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });

    mockUseAtualizarPerfil.mockReturnValue({
      mutateAsync: mockMutatePerfil,
      isPending: false,
    } as unknown as ReturnType<typeof useAtualizarPerfil>);

    mockUseAtualizarAvatar.mockReturnValue({
      mutateAsync: mockMutateAvatar,
      isPending: false,
    } as unknown as ReturnType<typeof useAtualizarAvatar>);

    mockUseRemoverAvatar.mockReturnValue({
      mutateAsync: mockMutateRemoverAvatar,
      isPending: false,
    } as unknown as ReturnType<typeof useRemoverAvatar>);

    mockUseAssistidos.mockReturnValue({
      itens: [],
      total: 6,
      mediaNotas: 8.2,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });

    mockUseQueroAssistir.mockReturnValue({
      itens: [],
      total: 3,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('sem nome salvo, o campo fica vazio em vez de sugerir outro nome', async () => {
    mockUsePerfil.mockReturnValue({
      ...mockUsePerfil(),
      displayName: null,
      nomeExibicao: 'Cinéfilo',
    });
    await render(
      <ThemeProvider>
        <PerfilScreen />
      </ThemeProvider>,
    );
    expect(screen.getByLabelText('Como você quer ser chamado').props.value).toBe('');
  });

  test('exibe carteirinha, permite adicionar foto, editar nome e sair do app', async () => {
    await render(
      <ThemeProvider>
        <PerfilScreen />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('carteirinha-perfil')).toBeTruthy();
    expect(screen.getByTestId('selo-diretor')).toBeTruthy();
    expect(screen.getByText('CARTEIRINHA')).toBeTruthy();
    expect(screen.getByText('Giorgio')).toBeTruthy();
    expect(screen.getByText('giorgio@exemplo.com')).toBeTruthy();
    expect(screen.getByText('6 assistidos · média 8,2 · 3 na lista')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Adicionar foto' }));
    expect(mockMutateAvatar).toHaveBeenCalledTimes(1);

    const inputNome = screen.getByLabelText('Como você quer ser chamado');
    await fireEvent.changeText(inputNome, 'Giorgio Derico');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar nome' }));
    await waitFor(() => {
      expect(mockMutatePerfil).toHaveBeenCalledWith({ displayName: 'Giorgio Derico' });
    });
    expect(screen.getByText('Nome salvo na sua conta.')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Sair do app' }));
    expect(mockSair).toHaveBeenCalledTimes(1);
  });

  test('mostra os gêneros favoritos e abre a edição', async () => {
    await render(
      <ThemeProvider>
        <PerfilScreen />
      </ThemeProvider>,
    );

    expect(screen.getByText('Drama')).toBeTruthy();
    expect(screen.getByText('Terror')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Editar gêneros' }));
    expect(mockPush).toHaveBeenCalledWith('/generos');
  });

  test('exibe foto existente e permite remover foto de avatar', async () => {
    mockUsePerfil.mockReturnValue({
      theme: 'neutro',
      showTranslate: true,
      showWatching: true,
      displayName: 'Giorgio',
      avatarUrl: 'https://exemplo.com/avatar.jpg',
      role: 'critic',
      ehDiretor: false,
      nomeExibicao: 'Giorgio',
      inicial: 'G',
      email: 'giorgio@exemplo.com',
      favoriteGenres: ['drama', 'terror'],
      genresPromptedAt: '2026-12-23T10:00:00Z',
      onboardingFinishedAt: null,
      appTourSeenAt: null,
      carregado: true,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });

    await render(
      <ThemeProvider>
        <PerfilScreen />
      </ThemeProvider>,
    );

    expect(screen.getAllByLabelText('Foto de perfil de Giorgio').length).toBeGreaterThan(
      0,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Remover foto' }));
    expect(mockMutateRemoverAvatar).toHaveBeenCalledTimes(1);
  });
});
