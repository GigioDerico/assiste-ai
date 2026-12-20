import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import {
  aceitarConviteComSenha,
  buscarConvitePorToken,
} from '../../src/dados/consultas/cabine';
import { useSession } from '../../src/dados/sessao';
import { ThemeProvider } from '../../src/temas/ThemeProvider';
import * as responsivo from '../../src/temas/useResponsivo';
import SenhaScreen from '../senha';

const mockReplace = jest.fn();
const mockUseLocalSearchParams = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
  }),
  useLocalSearchParams: () => mockUseLocalSearchParams(),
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

jest.mock('../../src/dados/sessao', () => ({
  useSession: jest.fn(),
}));

jest.mock('../../src/dados/consultas/cabine', () => ({
  buscarConvitePorToken: jest.fn(),
  aceitarConviteComSenha: jest.fn(),
}));

const mockUseSession = useSession as jest.MockedFunction<typeof useSession>;
const mockBuscarConvite = buscarConvitePorToken as jest.MockedFunction<
  typeof buscarConvitePorToken
>;
const mockAceitarConvite = aceitarConviteComSenha as jest.MockedFunction<
  typeof aceitarConviteComSenha
>;

describe('Tela Criar senha (app/senha.tsx)', () => {
  let mockEntrarComSenha: jest.Mock;
  let mockAtualizarSenha: jest.Mock;

  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    jest.spyOn(responsivo, 'useResponsivo').mockReturnValue({
      largura: 1280,
      altura: 800,
      ehDesktop: true,
      ehTelaLarga: true,
    });

    mockEntrarComSenha = jest.fn().mockResolvedValue({ ok: true, mensagem: '' });
    mockAtualizarSenha = jest.fn().mockResolvedValue({ ok: true, mensagem: '' });

    mockUseSession.mockReturnValue({
      sessao: null,
      carregando: false,
      sair: jest.fn(),
      enviarLinkAcesso: jest.fn(),
      entrarComSenha: mockEntrarComSenha,
      enviarLinkNovaSenha: jest.fn(),
      atualizarSenha: mockAtualizarSenha,
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('fluxo de convite válido cria senha, faz login e mostra sucesso', async () => {
    mockUseLocalSearchParams.mockReturnValue({ convite: 'token-abc' });
    mockBuscarConvite.mockResolvedValue({
      valid: true,
      expired: false,
      email: 'ana@email.com',
      name: 'Ana',
      role: 'critic',
      note: null,
      expiresAt: '2026-12-24T00:00:00Z',
      invitedByName: 'Giorgio',
    });
    mockAceitarConvite.mockResolvedValue({ ok: true, email: 'ana@email.com' });

    await render(
      <ThemeProvider>
        <SenhaScreen />
      </ThemeProvider>,
    );

    expect(await screen.findByText('Oi, Ana! Crie sua senha')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Crie uma senha'), 'segredo123');
    await fireEvent.changeText(screen.getByLabelText('Repita a senha'), 'segredo123');
    await fireEvent.press(screen.getByRole('button', { name: 'Criar senha e entrar' }));

    await waitFor(() => {
      expect(mockAceitarConvite).toHaveBeenCalledWith({
        token: 'token-abc',
        password: 'segredo123',
      });
    });
    expect(mockEntrarComSenha).toHaveBeenCalledWith('ana@email.com', 'segredo123');
    expect(screen.getByText('Pronto, sua conta está criada')).toBeTruthy();
  });

  test('exibe aviso de convite vencido quando expirado', async () => {
    mockUseLocalSearchParams.mockReturnValue({ convite: 'token-expirado' });
    mockBuscarConvite.mockResolvedValue({
      valid: false,
      expired: true,
      email: 'ana@email.com',
      name: 'Ana',
      role: 'critic',
      note: null,
      expiresAt: '2026-12-10T00:00:00Z',
      invitedByName: 'Giorgio',
    });

    await render(
      <ThemeProvider>
        <SenhaScreen />
      </ThemeProvider>,
    );

    expect(await screen.findByText('Este convite venceu')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Ir para Entrar' }));
    expect(mockReplace).toHaveBeenCalledWith('/entrar');
  });

  test('modo senha nova salva atualização e exibe confirmação', async () => {
    mockUseLocalSearchParams.mockReturnValue({ modo: 'nova' });

    await render(
      <ThemeProvider>
        <SenhaScreen />
      </ThemeProvider>,
    );

    expect(screen.getByText('Crie uma senha nova')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Senha nova'), 'novasenha99');
    await fireEvent.changeText(screen.getByLabelText('Repita a senha'), 'novasenha99');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar senha nova' }));

    await waitFor(() => {
      expect(mockAtualizarSenha).toHaveBeenCalledWith('novasenha99');
    });
    expect(screen.getByText('Senha nova salva')).toBeTruthy();
  });
});
