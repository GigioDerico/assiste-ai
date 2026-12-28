import React from 'react';
import { AccessibilityInfo, AppState, Text } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { useAtualizarPerfil, usePerfil } from '../../dados/consultas/perfil';
import { useSession } from '../../dados/sessao';
import { duracaoMs, ETAPAS } from '../../dominio/roteiroDaApresentacao';
import { ThemeProvider } from '../../temas/ThemeProvider';
import { ApresentacaoDoApp } from '../ApresentacaoDoApp';
import { useApresentacao } from '../ParteDaApresentacao';

const mockNavigate = jest.fn();
let mockPathname = '/';

jest.mock('expo-router', () => ({
  useRouter: () => ({ navigate: mockNavigate }),
  usePathname: () => mockPathname,
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../../dados/sessao', () => ({ useSession: jest.fn() }));
jest.mock('../../dados/consultas/perfil', () => ({
  usePerfil: jest.fn(),
  useAtualizarPerfil: jest.fn(),
}));

const FIM = '2026-12-28T10:00:00Z';
const gravar = jest.fn();
let mudarEstadoDoApp: (estado: string) => void = () => undefined;

function comPerfil(extra: object = {}, userId = 'u1') {
  (useSession as jest.Mock).mockReturnValue({ sessao: { user: { id: userId } } });
  (usePerfil as jest.Mock).mockReturnValue({
    carregado: true,
    isError: false,
    onboardingFinishedAt: FIM,
    appTourSeenAt: null,
    ...extra,
  });
}

function BotaoRever() {
  const { rever, aberta } = useApresentacao();
  return <Text onPress={rever}>{aberta ? 'fundo: aberta' : 'fundo: fechada'}</Text>;
}

const arvore = () => (
  <ThemeProvider>
    <ApresentacaoDoApp>
      <BotaoRever />
    </ApresentacaoDoApp>
  </ThemeProvider>
);

const passar = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });
const tocar = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const mostra = (indice: number) => screen.queryByText(ETAPAS[indice].titulo) !== null;
const tempo = (indice: number) => duracaoMs(ETAPAS[indice].texto);

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  mockPathname = '/';
  gravar.mockResolvedValue(undefined);
  (useAtualizarPerfil as jest.Mock).mockReturnValue({ mutateAsync: gravar });
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_evento, ouvinte) => {
    mudarEstadoDoApp = ouvinte as (estado: string) => void;
    return { remove: jest.fn() };
  });
  comPerfil();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('quando abre', () => {
  test('sozinha, na primeira vez na Bilheteria', async () => {
    await render(arvore());
    expect(mostra(0)).toBe(true);
  });

  test.each([
    ['já foi vista', { appTourSeenAt: FIM }, '/'],
    ['os passos não terminaram', { onboardingFinishedAt: null }, '/'],
    ['o perfil está carregando', { carregado: false }, '/'],
    ['a leitura do perfil falhou', { isError: true }, '/'],
    ['a pessoa está em outro menu', {}, '/listas'],
  ])('não abre se %s', async (_nome, perfil, caminho) => {
    comPerfil(perfil);
    mockPathname = caminho;
    await render(arvore());
    expect(mostra(0)).toBe(false);
  });

  test('Rever abre de novo e não grava nada', async () => {
    comPerfil({ appTourSeenAt: FIM });
    await render(arvore());
    await fireEvent.press(screen.getByText('fundo: fechada'));
    expect(mostra(0)).toBe(true);
    await tocar('Pular');
    expect(mostra(0)).toBe(false);
    expect(gravar).not.toHaveBeenCalled();
  });
});

describe('como passa', () => {
  test('vai até o fim sozinha, troca de menu e só então grava', async () => {
    await render(arvore());
    for (let i = 0; i < ETAPAS.length - 1; i += 1) {
      expect(mostra(i)).toBe(true);
      expect(gravar).not.toHaveBeenCalled();
      await passar(tempo(i));
    }
    expect(mostra(ETAPAS.length - 1)).toBe(true);
    expect(mockNavigate.mock.calls.map(([rota]) => rota)).toEqual(
      expect.arrayContaining(['/em-cartaz', '/cineclube', '/listas', '/ajustes']),
    );
    expect(gravar).toHaveBeenCalledTimes(1);
    expect(gravar).toHaveBeenCalledWith({ appTourSeenAt: expect.any(String) });
  });

  test('o cartão final espera o toque e leva à Bilheteria', async () => {
    await render(arvore());
    for (let i = 0; i < ETAPAS.length - 1; i += 1) await tocar('Avançar');
    await passar(60_000);
    expect(mostra(ETAPAS.length - 1)).toBe(true);
    await tocar('Começar a usar');
    expect(mostra(ETAPAS.length - 1)).toBe(false);
    expect(mockNavigate).toHaveBeenLastCalledWith('/');
  });

  test('Pausar segura a parte e Continuar retoma do tempo que faltava', async () => {
    await render(arvore());
    await passar(tempo(0) - 1000);
    await tocar('Pausar');
    await passar(60_000);
    expect(mostra(0)).toBe(true);

    await tocar('Continuar');
    await passar(900);
    expect(mostra(0)).toBe(true);
    await passar(100);
    expect(mostra(1)).toBe(true);
  });

  test('em segundo plano para, e volta de onde parou', async () => {
    await render(arvore());
    await passar(tempo(0) - 1000);
    await act(async () => mudarEstadoDoApp('background'));
    await passar(60_000);
    expect(mostra(0)).toBe(true);
    await act(async () => mudarEstadoDoApp('active'));
    await passar(1000);
    expect(mostra(1)).toBe(true);
  });

  test('voltar do segundo plano não desfaz a pausa da pessoa', async () => {
    await render(arvore());
    await tocar('Pausar');
    await act(async () => mudarEstadoDoApp('background'));
    await act(async () => mudarEstadoDoApp('active'));
    await passar(60_000);
    expect(mostra(0)).toBe(true);
  });

  test('Avançar e Voltar trocam de parte, cada uma com o tempo inteiro', async () => {
    await render(arvore());
    await passar(5000);
    await tocar('Avançar');
    await tocar('Avançar');
    await tocar('Voltar');
    expect(mostra(1)).toBe(true);
    await passar(tempo(1) - 100);
    expect(mostra(1)).toBe(true);
    await passar(100);
    expect(mostra(2)).toBe(true);
  });

  test('Avançar com a apresentação pausada mantém a pausa', async () => {
    await render(arvore());
    await tocar('Pausar');
    await tocar('Avançar');
    await passar(60_000);
    expect(mostra(1)).toBe(true);
  });

  test('Pular fecha e grava', async () => {
    await render(arvore());
    await tocar('Avançar');
    await tocar('Pular');
    expect(mostra(1)).toBe(false);
    expect(gravar).toHaveBeenCalledWith({ appTourSeenAt: expect.any(String) });
  });

  test('se a gravação falhar, não reabre na mesma sessão', async () => {
    gravar.mockRejectedValue(new Error('rede'));
    const tela = await render(arvore());
    await tocar('Pular');
    await tela.rerender(arvore());
    expect(mostra(0)).toBe(false);
  });

  test('com leitor de tela no celular, espera o Avançar', async () => {
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(true);
    await render(arvore());
    await passar(60_000);
    expect(mostra(0)).toBe(true);
    await tocar('Avançar');
    expect(mostra(1)).toBe(true);
  });
});

test('outra conta no mesmo aparelho recebe a sua, do começo', async () => {
  const tela = await render(arvore());
  await tocar('Avançar');
  await tocar('Pular');

  comPerfil({}, 'u2');
  await tela.rerender(arvore());
  expect(mostra(0)).toBe(true);
});

test('sair da conta no meio fecha a apresentação', async () => {
  const tela = await render(arvore());
  (useSession as jest.Mock).mockReturnValue({ sessao: null });
  (usePerfil as jest.Mock).mockReturnValue({ carregado: false, isError: false });
  await tela.rerender(arvore());
  expect(mostra(0)).toBe(false);
});
