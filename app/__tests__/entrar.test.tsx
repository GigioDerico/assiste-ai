import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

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

const mockSolicitarAcesso = jest.fn();
jest.mock('../../src/dados/consultas/cabine', () => ({
  solicitarAcesso: (pedido: unknown) => mockSolicitarAcesso(pedido),
}));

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
    expect(StyleSheet.flatten(botaoEntrar.props.style).minHeight).toBeGreaterThanOrEqual(
      44,
    );
    expect(screen.getByRole('button', { name: 'Esqueci a senha' })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Entrar com link por e-mail' }),
    ).toBeTruthy();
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

  test('exibe resposta neutra para endereco desconhecido', async () => {
    await renderizarEntrar();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Entrar com link por e-mail' }),
    );

    await fireEvent.changeText(screen.getByLabelText('E-mail'), 'estranho@exemplo.com');
    await fireEvent.press(screen.getByRole('button', { name: 'Receber link de acesso' }));

    expect(
      await screen.findByText(
        'Se houver uma conta para este e-mail, você receberá um link de acesso.',
      ),
    ).toBeTruthy();
    expect(mockEnviarLinkAcesso).toHaveBeenCalledWith('estranho@exemplo.com');
  });

  test('fluxo Esqueci a senha envia link de nova senha e permite voltar', async () => {
    await renderizarEntrar();
    await fireEvent.press(screen.getByRole('button', { name: 'Esqueci a senha' }));

    expect(
      screen.getByText(
        'Digite seu e-mail e mandamos um link para você criar uma senha nova.',
      ),
    ).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('E-mail'), 'ana@exemplo.com');
    await fireEvent.press(
      screen.getByRole('button', { name: 'Enviar link para nova senha' }),
    );

    await waitFor(() => {
      expect(mockEnviarLinkNovaSenha).toHaveBeenCalledWith('ana@exemplo.com');
    });
    expect(
      screen.getByText(
        'Link enviado. Abra seu e-mail e clique no link para criar a senha nova. Ele vale por 1 hora.',
      ),
    ).toBeTruthy();
  });

  test('o olho mostra a senha digitada', async () => {
    await renderizarEntrar();
    await fireEvent.press(screen.getByRole('button', { name: 'Mostrar senha' }));
    expect(screen.getByLabelText('Senha').props.secureTextEntry).toBe(false);
  });

  async function preencherPedido() {
    await renderizarEntrar();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Não tem convite? Pedir acesso' }),
    );
    await fireEvent.changeText(screen.getByLabelText('Nome'), 'Ana');
    await fireEvent.changeText(screen.getByLabelText('E-mail'), 'Ana@Exemplo.com');
  }

  test('pedir acesso envia os dados e confirma', async () => {
    mockSolicitarAcesso.mockResolvedValue({ ok: true });
    await preencherPedido();
    await fireEvent.changeText(
      screen.getByLabelText('WhatsApp (opcional)'),
      '11999998888',
    );
    await fireEvent.changeText(screen.getByLabelText('Recado (opcional)'), 'Oi');
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar pedido' }));

    expect(
      await screen.findByText(
        'Pedido enviado. Se for aprovado, você recebe o convite para criar sua senha.',
      ),
    ).toBeTruthy();
    expect(mockSolicitarAcesso).toHaveBeenCalledWith({
      nome: 'Ana',
      email: 'ana@exemplo.com',
      telefone: '5511999998888',
      recado: 'Oi',
    });
  });

  test('pedido incompleto avisa e não envia', async () => {
    await renderizarEntrar();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Não tem convite? Pedir acesso' }),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar pedido' }));
    expect(await screen.findByText('Digite seu nome.')).toBeTruthy();
    expect(mockSolicitarAcesso).not.toHaveBeenCalled();
  });

  test('falha ao pedir acesso avisa e mantém o que foi digitado', async () => {
    mockSolicitarAcesso.mockRejectedValue(new Error('rede'));
    await preencherPedido();
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar pedido' }));
    expect(
      await screen.findByText(
        'Não foi possível enviar o pedido agora. Tente de novo mais tarde.',
      ),
    ).toBeTruthy();
    expect(screen.getByLabelText('Nome').props.value).toBe('Ana');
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
    expect(StyleSheet.flatten(input.props.style).backgroundColor).toBe(
      temaNeutro.cor.fundo,
    );
  });
});
