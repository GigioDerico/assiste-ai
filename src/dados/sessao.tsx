import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as Linking from 'expo-linking';
import type { Session } from '@supabase/supabase-js';

import {
  interpretarResultadoOtp,
  normalizarEmail,
  validarEmail,
  type ResultadoOtp,
} from '../dominio/autenticacao';
import { supabase } from './supabase';
import {
  limparParametrosUrlLogin,
  obterUrlAtualCallback,
  obterUrlRetornoLogin,
  obterUrlRetornoSenha,
} from './urlRetorno';

const MENSAGEM_EMAIL_INVALIDO = 'Digite um e-mail válido.';

/** Estado e ações expostos pelo contexto de sessão autenticada. */
export interface ContextoSessao {
  sessao: Session | null;
  carregando: boolean;
  sair: () => Promise<void>;
  enviarLinkAcesso: (email: string) => Promise<ResultadoOtp>;
  entrarComSenha: (email: string, senha: string) => Promise<ResultadoOtp>;
  enviarLinkNovaSenha: (email: string) => Promise<ResultadoOtp>;
  atualizarSenha: (novaSenha: string) => Promise<ResultadoOtp>;
}

interface ParametrosCallback {
  code: string | null;
  accessToken: string | null;
  refreshToken: string | null;
  temErro: boolean;
}

const SessaoContexto = createContext<ContextoSessao | null>(null);

function extrairParametrosCallback(url: string): ParametrosCallback {
  const indiceHash = url.indexOf('#');
  const parteAntesHash = indiceHash >= 0 ? url.slice(0, indiceHash) : url;
  const parteHash = indiceHash >= 0 ? url.slice(indiceHash + 1) : '';
  const indiceQuery = parteAntesHash.indexOf('?');
  const parteQuery = indiceQuery >= 0 ? parteAntesHash.slice(indiceQuery + 1) : '';

  const queryParams = new URLSearchParams(parteQuery);
  const hashParams = new URLSearchParams(parteHash);

  return {
    code: queryParams.get('code'),
    accessToken: hashParams.get('access_token') ?? queryParams.get('access_token'),
    refreshToken: hashParams.get('refresh_token') ?? queryParams.get('refresh_token'),
    temErro: Boolean(queryParams.get('error') || hashParams.get('error')),
  };
}

/** Provedor que restaura a sessão Supabase e processa callbacks de magic link na web e no nativo. */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [sessao, setSessao] = useState<Session | null>(null);
  const [carregando, setCarregando] = useState<boolean>(true);
  const bootConcluidoRef = useRef(false);

  const processarUrlCallback = useCallback(
    async (url: string, limparWeb: boolean, estaCancelado: () => boolean) => {
      const { code, accessToken, refreshToken, temErro } = extrairParametrosCallback(url);

      if (code) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error && data?.session && !estaCancelado()) {
          setSessao(data.session);
        }
        if (limparWeb) {
          limparParametrosUrlLogin();
        }
        return;
      }

      if (accessToken && refreshToken) {
        const { data, error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (!error && data?.session && !estaCancelado()) {
          setSessao(data.session);
        }
        if (limparWeb) {
          limparParametrosUrlLogin();
        }
        return;
      }

      if (temErro && limparWeb) {
        limparParametrosUrlLogin();
      }
    },
    [],
  );

  useEffect(() => {
    let cancelado = false;
    bootConcluidoRef.current = false;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_evento, novaSessao) => {
      if (cancelado) {
        return;
      }
      // Durante o boot, aguardar a resolução dos callbacks antes de aceitar sessão nula.
      if (!bootConcluidoRef.current && novaSessao === null) {
        return;
      }
      setSessao(novaSessao);
    });

    const assinaturaLink = Linking.addEventListener('url', ({ url }) => {
      if (!cancelado && url) {
        void processarUrlCallback(url, false, () => cancelado);
      }
    });

    async function inicializarSessao() {
      try {
        const { data } = await supabase.auth.getSession();
        if (!cancelado && data?.session) {
          setSessao(data.session);
        }

        const urlWeb = obterUrlAtualCallback();
        if (urlWeb) {
          await processarUrlCallback(urlWeb, true, () => cancelado);
        }

        const urlInicial = await Linking.getInitialURL();
        if (urlInicial) {
          await processarUrlCallback(urlInicial, false, () => cancelado);
        }
      } finally {
        bootConcluidoRef.current = true;
        if (!cancelado) {
          setCarregando(false);
        }
      }
    }

    void inicializarSessao();

    return () => {
      cancelado = true;
      subscription.unsubscribe();
      assinaturaLink.remove();
    };
  }, [processarUrlCallback]);

  const sair = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (!error) {
      setSessao(null);
    }
  }, []);

  const enviarLinkAcesso = useCallback(async (email: string): Promise<ResultadoOtp> => {
    const emailNormalizado = normalizarEmail(email);
    if (!validarEmail(emailNormalizado)) {
      return { ok: false, mensagem: MENSAGEM_EMAIL_INVALIDO };
    }

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: emailNormalizado,
        options: {
          shouldCreateUser: false,
          emailRedirectTo: obterUrlRetornoLogin(),
        },
      });
      return interpretarResultadoOtp(error);
    } catch {
      return interpretarResultadoOtp({ message: 'network error' });
    }
  }, []);

  const entrarComSenha = useCallback(
    async (email: string, senha: string): Promise<ResultadoOtp> => {
      const emailNormalizado = normalizarEmail(email);
      if (!validarEmail(emailNormalizado)) {
        return { ok: false, mensagem: MENSAGEM_EMAIL_INVALIDO };
      }
      if (!senha) {
        return { ok: false, mensagem: 'Digite sua senha.' };
      }

      try {
        const { error } = await supabase.auth.signInWithPassword({
          email: emailNormalizado,
          password: senha,
        });
        if (!error) {
          return { ok: true, mensagem: '' };
        }
        return {
          ok: false,
          mensagem: 'E-mail ou senha incorretos.',
        };
      } catch {
        return {
          ok: false,
          mensagem: 'Não foi possível entrar agora. Verifique sua conexão.',
        };
      }
    },
    [],
  );

  const enviarLinkNovaSenha = useCallback(
    async (email: string): Promise<ResultadoOtp> => {
      const emailNormalizado = normalizarEmail(email);
      if (!validarEmail(emailNormalizado)) {
        return { ok: false, mensagem: MENSAGEM_EMAIL_INVALIDO };
      }

      try {
        const { error } = await supabase.auth.resetPasswordForEmail(emailNormalizado, {
          redirectTo: obterUrlRetornoSenha(),
        });
        if (!error) {
          return {
            ok: true,
            mensagem:
              'Link enviado. Abra seu e-mail e clique no link para criar a senha nova. Ele vale por 1 hora.',
          };
        }
        return interpretarResultadoOtp(error);
      } catch {
        return interpretarResultadoOtp({ message: 'network error' });
      }
    },
    [],
  );

  const atualizarSenha = useCallback(async (novaSenha: string): Promise<ResultadoOtp> => {
    if (novaSenha.length < 8) {
      return { ok: false, mensagem: 'Use pelo menos 8 caracteres na senha.' };
    }

    try {
      const { error } = await supabase.auth.updateUser({ password: novaSenha });
      if (!error) {
        return { ok: true, mensagem: 'Senha salva.' };
      }
      return {
        ok: false,
        mensagem: 'Não foi possível salvar a nova senha. Peça outro link se este venceu.',
      };
    } catch {
      return {
        ok: false,
        mensagem: 'Não foi possível salvar a nova senha agora.',
      };
    }
  }, []);

  const valor = useMemo<ContextoSessao>(
    () => ({
      sessao,
      carregando,
      sair,
      enviarLinkAcesso,
      entrarComSenha,
      enviarLinkNovaSenha,
      atualizarSenha,
    }),
    [
      sessao,
      carregando,
      sair,
      enviarLinkAcesso,
      entrarComSenha,
      enviarLinkNovaSenha,
      atualizarSenha,
    ],
  );

  return <SessaoContexto.Provider value={valor}>{children}</SessaoContexto.Provider>;
}

/** Hook opcional que retorna `null` quando utilizado fora de `SessionProvider`. */
export function useSessionOpcional(): ContextoSessao | null {
  return useContext(SessaoContexto);
}

/** Hook para ler a sessão atual, enviar magic link e encerrar a sessão. */
export function useSession(): ContextoSessao {
  const contexto = useContext(SessaoContexto);
  if (!contexto) {
    throw new Error('useSession deve ser utilizado dentro de SessionProvider');
  }
  return contexto;
}
