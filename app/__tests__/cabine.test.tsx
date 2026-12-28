import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import {
  useCabineOverview,
  useCancelarConvite,
  useCriarConvite,
  useDispensarPedido,
  useLimparCacheTraducoes,
  useMarcarWhatsApp,
  useMudarTipoUsuario,
  useReenviarConvite,
  useTirarAcessoUsuario,
} from '../../src/dados/consultas/cabine';
import { prepararLink } from '../../src/dados/abrirLink';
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

jest.mock('../../src/componentes/CabineGrupos', () => ({
  CabineGrupos: () => null,
}));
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
  useDispensarPedido: jest.fn(),
}));

jest.mock('../../src/dados/abrirLink', () => ({ prepararLink: jest.fn() }));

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
  let mockAbrir: jest.Mock;
  let mockCancelarLink: jest.Mock;
  let mockDispensar: jest.Mock;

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
      phone: '5511999998888',
      expiresAt: '2026-12-24T00:00:00Z',
      createdAt: '2026-12-17T00:00:00Z',
      inviteUrl: 'https://assisteai.app/senha?convite=tok-2',
      emailSent: false,
    });
    mockLimpar = jest.fn().mockResolvedValue({ ok: true });
    mockMarcar = jest.fn().mockResolvedValue({ ok: true });
    (useMarcarWhatsApp as jest.Mock).mockReturnValue({ mutateAsync: mockMarcar });
    mockDispensar = jest.fn().mockResolvedValue({ ok: true });
    (useDispensarPedido as jest.Mock).mockReturnValue({ mutateAsync: mockDispensar });
    mockAbrir = jest.fn().mockResolvedValue(true);
    mockCancelarLink = jest.fn();
    (prepararLink as jest.Mock).mockReturnValue({
      abrir: mockAbrir,
      cancelar: mockCancelarLink,
    });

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
      showWatching: true,
      displayName: 'Giorgio',
      avatarUrl: null,
      role: 'director',
      ehDiretor: true,
      nomeExibicao: 'Giorgio',
      inicial: 'G',
      email: 'giorgio@email.com',
      favoriteGenres: [],
      genresPromptedAt: null,
      onboardingFinishedAt: null,
      appTourSeenAt: null,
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
      showWatching: true,
      displayName: 'Ana',
      avatarUrl: null,
      role: 'critic',
      ehDiretor: false,
      nomeExibicao: 'Ana',
      inicial: 'A',
      email: 'ana@email.com',
      favoriteGenres: [],
      genresPromptedAt: null,
      onboardingFinishedAt: null,
      appTourSeenAt: null,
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
        channel: 'email',
      });
    });
    expect(screen.getByText('Convite criado')).toBeTruthy();
    expect(
      screen.getByText(
        'Convite criado para carlos@email.com. O e-mail não saiu: copie o link abaixo e envie para a pessoa.',
      ),
    ).toBeTruthy();
  });

  async function preencher(telefone?: string) {
    await render(
      <ThemeProvider>
        <CabineScreen />
      </ThemeProvider>,
    );
    await fireEvent.press(screen.getByRole('button', { name: '+ Convidar pessoa' }));
    await fireEvent.changeText(screen.getByLabelText('E-mail'), 'carlos@email.com');
    if (telefone !== undefined) {
      await fireEvent.press(screen.getByRole('button', { name: 'Enviar por WhatsApp' }));
      await fireEvent.changeText(screen.getByLabelText('WhatsApp'), telefone);
    }
  }

  const enviar = () =>
    fireEvent.press(screen.getByRole('button', { name: 'Enviar convite' }));

  test('a lista de convites não tem botão de WhatsApp', async () => {
    await render(
      <ThemeProvider>
        <CabineScreen />
      </ThemeProvider>,
    );

    expect(screen.queryByText(/pelo WhatsApp/)).toBeNull();
  });

  test('por e-mail não pede telefone nem abre o WhatsApp', async () => {
    await preencher();
    expect(screen.queryByLabelText('WhatsApp')).toBeNull();
    await enviar();

    await waitFor(() => {
      expect(mockCriar).toHaveBeenCalledWith(
        expect.objectContaining({ channel: 'email', phone: undefined }),
      );
    });
    expect(prepararLink).not.toHaveBeenCalled();
  });

  test('por WhatsApp cria o convite, abre a conversa e marca o envio', async () => {
    await preencher('(11) 99999-8888');
    await enviar();

    await waitFor(() => expect(mockMarcar).toHaveBeenCalledWith('inv-2'));
    expect(mockCriar).toHaveBeenCalledWith(
      expect.objectContaining({ channel: 'whatsapp', phone: '5511999998888' }),
    );
    const url = mockAbrir.mock.calls[0][0] as string;
    expect(url.startsWith('https://wa.me/5511999998888?text=')).toBe(true);
    expect(decodeURIComponent(url)).toContain('Oi, Carlos!');
    expect(screen.queryByRole('button', { name: 'Abrir WhatsApp' })).toBeNull();
  });

  test.each(['', '123'])('por WhatsApp o número "%s" não serve', async (numero) => {
    await preencher(numero);
    await enviar();

    expect(screen.getByText('Digite um número de WhatsApp com DDD.')).toBeTruthy();
    expect(mockCriar).not.toHaveBeenCalled();
    expect(prepararLink).not.toHaveBeenCalled();
  });

  test('se o navegador bloquear a janela, oferece abrir o WhatsApp', async () => {
    mockAbrir.mockResolvedValueOnce(false);
    await preencher('(11) 99999-8888');
    await enviar();

    const botao = await screen.findByRole('button', { name: 'Abrir WhatsApp' });
    expect(mockMarcar).not.toHaveBeenCalled();
    await fireEvent.press(botao);
    await waitFor(() => expect(mockMarcar).toHaveBeenCalledWith('inv-2'));
  });

  test('falha ao criar fecha a janela que ia receber o WhatsApp', async () => {
    mockCriar.mockRejectedValueOnce(new Error('falhou'));
    await preencher('(11) 99999-8888');
    await enviar();

    await waitFor(() => expect(mockCancelarLink).toHaveBeenCalled());
    expect(mockAbrir).not.toHaveBeenCalled();
  });

  test('no celular, abrir o convite permite cancelar o envio', async () => {
    jest.spyOn(responsivo, 'useResponsivo').mockReturnValue({
      largura: 390,
      altura: 800,
      ehDesktop: false,
      ehTelaLarga: false,
    });
    const mockCancelar = jest.fn().mockResolvedValue({ ok: true });
    mockUseCancelarConvite.mockReturnValue({
      mutateAsync: mockCancelar,
      isPending: false,
    } as unknown as ReturnType<typeof useCancelarConvite>);
    await render(
      <ThemeProvider>
        <CabineScreen />
      </ThemeProvider>,
    );

    expect(screen.queryByRole('button', { name: 'Cancelar envio' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir convite de Beto' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar envio' }));

    await waitFor(() => expect(screen.getByText('Convite cancelado.')).toBeTruthy());
    expect(mockCancelar).toHaveBeenCalledWith('inv-1');
  });

  function comPedido() {
    const atual = mockUseCabineOverview(true);
    mockUseCabineOverview.mockReturnValue({
      ...atual,
      data: {
        ...atual.data,
        pedidos: [
          {
            id: 'ped-1',
            email: 'bia@email.com',
            name: 'Bia',
            phone: '5511988887777',
            note: 'Sou amiga do Pedro',
            createdAt: '2026-12-20T10:00:00Z',
          },
        ],
      },
    } as ReturnType<typeof useCabineOverview>);
  }

  test('lista os pedidos de acesso com o total', async () => {
    comPedido();
    await render(
      <ThemeProvider>
        <CabineScreen />
      </ThemeProvider>,
    );
    expect(screen.getByText('Pedidos de acesso (1)')).toBeTruthy();
    expect(screen.getByText('Bia')).toBeTruthy();
    expect(screen.getByText('“Sou amiga do Pedro”')).toBeTruthy();
  });

  test('sem pedidos mostra a lista vazia', async () => {
    await render(
      <ThemeProvider>
        <CabineScreen />
      </ThemeProvider>,
    );
    expect(screen.getByText('Nenhum pedido no momento.')).toBeTruthy();
  });

  test('enviar convite de um pedido abre o formulário preenchido', async () => {
    comPedido();
    await render(
      <ThemeProvider>
        <CabineScreen />
      </ThemeProvider>,
    );
    await fireEvent.press(
      screen.getByRole('button', { name: 'Enviar convite para Bia' }),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar convite' }));
    await waitFor(() =>
      expect(mockCriar).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'bia@email.com', name: 'Bia', role: 'critic' }),
      ),
    );
  });

  test('dispensar apaga o pedido', async () => {
    comPedido();
    await render(
      <ThemeProvider>
        <CabineScreen />
      </ThemeProvider>,
    );
    await fireEvent.press(
      screen.getByRole('button', { name: 'Dispensar pedido de Bia' }),
    );
    await waitFor(() => expect(mockDispensar).toHaveBeenCalledWith('ped-1'));
  });
});
