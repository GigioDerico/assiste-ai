import React from 'react';
import { Pressable, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';

/* eslint-disable import/no-duplicates -- importa de propósito as versões nativa e .web do mesmo módulo */
import {
  limparParametrosUrlLogin,
  obterUrlAtualCallback,
  obterUrlRetornoLogin,
} from '../urlRetorno';
import {
  limparParametrosUrlLogin as limparParametrosUrlLoginWeb,
  obterUrlAtualCallback as obterUrlAtualCallbackWeb,
  obterUrlRetornoLogin as obterUrlRetornoLoginWeb,
} from '../urlRetorno.web';

import { SessionProvider, useSession } from '../sessao';
import RootLayout from '../../../app/_layout';

const mockGetSession = jest.fn();
const mockOnAuthStateChange = jest.fn();
const mockExchangeCodeForSession = jest.fn();
const mockSetSession = jest.fn();
const mockSignInWithOtp = jest.fn();
const mockSignOut = jest.fn();
const mockUnsubscribe = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('../supabase', () => ({
  supabase: {
    auth: {
      getSession: (...args: unknown[]) => mockGetSession(...args),
      onAuthStateChange: (...args: unknown[]) => mockOnAuthStateChange(...args),
      exchangeCodeForSession: (...args: unknown[]) => mockExchangeCodeForSession(...args),
      setSession: (...args: unknown[]) => mockSetSession(...args),
      signInWithOtp: (...args: unknown[]) => mockSignInWithOtp(...args),
      signOut: (...args: unknown[]) => mockSignOut(...args),
    },
  },
}));

const mockReplace = jest.fn();
let mockSegments: string[] = [];

jest.mock('expo-router', () => {
  const ReactActual = require('react');
  const StackMock = ({ children }: { children?: React.ReactNode }) =>
    ReactActual.createElement('Stack', { testID: 'expo-stack' }, children);
  function TelaMock() {
    return null;
  }
  StackMock.Screen = TelaMock;
  return {
    Slot: () => ReactActual.createElement('Slot', { testID: 'expo-slot' }),
    Stack: StackMock,
    useRouter: () => ({ replace: mockReplace }),
    useSegments: () => mockSegments,
  };
});

jest.mock('expo-font', () => ({
  useFonts: () => [true, null],
}));

let mockPerfil: Record<string, unknown> = {};

jest.mock('../consultas/perfil', () => ({
  useSincronizarTemaPerfil: () => undefined,
  usePerfil: () => mockPerfil,
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('expo-linking', () => ({
  getInitialURL: jest.fn(),
  addEventListener: jest.fn(),
}));

const mockObterUrlRetornoLogin = jest.fn(() => 'assisteai://entrar');
const mockObterUrlAtualCallback = jest.fn<string | null, []>(() => null);
const mockLimparParametrosUrlLogin = jest.fn();

jest.mock('../urlRetorno', () => ({
  obterUrlRetornoLogin: () => mockObterUrlRetornoLogin(),
  obterUrlRetornoSenha: () => 'assisteai://senha?modo=nova',
  obterUrlAtualCallback: () => mockObterUrlAtualCallback(),
  limparParametrosUrlLogin: () => mockLimparParametrosUrlLogin(),
}));

function criarSessaoFake(email = 'ana@exemplo.com'): Session {
  return {
    access_token: 'token-acesso',
    refresh_token: 'token-refresh',
    expires_in: 3600,
    token_type: 'bearer',
    user: {
      id: 'user-1',
      email,
      app_metadata: {},
      user_metadata: {},
      aud: 'authenticated',
      created_at: '2026-01-01T00:00:00.000Z',
    },
  };
}

function ConsumidorSessao({
  emailParaEnviar = '  Ana@Exemplo.com ',
}: {
  emailParaEnviar?: string;
}) {
  const { sessao, carregando, sair, enviarLinkAcesso } = useSession();
  const [resultadoOtp, setResultadoOtp] = React.useState<string>('');

  return (
    <View>
      <Text testID="carregando">{String(carregando)}</Text>
      <Text testID="usuario-email">{sessao?.user?.email ?? 'sem-sessao'}</Text>
      <Text testID="resultado-otp">{resultadoOtp}</Text>
      <Pressable
        testID="btn-enviar"
        onPress={async () => {
          const res = await enviarLinkAcesso(emailParaEnviar);
          setResultadoOtp(`${res.ok}:${res.mensagem}`);
        }}
      >
        <Text>Enviar</Text>
      </Pressable>
      <Pressable testID="btn-sair" onPress={() => void sair()}>
        <Text>Sair</Text>
      </Pressable>
    </View>
  );
}

describe('urlRetorno (nativo e web)', () => {
  const originalWindow = globalThis.window;

  afterEach(() => {
    Object.defineProperty(globalThis, 'window', {
      value: originalWindow,
      configurable: true,
      writable: true,
    });
  });

  test('versão nativa retorna deep link assisteai://entrar, null no callback e no-op na limpeza', () => {
    const modNativo = jest.requireActual(
      '../urlRetorno',
    ) as typeof import('../urlRetorno');
    expect(modNativo.obterUrlRetornoLogin()).toBe('assisteai://entrar');
    expect(modNativo.obterUrlAtualCallback()).toBeNull();
    expect(() => modNativo.limparParametrosUrlLogin()).not.toThrow();
    expect(obterUrlRetornoLogin).toBeDefined();
    expect(obterUrlAtualCallback).toBeDefined();
    expect(limparParametrosUrlLogin).toBeDefined();
  });

  test('versão web usa window.location.origin + /entrar e limpa ?code=, ?error= e #access_token=', () => {
    const replaceState = jest.fn();
    Object.defineProperty(globalThis, 'window', {
      value: {
        location: {
          origin: 'https://assiste.ai',
          href: 'https://assiste.ai/entrar?code=abc123&error=access_denied&keep=1#access_token=tok&refresh_token=ref',
        },
        history: {
          replaceState,
        },
      },
      configurable: true,
      writable: true,
    });

    expect(obterUrlRetornoLoginWeb()).toBe('https://assiste.ai/entrar');
    expect(obterUrlAtualCallbackWeb()).toBe(
      'https://assiste.ai/entrar?code=abc123&error=access_denied&keep=1#access_token=tok&refresh_token=ref',
    );

    limparParametrosUrlLoginWeb();
    expect(replaceState).toHaveBeenCalledWith(null, '', '/entrar?keep=1');
  });

  test('versão web faz fallback seguro quando window não existe (SSR)', () => {
    Object.defineProperty(globalThis, 'window', {
      value: undefined,
      configurable: true,
      writable: true,
    });

    expect(obterUrlRetornoLoginWeb()).toBe('assisteai://entrar');
    expect(obterUrlAtualCallbackWeb()).toBeNull();
    expect(() => limparParametrosUrlLoginWeb()).not.toThrow();
  });
});

describe('SessionProvider e useSession', () => {
  let authChangeCallback: ((event: string, session: Session | null) => void) | null =
    null;
  let linkingListener: ((event: { url: string }) => void) | null = null;
  const mockRemoveLinking = jest.fn();

  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    authChangeCallback = null;
    linkingListener = null;
    mockSegments = [];

    mockObterUrlRetornoLogin.mockReturnValue('assisteai://entrar');
    mockObterUrlAtualCallback.mockReturnValue(null);

    mockGetSession.mockResolvedValue({ data: { session: null }, error: null });
    mockExchangeCodeForSession.mockResolvedValue({
      data: { session: null },
      error: null,
    });
    mockSetSession.mockResolvedValue({ data: { session: null }, error: null });
    mockSignInWithOtp.mockResolvedValue({ data: {}, error: null });
    mockSignOut.mockResolvedValue({ error: null });
    mockOnAuthStateChange.mockImplementation((cb) => {
      authChangeCallback = cb;
      return { data: { subscription: { unsubscribe: mockUnsubscribe } } };
    });

    (Linking.getInitialURL as jest.Mock).mockResolvedValue(null);
    (Linking.addEventListener as jest.Mock).mockImplementation((_evento, cb) => {
      linkingListener = cb;
      return { remove: mockRemoveLinking };
    });
  });

  test('lança erro claro ao chamar useSession fora do SessionProvider', async () => {
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(render(<ConsumidorSessao />)).rejects.toThrow(/SessionProvider/);
    consoleErrorSpy.mockRestore();
  });

  test('restaura sessão inicial via getSession e acompanha onAuthStateChange', async () => {
    const sessaoInicial = criarSessaoFake('inicial@exemplo.com');
    let resolverGetSession!: (valor: {
      data: { session: Session | null };
      error: null;
    }) => void;
    mockGetSession.mockReturnValue(
      new Promise((resolve) => {
        resolverGetSession = resolve;
      }),
    );

    const { unmount } = await render(
      <SessionProvider>
        <ConsumidorSessao />
      </SessionProvider>,
    );

    expect(screen.getByTestId('carregando').props.children).toBe('true');

    await act(async () => {
      resolverGetSession({ data: { session: sessaoInicial }, error: null });
    });

    await waitFor(() => {
      expect(screen.getByTestId('carregando').props.children).toBe('false');
      expect(screen.getByTestId('usuario-email').props.children).toBe(
        'inicial@exemplo.com',
      );
    });

    const novaSessao = criarSessaoFake('atualizada@exemplo.com');
    await act(async () => {
      authChangeCallback?.('SIGNED_IN', novaSessao);
    });

    expect(screen.getByTestId('usuario-email').props.children).toBe(
      'atualizada@exemplo.com',
    );

    await unmount();
    expect(mockUnsubscribe).toHaveBeenCalledTimes(1);
    expect(mockRemoveLinking).toHaveBeenCalledTimes(1);
  });

  test('processa callback web com ?code=, troca código por sessão e limpa a URL', async () => {
    const sessaoCallback = criarSessaoFake('callback@exemplo.com');
    mockObterUrlAtualCallback.mockReturnValue('https://assiste.ai/entrar?code=pkce-123');
    mockExchangeCodeForSession.mockResolvedValue({
      data: { session: sessaoCallback },
      error: null,
    });

    await render(
      <SessionProvider>
        <ConsumidorSessao />
      </SessionProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('carregando').props.children).toBe('false');
    });

    expect(mockExchangeCodeForSession).toHaveBeenCalledWith('pkce-123');
    expect(mockLimparParametrosUrlLogin).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('usuario-email').props.children).toBe(
      'callback@exemplo.com',
    );
  });

  test('processa callback web com #access_token= e #refresh_token=, define sessão e limpa a URL', async () => {
    const sessaoHash = criarSessaoFake('hash@exemplo.com');
    mockObterUrlAtualCallback.mockReturnValue(
      'https://assiste.ai/entrar#access_token=acc-1&refresh_token=ref-2&type=magiclink',
    );
    mockSetSession.mockResolvedValue({
      data: { session: sessaoHash },
      error: null,
    });

    await render(
      <SessionProvider>
        <ConsumidorSessao />
      </SessionProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('carregando').props.children).toBe('false');
    });

    expect(mockSetSession).toHaveBeenCalledWith({
      access_token: 'acc-1',
      refresh_token: 'ref-2',
    });
    expect(mockLimparParametrosUrlLogin).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('usuario-email').props.children).toBe('hash@exemplo.com');
  });

  test('processa deep link nativo via Linking.getInitialURL e Linking.addEventListener', async () => {
    const sessaoInicial = criarSessaoFake('deep@exemplo.com');
    (Linking.getInitialURL as jest.Mock).mockResolvedValue(
      'assisteai://entrar?code=nativo-1',
    );
    mockExchangeCodeForSession.mockResolvedValue({
      data: { session: sessaoInicial },
      error: null,
    });

    await render(
      <SessionProvider>
        <ConsumidorSessao />
      </SessionProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('carregando').props.children).toBe('false');
      expect(screen.getByTestId('usuario-email').props.children).toBe('deep@exemplo.com');
    });

    expect(mockExchangeCodeForSession).toHaveBeenCalledWith('nativo-1');
    expect(mockLimparParametrosUrlLogin).not.toHaveBeenCalled();

    const sessaoEvento = criarSessaoFake('evento@exemplo.com');
    mockSetSession.mockResolvedValue({
      data: { session: sessaoEvento },
      error: null,
    });

    await act(async () => {
      linkingListener?.({
        url: 'assisteai://entrar#access_token=acc-nativo&refresh_token=ref-nativo',
      });
    });

    await waitFor(() => {
      expect(screen.getByTestId('usuario-email').props.children).toBe(
        'evento@exemplo.com',
      );
    });
    expect(mockSetSession).toHaveBeenCalledWith({
      access_token: 'acc-nativo',
      refresh_token: 'ref-nativo',
    });
  });

  test('enviarLinkAcesso valida e-mail localmente sem chamar Supabase quando inválido', async () => {
    await render(
      <SessionProvider>
        <ConsumidorSessao emailParaEnviar="email-invalido" />
      </SessionProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('carregando').props.children).toBe('false');
    });

    await fireEvent.press(screen.getByTestId('btn-enviar'));

    await waitFor(() => {
      expect(screen.getByTestId('resultado-otp').props.children).toBe(
        'false:Digite um e-mail válido.',
      );
    });
    expect(mockSignInWithOtp).not.toHaveBeenCalled();
  });

  test('enviarLinkAcesso envia OTP com shouldCreateUser: false e retorna mensagem neutra mesmo se conta não existir', async () => {
    mockObterUrlRetornoLogin.mockReturnValue('https://assiste.ai/entrar');
    mockSignInWithOtp.mockResolvedValue({
      data: {},
      error: { code: 'signup_disabled', message: 'Signups not allowed for otp' },
    });

    await render(
      <SessionProvider>
        <ConsumidorSessao emailParaEnviar="  Ana@Exemplo.com  " />
      </SessionProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('carregando').props.children).toBe('false');
    });

    await fireEvent.press(screen.getByTestId('btn-enviar'));

    await waitFor(() => {
      expect(screen.getByTestId('resultado-otp').props.children).toBe(
        'true:Se este e-mail tiver acesso, você receberá o link de entrada em instantes.',
      );
    });

    expect(mockSignInWithOtp).toHaveBeenCalledWith({
      email: 'ana@exemplo.com',
      options: {
        shouldCreateUser: false,
        emailRedirectTo: 'https://assiste.ai/entrar',
      },
    });
  });

  test('sair chama supabase.auth.signOut e limpa a sessão', async () => {
    const sessao = criarSessaoFake('sair@exemplo.com');
    mockGetSession.mockResolvedValue({ data: { session: sessao }, error: null });

    await render(
      <SessionProvider>
        <ConsumidorSessao />
      </SessionProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('usuario-email').props.children).toBe('sair@exemplo.com');
    });

    await fireEvent.press(screen.getByTestId('btn-sair'));

    await waitFor(() => {
      expect(screen.getByTestId('usuario-email').props.children).toBe('sem-sessao');
    });
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });
});

describe('GuardaAutenticacao em app/_layout.tsx (E3)', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    mockSegments = [];
    mockPerfil = {};
    mockObterUrlAtualCallback.mockReturnValue(null);
    mockOnAuthStateChange.mockImplementation(() => ({
      data: { subscription: { unsubscribe: mockUnsubscribe } },
    }));
    (Linking.getInitialURL as jest.Mock).mockResolvedValue(null);
    (Linking.addEventListener as jest.Mock).mockImplementation(() => ({
      remove: jest.fn(),
    }));
  });

  // As regras todas estão em src/dominio/__tests__/estreia.test.ts.
  test.each([
    ['conta nova vai para /estreia', [], {}, '/estreia'],
    ['não sai da tela de criar senha', ['senha'], {}, null],
    [
      'conta antiga sem gêneros vai para /generos',
      [],
      { onboardingFinishedAt: '2026-12-28' },
      '/generos',
    ],
  ])('%s', async (_nome, segmentos, extra, destino) => {
    mockGetSession.mockResolvedValue({
      data: { session: criarSessaoFake('novo@exemplo.com') },
      error: null,
    });
    mockSegments = segmentos as string[];
    mockPerfil = {
      carregado: true,
      isError: false,
      onboardingFinishedAt: null,
      genresPromptedAt: null,
      ...extra,
    };

    await render(<RootLayout />);

    await waitFor(() => expect(mockGetSession).toHaveBeenCalled());
    await act(async () => undefined);
    if (destino) {
      expect(mockReplace).toHaveBeenCalledWith(destino);
    } else {
      expect(mockReplace).not.toHaveBeenCalled();
    }
  });

  test('não redireciona enquanto carregando === true e redireciona para /entrar após terminar sem sessão', async () => {
    let resolverGetSession!: (valor: {
      data: { session: Session | null };
      error: null;
    }) => void;
    mockGetSession.mockReturnValue(
      new Promise((resolve) => {
        resolverGetSession = resolve;
      }),
    );

    mockSegments = [];
    await render(<RootLayout />);

    expect(mockReplace).not.toHaveBeenCalled();

    await act(async () => {
      resolverGetSession({ data: { session: null }, error: null });
    });

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledTimes(1);
      expect(mockReplace).toHaveBeenCalledWith('/entrar');
    });
  });

  test('redireciona para / quando autenticado e na rota /entrar', async () => {
    const sessao = criarSessaoFake('autenticado@exemplo.com');
    mockGetSession.mockResolvedValue({ data: { session: sessao }, error: null });
    mockSegments = ['entrar'];

    await render(<RootLayout />);

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledTimes(1);
      expect(mockReplace).toHaveBeenCalledWith('/');
    });
  });

  test('não redireciona quando sem sessão e já está em /entrar, nem quando autenticado fora de /entrar', async () => {
    mockGetSession.mockResolvedValue({ data: { session: null }, error: null });
    mockSegments = ['entrar'];

    const { unmount } = await render(<RootLayout />);

    await waitFor(() => {
      expect(mockGetSession).toHaveBeenCalledTimes(1);
    });
    expect(mockReplace).not.toHaveBeenCalled();
    await unmount();

    mockReplace.mockClear();
    mockGetSession.mockResolvedValue({
      data: { session: criarSessaoFake('ok@exemplo.com') },
      error: null,
    });
    mockSegments = [];

    await render(<RootLayout />);

    await waitFor(() => {
      expect(mockGetSession).toHaveBeenCalledTimes(2);
    });
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
