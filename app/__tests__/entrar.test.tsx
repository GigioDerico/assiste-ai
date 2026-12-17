import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { verificarConvitePorEmail } from '../../src/dados/consultas/cabine';
import { type ResultadoOtp } from '../../src/dominio/autenticacao';
import { ThemeProvider } from '../../src/temas/ThemeProvider';
import { temaNeutro } from '../../src/temas/neutro';
import * as responsivo from '../../src/temas/useResponsivo';
import EntrarScreen from '../entrar';

const mockEnviarLinkAcesso = jest.fn<Promise<ResultadoOtp>, [string]>();
const mockEntrarComSenha = jest.fn<Promise<ResultadoOtp>, [string, string]>();
const mockEnviarLinkNovaSenha = jest.fn<Promise<ResultadoOtp>, [string]>();

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('../../src/dados/sessao', () => ({
  useSession: () => ({
    sessao: null,
    carregando: false,
    sair: jest.fn(),
    enviarLinkAcesso: mockEnviarLinkAcesso,
    entrarComSenha: mockEntrarComSenha,
    enviarLinkNovaSenha: mockEnviarLinkNovaSenha,
    atualizarSenha: jest.fn(),
  }),
}));

jest.mock('../../src/dados/consultas/cabine', () => ({
  verificarConvitePorEmail: jest.fn(),
}));

const mockVerificarConvite = verificarConvitePorEmail as jest.MockedFunction<
  typeof verificarConvitePorEmail
>;

async function renderizarEntrar() {
  return render(
    <ThemeProvider>
      <EntrarScreen />
    </ThemeProvider>,
  );
}

describe('Tela 1 · Entrar (app/entrar.tsx)', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    jest.spyOn(responsivo, 'useResponsivo').mockReturnValue({
      largura: 390,
      altura: 844,
      ehDesktop: false,
      ehTelaLarga: false,
    });
    mockEntrarComSenha.mockResolvedValue({ ok: true, mensagem: '' });
    mockEnviarLinkAcesso.mockResolvedValue({ ok: true, mensagem: '' });
    mockEnviarLinkNovaSenha.mockResolvedValue({ ok: true, mensagem: 'Enviado' });
    mockVerificarConvite.mockResolvedValue({
      allowed: true,
      hasAccount: true,
      hasPendingInvite: false,
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('renderiza entrada por e-mail e senha, Esqueci a senha e Entrar com link por e-mail', async () => {
    await renderizarEntrar();

    expect(
      screen.getByLabelText('Logo do Assiste Aí: três pessoas no sofá com pipoca e play'),
    ).toBeTruthy();
    expect(screen.getByText('Suas notas de filmes e séries, num lugar só.')).toBeTruthy();

    const inputEmail = screen.getByLabelText('E-mail');
    const inputSenha = screen.getByLabelText('Senha');
    expect(inputEmail.props.placeholder).toBe('voce@email.com');
    expect(inputSenha.props.secureTextEntry).toBe(true);

    const botaoEntrar = screen.getByRole('button', { name: 'Entrar' });
    expect(StyleSheet.flatten(botaoEntrar.props.style).minHeight).toBeGreaterThanOrEqual(44);
    expect(screen.getByRole('button', { name: 'Esqueci a senha' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Entrar com link por e-mail' })).toBeTruthy();
    expect(
      screen.getByText(
        'O Assiste Aí funciona por convite. Recebeu um? Abra o e-mail do convite para criar sua senha.',
      ),
    ).toBeTruthy();

    await fireEvent.changeText(inputEmail, 'Ana@Exemplo.com');
    await fireEvent.changeText(inputSenha, 'segredo123');
    await fireEvent.press(botaoEntrar);

    await waitFor(() => {
      expect(mockEntrarComSenha).toHaveBeenCalledWith('ana@exemplo.com', 'segredo123');
    });
  });

  test('exibe estado Sem convite quando e-mail não tem convite no link mágico', async () => {
    mockVerificarConvite.mockResolvedValue({
      allowed: false,
      hasAccount: false,
      hasPendingInvite: false,
    });

    await renderizarEntrar();
    await fireEvent.press(screen.getByRole('button', { name: 'Entrar com link por e-mail' }));

    await fireEvent.changeText(screen.getByLabelText('E-mail'), 'estranho@exemplo.com');
    await fireEvent.press(screen.getByRole('button', { name: 'Receber link de acesso' }));

    expect(await screen.findByText('Este e-mail ainda não tem convite')).toBeTruthy();
    expect(mockEnviarLinkAcesso).not.toHaveBeenCalled();
  });

  test('fluxo Esqueci a senha envia link de nova senha e permite voltar', async () => {
    await renderizarEntrar();
    await fireEvent.press(screen.getByRole('button', { name: 'Esqueci a senha' }));

    expect(
      screen.getByText('Digite seu e-mail e mandamos um link para você criar uma senha nova.'),
    ).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('E-mail'), 'ana@exemplo.com');
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar link para nova senha' }));

    await waitFor(() => {
      expect(mockEnviarLinkNovaSenha).toHaveBeenCalledWith('ana@exemplo.com');
    });
    expect(
      screen.getByText(
        'Link enviado. Abra seu e-mail e clique no link para criar a senha nova. Ele vale por 1 hora.',
      ),
    ).toBeTruthy();
  });

  test('no desktop (> 760px) exibe layout dividido com "Entrar" e os 3 destaques', async () => {
    jest.spyOn(responsivo, 'useResponsivo').mockReturnValue({
      largura: 1280,
      altura: 800,
      ehDesktop: true,
      ehTelaLarga: true,
    });

    await renderizarEntrar();

    expect(screen.getByTestId('painel-apresentacao')).toBeTruthy();
    expect(screen.getByText('Busca única')).toBeTruthy();
    expect(screen.getByText('Todas as notas')).toBeTruthy();
    expect(screen.getByText('Suas listas')).toBeTruthy();

    const input = screen.getByLabelText('E-mail');
    expect(StyleSheet.flatten(input.props.style).backgroundColor).toBe(temaNeutro.cor.fundo);
  });
});
