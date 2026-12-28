import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { useAtualizarPerfil, usePerfil } from '../../../src/dados/consultas/perfil';
import {
  APRESENTACAO_FECHADA,
  ApresentacaoContexto,
} from '../../../src/componentes/ParteDaApresentacao';
import { useSession } from '../../../src/dados/sessao';
import { ThemeProvider } from '../../../src/temas/ThemeProvider';
import * as responsivo from '../../../src/temas/useResponsivo';
import AjustesScreen from '../ajustes';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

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
}));

const mockUseSession = useSession as jest.MockedFunction<typeof useSession>;
const mockUsePerfil = usePerfil as jest.MockedFunction<typeof usePerfil>;
const mockUseAtualizarPerfil = useAtualizarPerfil as jest.MockedFunction<
  typeof useAtualizarPerfil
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

async function renderizarAjustes() {
  return render(
    <ThemeProvider>
      <AjustesScreen />
    </ThemeProvider>,
  );
}

describe('Tela 7 · Ajustes (app/(abas)/ajustes.tsx)', () => {
  let mockSair: jest.Mock;
  let mockMutatePerfil: jest.Mock;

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
      displayName: null,
      avatarUrl: null,
      role: 'director',
      ehDiretor: true,
      nomeExibicao: 'Giorgio',
      inicial: 'G',
      email: 'giorgio@exemplo.com',
      favoriteGenres: [],
      showWatching: true,
      genresPromptedAt: null,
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
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('Rever a apresentação abre a apresentação sem mexer no perfil', async () => {
    const rever = jest.fn();
    await render(
      <ThemeProvider>
        <ApresentacaoContexto.Provider value={{ ...APRESENTACAO_FECHADA, rever }}>
          <AjustesScreen />
        </ApresentacaoContexto.Provider>
      </ThemeProvider>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Rever a apresentação' }));
    expect(rever).toHaveBeenCalledTimes(1);
    expect(mockMutatePerfil).not.toHaveBeenCalled();
  });

  test('a chave de compartilhar o que assiste grava showWatching', async () => {
    await renderizarAjustes();
    await fireEvent(
      screen.getByRole('switch', { name: 'Mostrar o que estou assistindo' }),
      'valueChange',
      false,
    );
    expect(mockMutatePerfil).toHaveBeenCalledWith({ showWatching: false });
  });

  test('mostra os gêneros favoritos e oferece trocar', async () => {
    mockUsePerfil.mockReturnValue({
      ...mockUsePerfil(),
      favoriteGenres: ['terror', 'acao'],
    });
    await renderizarAjustes();

    expect(screen.getByText('Terror, Ação')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Editar gêneros' })).toBeTruthy();
  });

  test('exibe os 4 temas, créditos TMDB/OMDb, Conta, switch Traduzir e oculta importação CSV (A1-A5)', async () => {
    await renderizarAjustes();

    expect(screen.getByText('Bastidores')).toBeTruthy();
    expect(screen.getByText('Neutro')).toBeTruthy();
    expect(screen.getByText('Romance')).toBeTruthy();
    expect(screen.getByText('Suspense e terror')).toBeTruthy();
    expect(screen.getByText('Dica Streaming')).toBeTruthy();
    expect(screen.getAllByText('Em uso')).toHaveLength(1);

    await fireEvent.press(screen.getByRole('button', { name: /Tema Romance/i }));
    expect(mockMutatePerfil).toHaveBeenCalledWith({ theme: 'romance' });

    const chaveTraduzir = screen.getByRole('switch', {
      name: 'Mostrar botão Traduzir nas resenhas',
    });
    expect(chaveTraduzir.props.value).toBe(true);
    await fireEvent(chaveTraduzir, 'valueChange', false);
    expect(mockMutatePerfil).toHaveBeenCalledWith({ showTranslate: false });

    expect(screen.getByText('giorgio@exemplo.com')).toBeTruthy();
    const botaoSair = screen.getByRole('button', { name: 'Sair' });
    expect(StyleSheet.flatten(botaoSair.props.style).minHeight).toBeGreaterThanOrEqual(
      44,
    );
    await fireEvent.press(botaoSair);
    expect(mockSair).toHaveBeenCalledTimes(1);

    expect(screen.getByText('Administração')).toBeTruthy();
    expect(screen.getByText('Cabine de Projeção')).toBeTruthy();
    expect(screen.getByLabelText('Logo TMDB')).toBeTruthy();
    expect(
      screen.getByText(
        'This product uses the TMDB API but is not endorsed or certified by TMDB.',
      ),
    ).toBeTruthy();
    expect(
      screen.getByText('Notas do IMDb, Rotten Tomatoes e Metacritic pela OMDb API.'),
    ).toBeTruthy();

    expect(screen.queryByText(/Importar notas do IMDb/i)).toBeNull();
  });
});
