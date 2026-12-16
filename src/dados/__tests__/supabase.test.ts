import { Platform } from 'react-native';
import * as supabaseJs from '@supabase/supabase-js';
import { lerItem, gravarItem, removerItem } from '../armazenamento';
import {
  criarClienteSupabase,
  obterClienteSupabase,
  supabase,
} from '../supabase';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('@supabase/supabase-js', () => {
  const atual = jest.requireActual('@supabase/supabase-js');
  return {
    ...atual,
    createClient: jest.fn(atual.createClient),
  };
});

describe('supabase client', () => {
  const originalPlatformOS = Platform.OS;
  const originalEnvUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const originalEnvKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', {
      value: originalPlatformOS,
      configurable: true,
    });
    if (originalEnvUrl === undefined) {
      delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    } else {
      process.env.EXPO_PUBLIC_SUPABASE_URL = originalEnvUrl;
    }
    if (originalEnvKey === undefined) {
      delete process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    } else {
      process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = originalEnvKey;
    }
  });

  test('lança erro claro se URL ou publishable key estiverem vazias', () => {
    expect(() => criarClienteSupabase('', 'sb_publishable_x')).toThrow(
      /EXPO_PUBLIC_SUPABASE_URL/,
    );
    expect(() => criarClienteSupabase('   ', 'sb_publishable_x')).toThrow(
      /EXPO_PUBLIC_SUPABASE_URL/,
    );
    expect(() => criarClienteSupabase(undefined, 'sb_publishable_x')).toThrow(
      /EXPO_PUBLIC_SUPABASE_URL/,
    );

    expect(() => criarClienteSupabase('https://x.supabase.co', '')).toThrow(
      /EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY/,
    );
    expect(() => criarClienteSupabase('https://x.supabase.co', '   ')).toThrow(
      /EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY/,
    );
    expect(() =>
      criarClienteSupabase('https://x.supabase.co', undefined),
    ).toThrow(/EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY/);
  });

  test('cria cliente com storage multiplataforma e detectSessionInUrl desativado no nativo', () => {
    Object.defineProperty(Platform, 'OS', {
      value: 'ios',
      configurable: true,
    });

    const cliente = criarClienteSupabase(
      'https://x.supabase.co',
      'sb_publishable_x',
    );

    expect(cliente).toBeDefined();
    expect(supabaseJs.createClient).toHaveBeenCalledWith(
      'https://x.supabase.co',
      'sb_publishable_x',
      {
        auth: {
          storage: {
            getItem: lerItem,
            setItem: gravarItem,
            removeItem: removerItem,
          },
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
        },
      },
    );
  });

  test('ativa detectSessionInUrl na web', () => {
    Object.defineProperty(Platform, 'OS', {
      value: 'web',
      configurable: true,
    });

    criarClienteSupabase('https://x.supabase.co', 'sb_publishable_x');

    expect(supabaseJs.createClient).toHaveBeenCalledWith(
      'https://x.supabase.co',
      'sb_publishable_x',
      expect.objectContaining({
        auth: expect.objectContaining({
          detectSessionInUrl: true,
        }),
      }),
    );
  });

  test('singleton supabase lança erro explícito ao acessar sem variáveis definidas e reutiliza instância quando configuradas', () => {
    jest.isolateModules(() => {
      delete process.env.EXPO_PUBLIC_SUPABASE_URL;
      delete process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

      const modSemEnv = require('../supabase') as typeof import('../supabase');
      expect(() => modSemEnv.supabase.auth).toThrow(/EXPO_PUBLIC_SUPABASE_URL/);
    });

    jest.isolateModules(() => {
      process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://x.supabase.co';
      process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_x';

      const modComEnv = require('../supabase') as typeof import('../supabase');
      const primeira = modComEnv.obterClienteSupabase();
      const segunda = modComEnv.obterClienteSupabase();

      expect(primeira).toBe(segunda);
      expect(modComEnv.supabase.auth).toBe(primeira.auth);
    });

    expect(supabase).toBeDefined();
    expect(obterClienteSupabase).toBeDefined();
  });
});
