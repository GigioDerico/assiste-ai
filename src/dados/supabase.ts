import { Platform } from 'react-native';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '../tipos/database';
import { gravarItem, lerItem, removerItem } from './armazenamento';

/**
 * Cria uma instância tipada do cliente Supabase com armazenamento de sessão
 * compatível com nativo (`AsyncStorage`) e web (`localStorage`).
 */
export function criarClienteSupabase(
  url: string | undefined,
  chavePublica: string | undefined,
): SupabaseClient<Database> {
  const urlNormalizada = url?.trim();
  if (!urlNormalizada) {
    throw new Error(
      'Variável de ambiente EXPO_PUBLIC_SUPABASE_URL não configurada.',
    );
  }

  const chaveNormalizada = chavePublica?.trim();
  if (!chaveNormalizada) {
    throw new Error(
      'Variável de ambiente EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY não configurada.',
    );
  }

  return createClient<Database>(urlNormalizada, chaveNormalizada, {
    auth: {
      storage: {
        getItem: lerItem,
        setItem: gravarItem,
        removeItem: removerItem,
      },
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: Platform.OS === 'web',
    },
  });
}

let clienteSingleton: SupabaseClient<Database> | null = null;

/**
 * Retorna a instância singleton do cliente Supabase, inicializando-a no
 * primeiro acesso com as variáveis públicas do Expo.
 */
export function obterClienteSupabase(): SupabaseClient<Database> {
  if (!clienteSingleton) {
    clienteSingleton = criarClienteSupabase(
      process.env.EXPO_PUBLIC_SUPABASE_URL,
      process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    );
  }
  return clienteSingleton;
}

/**
 * Cliente Supabase singleton compartilhado pela aplicação.
 * Delega para `obterClienteSupabase()` no primeiro acesso para falhar de forma
 * explícita se as variáveis públicas estiverem ausentes sem quebrar imports em testes.
 */
export const supabase: SupabaseClient<Database> = new Proxy(
  {} as SupabaseClient<Database>,
  {
    get(_alvo, propriedade) {
      const cliente = obterClienteSupabase();
      const valor = Reflect.get(cliente, propriedade, cliente);
      return typeof valor === 'function' ? valor.bind(cliente) : valor;
    },
  },
);
