import {
  createClient,
  type SupabaseClient,
  type User,
} from 'npm:@supabase/supabase-js@2';
import { ErroFuncao } from './cors.ts';

function obterUrlSupabase(): string {
  return Deno.env.get('SUPABASE_URL')?.trim() ?? '';
}

function obterChaveAnon(): string {
  return (
    Deno.env.get('SUPABASE_ANON_KEY')?.trim() ||
    Deno.env.get('SUPABASE_PUBLISHABLE_KEY')?.trim() ||
    ''
  );
}

/**
 * Valida o cabeçalho `Authorization: Bearer <jwt>` via Supabase Auth e retorna o usuário autenticado.
 * Lança `ErroFuncao('unauthorized', 401)` se o token estiver ausente, malformado ou inválido.
 */
export async function exigirUsuario(req: Request): Promise<User> {
  const authHeader = req.headers.get('Authorization')?.trim() ?? '';
  if (!authHeader.startsWith('Bearer ') || authHeader.slice(7).trim().length === 0) {
    throw new ErroFuncao('unauthorized', 401);
  }

  const url = obterUrlSupabase();
  const anonKey = obterChaveAnon();
  if (!url || !anonKey) {
    throw new ErroFuncao('unauthorized', 401);
  }

  const client = createClient(url, anonKey, {
    global: {
      headers: {
        Authorization: authHeader,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { data, error } = await client.auth.getUser();
  if (error || !data?.user) {
    throw new ErroFuncao('unauthorized', 401);
  }

  return data.user;
}

/**
 * Cria um cliente Supabase administrativo usando `SUPABASE_SERVICE_ROLE_KEY`.
 */
export function criarClienteAdmin(): SupabaseClient {
  const url = obterUrlSupabase();
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim() ?? '';
  if (!url || !serviceRoleKey) {
    throw new ErroFuncao('server_misconfigured', 500);
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
