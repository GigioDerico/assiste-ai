import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ThemeProvider } from '../../src/temas/ThemeProvider';
import { temaNeutro } from '../../src/temas/neutro';
import * as responsivo from '../../src/temas/useResponsivo';
import { MENSAGEM_LINK_ENVIADO_NEUTRA, type ResultadoOtp } from '../../src/dominio/autenticacao';
import EntrarScreen from '../entrar';

const mockEnviarLinkAcesso = jest.fn<Promise<ResultadoOtp>, [string]>();

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('../../src/dados/sessao', () => ({
  useSession: () => ({
    sessao: null,
    carregando: false,
    sair: jest.fn(),
    enviarLinkAcesso: mockEnviarLinkAcesso,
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
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('renderiza logo, subtítulo, rótulo, campo de e-mail acessível, botão e rodapé fiéis ao protótipo', async () => {
    await renderizarEntrar();

    expect(
      screen.getByLabelText('Logo do Assiste Aí: três pessoas no sofá com pipoca e play'),
    ).toBeTruthy();
    expect(screen.getByText(/ASSISTE/)).toBeTruthy();
    expect(screen.getByText('AÍ')).toBeTruthy();
    expect(screen.getByText('Suas notas de filmes e séries, num lugar só.')).toBeTruthy();

    const rotulo = screen.getByText('Seu e-mail');
    expect(rotulo.props.nativeID).toBe('label-email');

    const input = screen.getByLabelText('Seu e-mail');
    expect(input.props.placeholder).toBe('voce@email.com');
    expect(input.props.keyboardType).toBe('email-address');
    expect(input.props.autoCapitalize).toBe('none');
    expect(input.props.autoComplete).toBe('email');

    const estiloInput = StyleSheet.flatten(input.props.style);
    expect(estiloInput.minHeight).toBeGreaterThanOrEqual(44);
    expect(estiloInput.backgroundColor).toBe(temaNeutro.cor.superficie);
    expect(estiloInput.color).toBe(temaNeutro.cor.texto);
    expect(estiloInput.borderRadius).toBe(temaNeutro.raio.pequeno);

    const botao = screen.getByRole('button', { name: 'Receber link de acesso' });
    expect(botao).toBeTruthy();
    expect(StyleSheet.flatten(botao.props.style).minHeight).toBeGreaterThanOrEqual(44);

    expect(
      screen.getByText('Mandamos um link para o seu e-mail. Não precisa de senha.'),
    ).toBeTruthy();
  });

  test('exibe erro inline para e-mail inválido ou vazio e não chama enviarLinkAcesso', async () => {
    await renderizarEntrar();

    const botao = screen.getByRole('button', { name: 'Receber link de acesso' });
    await fireEvent.press(botao);

    expect(screen.getByText('Digite um e-mail válido.')).toBeTruthy();
    expect(mockEnviarLinkAcesso).not.toHaveBeenCalled();

    const input = screen.getByLabelText('Seu e-mail');
    await fireEvent.changeText(input, 'email-invalido');
    expect(screen.queryByText('Digite um e-mail válido.')).toBeNull();

    await fireEvent.press(botao);
    expect(screen.getByText('Digite um e-mail válido.')).toBeTruthy();
    expect(mockEnviarLinkAcesso).not.toHaveBeenCalled();
  });

  test('normaliza e-mail com espaços e maiúsculas, mostra carregamento e exibe mensagem neutra (E2)', async () => {
    let resolverOtp!: (valor: ResultadoOtp) => void;
    mockEnviarLinkAcesso.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolverOtp = resolve;
        }),
    );

    await renderizarEntrar();

    const input = screen.getByLabelText('Seu e-mail');
    await fireEvent.changeText(input, '  Ana@Exemplo.com  ');

    const botao = screen.getByRole('button', { name: 'Receber link de acesso' });
    await fireEvent.press(botao);

    expect(mockEnviarLinkAcesso).toHaveBeenCalledTimes(1);
    expect(mockEnviarLinkAcesso).toHaveBeenCalledWith('ana@exemplo.com');

    const botaoCarregando = screen.getByRole('button', { name: 'Receber link de acesso' });
    expect(botaoCarregando.props.accessibilityState?.busy).toBe(true);
    expect(botaoCarregando.props.accessibilityState?.disabled).toBe(true);

    await fireEvent.press(botaoCarregando);
    expect(mockEnviarLinkAcesso).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolverOtp({
        ok: true,
        mensagem: MENSAGEM_LINK_ENVIADO_NEUTRA,
      });
    });

    await waitFor(() => {
      expect(screen.getByText(MENSAGEM_LINK_ENVIADO_NEUTRA)).toBeTruthy();
    });

    const botaoAposEnvio = screen.getByRole('button', { name: 'Receber link de acesso' });
    expect(botaoAposEnvio.props.accessibilityState?.busy).toBe(false);
    expect(botaoAposEnvio.props.accessibilityState?.disabled).toBe(false);
  });

  test('exibe mensagem de erro retornada por enviarLinkAcesso sem mascarar falhas reais', async () => {
    const mensagemErroConexao =
      'Não foi possível enviar o link agora. Verifique sua conexão e tente novamente.';
    mockEnviarLinkAcesso.mockResolvedValue({
      ok: false,
      mensagem: mensagemErroConexao,
    });

    await renderizarEntrar();

    const input = screen.getByLabelText('Seu e-mail');
    await fireEvent.changeText(input, 'ana@exemplo.com');
    await fireEvent(input, 'submitEditing');

    await waitFor(() => {
      expect(screen.getByText(mensagemErroConexao)).toBeTruthy();
    });
    expect(mockEnviarLinkAcesso).toHaveBeenCalledWith('ana@exemplo.com');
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
    expect(screen.getByText('Entrar')).toBeTruthy();
    expect(screen.getByText('Busca única')).toBeTruthy();
    expect(screen.getByText('Todas as notas')).toBeTruthy();
    expect(screen.getByText('Suas listas')).toBeTruthy();

    const input = screen.getByLabelText('Seu e-mail');
    expect(StyleSheet.flatten(input.props.style).backgroundColor).toBe(temaNeutro.cor.fundo);
  });
});
