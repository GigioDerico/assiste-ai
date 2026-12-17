import { useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useTema } from '../../temas/ThemeProvider';
import type { TemaId } from '../../temas/tokens';
import { useSession } from '../sessao';
import { supabase } from '../supabase';

/** Preferências persistidas na tabela `profiles`. */
export interface PreferenciasPerfil {
  theme: TemaId;
  showTranslate: boolean;
}

const PERFIL_PADRAO: PreferenciasPerfil = {
  theme: 'neutro',
  showTranslate: true,
};

function normalizarTemaId(valor: string | null | undefined): TemaId {
  switch (valor) {
    case 'romance':
    case 'suspense':
    case 'dica_streaming':
    case 'neutro':
      return valor;
    default:
      return 'neutro';
  }
}

/** Lê `theme` e `show_translate` de `profiles` para o usuário autenticado. */
export function usePerfil() {
  const { sessao } = useSession();
  const userId = sessao?.user?.id ?? null;

  const consulta = useQuery<PreferenciasPerfil>({
    queryKey: ['perfil', userId],
    queryFn: async () => {
      if (!userId) {
        return PERFIL_PADRAO;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('theme, show_translate')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        throw error;
      }

      if (!data) {
        return PERFIL_PADRAO;
      }

      return {
        theme: normalizarTemaId(data.theme),
        showTranslate:
          typeof data.show_translate === 'boolean' ? data.show_translate : true,
      };
    },
    enabled: Boolean(userId),
  });

  const dados = consulta.data ?? PERFIL_PADRAO;

  return {
    theme: dados.theme,
    showTranslate: dados.showTranslate,
    carregado: Boolean(userId && consulta.isFetched),
    isLoading: userId ? consulta.isLoading : false,
    isError: consulta.isError,
    refetch: consulta.refetch,
  };
}

/** Sincroniza o tema salvo em `profiles.theme` com `ThemeProvider` ao carregar a sessão. */
export function useSincronizarTemaPerfil() {
  const { sessao } = useSession();
  const { definirTema } = useTema();
  const perfil = usePerfil();
  const ultimoSincronizadoRef = useRef<string | null>(null);

  useEffect(() => {
    const userId = sessao?.user?.id;
    if (!userId || !perfil.carregado) {
      return;
    }

    const chave = `${userId}:${perfil.theme}`;
    if (ultimoSincronizadoRef.current === chave) {
      return;
    }

    ultimoSincronizadoRef.current = chave;
    void definirTema(perfil.theme);
  }, [definirTema, perfil.carregado, perfil.theme, sessao?.user?.id]);
}

/** Atualiza `theme` e/ou `show_translate` em `profiles` e aplica o tema na hora. */
export function useAtualizarPerfil() {
  const { sessao } = useSession();
  const { definirTema } = useTema();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { theme?: TemaId; showTranslate?: boolean }) => {
      if (params.theme) {
        await definirTema(params.theme);
      }

      const userId = sessao?.user?.id;
      if (!userId) {
        return;
      }

      const payload: {
        id: string;
        theme?: string;
        show_translate?: boolean;
      } = { id: userId };

      if (params.theme !== undefined) {
        payload.theme = params.theme;
      }
      if (params.showTranslate !== undefined) {
        payload.show_translate = params.showTranslate;
      }

      const { error } = await supabase
        .from('profiles')
        .upsert(payload, { onConflict: 'id' });

      if (error) {
        throw error;
      }
    },
    onSuccess: async (_data, params) => {
      const userId = sessao?.user?.id;
      if (!userId) {
        return;
      }

      queryClient.setQueryData<PreferenciasPerfil>(
        ['perfil', userId],
        (atual) => ({
          theme: params.theme ?? atual?.theme ?? 'neutro',
          showTranslate:
            params.showTranslate ?? atual?.showTranslate ?? true,
        }),
      );
      await queryClient.invalidateQueries({ queryKey: ['perfil', userId] });
    },
  });
}
