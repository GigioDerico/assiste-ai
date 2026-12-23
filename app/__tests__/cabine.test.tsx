import React from 'react';
import * as Linking from 'expo-linking';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import {
  useCabineOverview,
  useCancelarConvite,
  useCriarConvite,
  useLimparCacheTraducoes,
  useMarcarWhatsApp,
  useMudarTipoUsuario,
  useReenviarConvite,
  useTirarAcessoUsuario,
} from '../../src/dados/consultas/cabine';
import { usePerfil } from '../../src/dados/consultas/perfil';
import {
  useAtualizarStatusReporte,
  useReportesBeta,
} from '../../src/dados/consultas/reportes';
import { ThemeProvider } from '../../src/temas/ThemeProvider';
import * as responsivo from '../../src/temas/useResponsivo';
import CabineScreen from '../cabine';

const mockBack = jest.fn();
const mockReplace = jest.fn();
const mockPush = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-router', () => ({
  useRouter: () => ({
    back: mockBack,
    replace: mockReplace,
    push: mockPush,
    canGoBack: () => true,
  }),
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
}));

jest.mock('../../src/dados/consultas/cabine', () => ({
  useCabineOverview: jest.fn(),
  useCriarConvite: jest.fn(),
  useReenviarConvite: jest.fn(),
  useCancelarConvite: jest.fn(),
  useMudarTipoUsuario: jest.fn(),
  useTirarAcessoUsuario: jest.fn(),
  useLimparCacheTraducoes: jest.fn(),
  useMarcarWhatsApp: jest.fn(),
}));

jest.mock('expo-linking', () => ({ openURL: jest.fn() }));

jest.mock('../../src/dados/consultas/reportes', () => ({
  useReportesBeta: jest.fn(),
  useAtualizarStatusReporte: jest.fn(),
}));

const mockUsePerfil = usePerfil as jest.MockedFunction<typeof usePerfil>;
const mockUseCabineOverview = useCabineOverview as jest.MockedFunction<
  typeof useCabineOverview
>;
const mockUseCriarConvite = useCriarConvite as jest.MockedFunction<
  typeof useCriarConvite
>;
const mockUseReenviarConvite = useReenviarConvite as jest.MockedFunction<
  typeof useReenviarConvite
>;
const mockUseCancelarConvite = useCancelarConvite as jest.MockedFunction<
  typeof useCancelarConvite
>;
const mockUseMudarTipoUsuario = useMudarTipoUsuario as jest.MockedFunction<
  typeof useMudarTipoUsuario
>;
const mockUseTirarAcessoUsuario = useTirarAcessoUsuario as jest.MockedFunction<
  typeof useTirarAcessoUsuario
>;
const mockUseLimparCacheTraducoes = useLimparCacheTraducoes as jest.MockedFunction<
  typeof useLimparCacheTraducoes
>;

describe('Cabine de Projeção (app/cabine.tsx)', () => {
  let mockCriar: jest.Mock;
  let mockLimpar: jest.Mock;
  let mockMarcar: jest.Mock;

  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    jest.spyOn(responsivo, 'useResponsivo').mockReturnValue({
      largura: 1280,
      altura: 800,
      ehDesktop: true,
      ehTelaLarga: true,
    });

    mockCriar = jest.fn().mockResolvedValue({
      id: 'inv-2',
      email: 'carlos@email.com',
      name: 'Carlos',
      role: 'director',
      note: null,
      token: 'tok-2',
      expiresAt: '2026-12-24T00:00:00Z',
      createdAt: '2026-12-17T00:00:00Z',
      inviteUrl: 'https://assisteai.app/senha?convite=tok-2',
      emailSent: false,
    });
    mockLimpar = jest.fn().mockResolvedValue({ ok: true });
    mockMarcar = jest.fn().mockResolvedValue({ ok: true });
    (useMarcarWhatsApp as jest.Mock).mockReturnValue({ mutateAsync: mockMarcar });
    (Linking.openURL as jest.Mock).mockResolvedValue(true);

    (useReportesBeta as jest.Mock).mockReturnValue({
      data: [
        {
          id: 12,
          userId: 'u2',
          screen: 'Bilheteria',
          description: 'A busca travou ao filtrar por gênero.',
          errorCode: null,
          screenshotPath: null,
          deviceInfo: { tema: 'neutro' },
          status: 'novo',
          createdAt: '2026-12-17T10:00:00.000Z',
          resolvedAt: null,
        },
      ],
      isLoading: false,
    });
    (useAtualizarStatusReporte as jest.Mock).mockReturnValue({
      mutateAsync: jest.fn().mockResolvedValue(undefined),
      isPending: false,
    });

    mockUsePerfil.mockReturnValue({
      theme: 'neutro',
      showTranslate: true,
      displayName: 'Giorgio',
      avatarUrl: null,
      role: 'director',
      ehDiretor: true,
      nomeExibicao: 'Giorgio',
      inicial: 'G',
      email: 'giorgio@email.com',
      carregado: true,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });

    mockUseCabineOverview.mockReturnValue({
      data: {
        metricas: {
          pessoas: 2,
          convitesPendentes: 1,
          titulosComNota: 12,
          notasDadas: 20,
          comentarios: 5,
          itensListas: 8,
          traducoesEmCache: 14,
        },
        pessoas: [
          {
            id: 'u-1',
            email: 'giorgio@email.com',
            displayName: 'Giorgio',
            avatarUrl: null,
            role: 'director',
            createdAt: '2026-12-16T00:00:00Z',
            isSelf: true,
          },
          {
            id: 'u-2',
            email: 'ana@email.com',
            displayName: 'Ana',
            avatarUrl: null,
            role: 'critic',
            createdAt: '2026-12-16T00:00:00Z',
            isSelf: false,
          },
        ],
        convites: [
          {
            id: 'inv-1',
            email: 'beto@email.com',
            name: 'Beto',
            role: 'critic',
            note: null,
            token: 'tok-1',
            expiresAt: '2026-12-24T00:00:00Z',
            createdAt: '2026-12-16T00:00:00Z',
          },
        ],
      },
      isLoading: false,
    } as unknown as ReturnType<typeof useCabineOverview>);

    mockUseCriarConvite.mockReturnValue({
      mutateAsync: mockCriar,
      isPending: false,
    } as unknown as ReturnType<typeof useCriarConvite>);
    mockUseReenviarConvite.mockReturnValue({
      mutateAsync: jest.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof useReenviarConvite>);
    mockUseCancelarConvite.mockReturnValue({
      mutateAsync: jest.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof useCancelarConvite>);
    mockUseMudarTipoUsuario.mockReturnValue({
      mutateAsync: jest.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof useMudarTipoUsuario>);
    mockUseTirarAcessoUsuario.mockReturnValue({
      mutateAsync: jest.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof useTirarAcessoUsuario>);
    mockUseLimparCacheTraducoes.mockReturnValue({
      mutateAsync: mockLimpar,
      isPending: false,
    } as unknown as ReturnType<typeof useLimparCacheTraducoes>);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('bloqueia acesso quando usuário é Crítico', async () => {
    mockUsePerfil.mockReturnValue({
      theme: 'neutro',
      showTranslate: true,
      displayName: 'Ana',
      avatarUrl: null,
      role: 'critic',
      ehDiretor: false,
      nomeExibicao: 'Ana',
      inicial: 'A',
      email: 'ana@email.com',
      carregado: true,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });

    await render(
      <ThemeProvider>
        <CabineScreen />
      </ThemeProvider>,
    );

    expect(screen.getByText('Área restrita ao Diretor')).toBeTruthy();
  });

  test('exibe selo Diretor, métricas reais, convite com frase de senha pelo link e limpa cache', async () => {
    await render(
      <ThemeProvider>
        <CabineScreen />
      </ThemeProvider>,
    );

    expect(screen.getByText('Cabine de Projeção')).toBeTruthy();
    expect(screen.getByTestId('selo-diretor')).toBeTruthy();
    expect(screen.getByText('Giorgio')).toBeTruthy();
    expect(screen.getByText('Ana')).toBeTruthy();
    expect(screen.getByText('APIs este mês')).toBeTruthy();
    expect(screen.getByText('TMDB')).toBeTruthy();
    expect(screen.getByText('OMDb')).toBeTruthy();
    expect(screen.getByText('OpenRouter')).toBeTruthy();

    expect(screen.getByText('Reportes do beta')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Novo (1)' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Resolvido (0)' })).toBeTruthy();
    expect(screen.getByText('#12 · Bilheteria')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Resolvido (0)' }));
    expect(screen.getByText('Nenhum reporte por aqui.')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Limpar cache' }));
    await waitFor(() => {
      expect(mockLimpar).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByText('Cache limpo')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: '+ Convidar pessoa' }));
    expect(
      screen.getByText(
        'A pessoa recebe o e-mail de convite e cria a senha dela pelo link.',
      ),
    ).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('E-mail'), 'carlos@email.com');
    await fireEvent.press(screen.getByRole('button', { name: 'Diretor' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar convite' }));

    await waitFor(() => {
      expect(mockCriar).toHaveBeenCalledWith({
        email: 'carlos@email.com',
        name: undefined,
        role: 'director',
        note: undefined,
      });
    });
    expect(screen.getByText('Convite criado')).toBeTruthy();
    expect(
      screen.getByText(
        'Convite criado para carlos@email.com. O e-mail não saiu: envie o link pelo WhatsApp.',
      ),
    ).toBeTruthy();
  });

  const BOTAO = 'Enviar pelo WhatsApp';

  function comConvite(extra: Record<string, unknown> = {}) {
    const overview = mockUseCabineOverview(true);
    mockUseCabineOverview.mockReturnValue({
      data: {
        ...overview.data,
        convites: [
          {
            id: 'inv-1',
            email: 'beto@email.com',
            name: 'Beto',
            role: 'critic',
            note: null,
            token: 'tok-1',
            phone: '5511999998888',
            inviteUrl: 'https://assisteai.app/senha?convite=tok-1',
            expiresAt: '2999-01-01T12:00:00Z',
            createdAt: '2026-12-16T00:00:00Z',
            ...extra,
          },
        ],
      },
      isLoading: false,
    } as unknown as ReturnType<typeof useCabineOverview>);
  }

  async function abrirTela() {
    await render(
      <ThemeProvider>
        <CabineScreen />
      </ThemeProvider>,
    );
  }

  const urlAberta = () => (Linking.openURL as jest.Mock).mock.calls[0][0] as string;

  test('convite pendente abre a conversa e marca o envio', async () => {
    comConvite();
    await abrirTela();
    await fireEvent.press(screen.getByRole('button', { name: BOTAO }));

    expect(urlAberta().startsWith('https://wa.me/5511999998888?text=')).toBe(true);
    expect(decodeURIComponent(urlAberta())).toContain('Oi, Beto!');
    expect(mockMarcar).toHaveBeenCalledWith('inv-1');
  });

  test('sem número e sem nome: escolhe o contato e usa o começo do e-mail', async () => {
    comConvite({ phone: null, name: null });
    await abrirTela();
    await fireEvent.press(screen.getByRole('button', { name: BOTAO }));

    expect(urlAberta().startsWith('https://wa.me/?text=')).toBe(true);
    expect(decodeURIComponent(urlAberta())).toContain('Oi, beto!');
  });

  test('no celular o convite pendente também tem o botão', async () => {
    jest.spyOn(responsivo, 'useResponsivo').mockReturnValue({
      largura: 390,
      altura: 800,
      ehDesktop: false,
      ehTelaLarga: false,
    });
    comConvite();
    await abrirTela();

    expect(screen.getByRole('button', { name: BOTAO })).toBeTruthy();
  });

  test('convite vencido não tem o botão', async () => {
    comConvite({ expiresAt: '2000-01-01T00:00:00Z' });
    await abrirTela();

    expect(screen.queryByRole('button', { name: BOTAO })).toBeNull();
  });

  test('convite que venceu com a tela aberta não abre o WhatsApp', async () => {
    comConvite({ expiresAt: '2999-01-01T12:00:00Z' });
    await abrirTela();
    jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2999-01-02T00:00:00Z'));
    await fireEvent.press(screen.getByRole('button', { name: BOTAO }));

    expect(Linking.openURL).not.toHaveBeenCalled();
    expect(screen.getByText('Este convite venceu. Crie um novo convite.')).toBeTruthy();
  });

  test('sem link do servidor não há botão', async () => {
    comConvite({ inviteUrl: undefined });
    await abrirTela();

    expect(screen.queryByRole('button', { name: BOTAO })).toBeNull();
  });

  test('cria o convite com o número normalizado', async () => {
    await abrirTela();
    await fireEvent.press(screen.getByRole('button', { name: '+ Convidar pessoa' }));
    await fireEvent.changeText(screen.getByLabelText('E-mail'), 'carlos@email.com');
    await fireEvent.changeText(screen.getByLabelText('WhatsApp'), '(11) 99999-8888');
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar convite' }));

    await waitFor(() => {
      expect(mockCriar).toHaveBeenCalledWith(
        expect.objectContaining({ phone: '5511999998888' }),
      );
    });
  });

  test('número inválido mostra erro e não cria o convite', async () => {
    await abrirTela();
    await fireEvent.press(screen.getByRole('button', { name: '+ Convidar pessoa' }));
    await fireEvent.changeText(screen.getByLabelText('E-mail'), 'carlos@email.com');
    await fireEvent.changeText(screen.getByLabelText('WhatsApp'), '123');
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar convite' }));

    expect(screen.getByText('Digite um número de WhatsApp com DDD.')).toBeTruthy();
    expect(mockCriar).not.toHaveBeenCalled();
  });

  test('um Crítico não vê o botão do WhatsApp', async () => {
    comConvite();
    mockUsePerfil.mockReturnValue({
      ...mockUsePerfil(),
      role: 'critic',
      ehDiretor: false,
    });
    await abrirTela();

    expect(screen.queryByRole('button', { name: BOTAO })).toBeNull();
    expect(screen.queryByLabelText('WhatsApp')).toBeNull();
  });
});
