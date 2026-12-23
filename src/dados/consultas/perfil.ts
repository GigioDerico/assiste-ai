import { useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useTema } from '../../temas/ThemeProvider';
import type { TemaId } from '../../temas/tokens';
import {
  derivarNomeUsuario,
  escolherEEnviarAvatar,
  obterInicialUsuario,
  removerAvatarStorage,
} from '../avatar';
import { useSession } from '../sessao';
import { supabase } from '../supabase';

/** Papel do usuário no Assiste Aí. */
export type PapelUsuario = 'director' | 'critic';

/** Preferências e identidade persistidas na tabela `profiles`. */
export interface PreferenciasPerfil {
  theme: TemaId;
  showTranslate: boolean;
  showWatching: boolean;
  displayName: string | null;
  avatarUrl: string | null;
  role: PapelUsuario;
  favoriteGenres: string[];
  genresPromptedAt: string | null;
}

const PERFIL_PADRAO: PreferenciasPerfil = {
  theme: 'neutro',
  showTranslate: true,
  showWatching: true,
  displayName: null,
  avatarUrl: null,
  role: 'critic',
  favoriteGenres: [],
  genresPromptedAt: null,
};

function normalizarPapel(valor: string | null | undefined): PapelUsuario {
  return valor === 'director' ? 'director' : 'critic';
}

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

/** Lê `theme`, `show_translate`, `display_name`, `avatar_url` e `role` de `profiles`. */
export function usePerfil() {
  const { sessao } = useSession();
  const userId = sessao?.user?.id ?? null;
  const email = sessao?.user?.email ?? null;

  const consulta = useQuery<PreferenciasPerfil>({
    queryKey: ['perfil', userId],
    queryFn: async () => {
      if (!userId) {
        return PERFIL_PADRAO;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select(
          'theme, show_translate, show_watching, display_name, avatar_url, role, favorite_genres, genres_prompted_at',
        )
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
        showWatching: data.show_watching !== false,
        displayName:
          typeof data.display_name === 'string' && data.display_name.trim()
            ? data.display_name.trim()
            : null,
        avatarUrl:
          typeof data.avatar_url === 'string' && data.avatar_url.trim()
            ? data.avatar_url.trim()
            : null,
        role: normalizarPapel(data.role),
        favoriteGenres: data.favorite_genres ?? [],
        genresPromptedAt: data.genres_prompted_at ?? null,
      };
    },
    enabled: Boolean(userId),
  });

  const dados = consulta.data ?? PERFIL_PADRAO;
  const nomeExibicao = derivarNomeUsuario(dados.displayName, email);

  return {
    theme: dados.theme,
    showTranslate: dados.showTranslate,
    showWatching: dados.showWatching,
    displayName: dados.displayName,
    avatarUrl: dados.avatarUrl,
    role: dados.role,
    favoriteGenres: dados.favoriteGenres,
    genresPromptedAt: dados.genresPromptedAt,
    ehDiretor: dados.role === 'director',
    nomeExibicao,
    inicial: obterInicialUsuario(nomeExibicao),
    email,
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

/** Atualiza preferências ou identidade em `profiles` e aplica o tema na hora. */
export function useAtualizarPerfil() {
  const { sessao } = useSession();
  const { definirTema } = useTema();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      theme?: TemaId;
      showTranslate?: boolean;
      showWatching?: boolean;
      displayName?: string | null;
      avatarUrl?: string | null;
      favoriteGenres?: string[];
      genresPromptedAt?: string;
    }) => {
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
        show_watching?: boolean;
        display_name?: string | null;
        avatar_url?: string | null;
        favorite_genres?: string[];
        genres_prompted_at?: string;
      } = { id: userId };

      if (params.theme !== undefined) {
        payload.theme = params.theme;
      }
      if (params.showTranslate !== undefined) {
        payload.show_translate = params.showTranslate;
      }
      if (params.showWatching !== undefined) {
        payload.show_watching = params.showWatching;
      }
      if (params.displayName !== undefined) {
        const limpo = params.displayName?.trim() ?? '';
        payload.display_name = limpo ? limpo.slice(0, 80) : null;
      }
      if (params.avatarUrl !== undefined) {
        payload.avatar_url = params.avatarUrl;
      }
      if (params.favoriteGenres !== undefined) {
        payload.favorite_genres = params.favoriteGenres;
      }
      if (params.genresPromptedAt !== undefined) {
        payload.genres_prompted_at = params.genresPromptedAt;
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

      queryClient.setQueryData<PreferenciasPerfil>(['perfil', userId], (atual) => ({
        theme: params.theme ?? atual?.theme ?? 'neutro',
        showTranslate: params.showTranslate ?? atual?.showTranslate ?? true,
        showWatching: params.showWatching ?? atual?.showWatching ?? true,
        displayName:
          params.displayName !== undefined
            ? params.displayName?.trim() || null
            : (atual?.displayName ?? null),
        avatarUrl:
          params.avatarUrl !== undefined ? params.avatarUrl : (atual?.avatarUrl ?? null),
        role: atual?.role ?? 'critic',
        favoriteGenres: params.favoriteGenres ?? atual?.favoriteGenres ?? [],
        genresPromptedAt: params.genresPromptedAt ?? atual?.genresPromptedAt ?? null,
      }));
      await queryClient.invalidateQueries({ queryKey: ['perfil', userId] });
      if (params.showWatching !== undefined) {
        await queryClient.invalidateQueries({ queryKey: ['feed-assistindo'] });
      }
    },
  });
}

/** Abre o seletor de foto, envia para o bucket `avatars` e salva `avatar_url` em `profiles`. */
export function useAtualizarAvatar() {
  const { sessao } = useSession();
  const queryClient = useQueryClient();

  return useMutation<string | null, Error, void>({
    mutationFn: async () => {
      const userId = sessao?.user?.id;
      if (!userId) {
        throw new Error('Entre na sua conta para atualizar a foto.');
      }

      const urlPublica = await escolherEEnviarAvatar(userId);
      if (!urlPublica) {
        return null;
      }

      const { error } = await supabase
        .from('profiles')
        .upsert({ id: userId, avatar_url: urlPublica }, { onConflict: 'id' });

      if (error) {
        throw error;
      }

      return urlPublica;
    },
    onSuccess: async (urlPublica) => {
      const userId = sessao?.user?.id;
      if (!userId || !urlPublica) {
        return;
      }

      queryClient.setQueryData<PreferenciasPerfil>(['perfil', userId], (atual) => ({
        theme: atual?.theme ?? 'neutro',
        showTranslate: atual?.showTranslate ?? true,
        showWatching: atual?.showWatching ?? true,
        displayName: atual?.displayName ?? null,
        avatarUrl: urlPublica,
        role: atual?.role ?? 'critic',
        favoriteGenres: atual?.favoriteGenres ?? [],
        genresPromptedAt: atual?.genresPromptedAt ?? null,
      }));
      await queryClient.invalidateQueries({ queryKey: ['perfil', userId] });
    },
  });
}

/** Remove o arquivo do bucket `avatars` e limpa `avatar_url` em `profiles`. */
export function useRemoverAvatar() {
  const { sessao } = useSession();
  const queryClient = useQueryClient();

  return useMutation<void, Error, void>({
    mutationFn: async () => {
      const userId = sessao?.user?.id;
      if (!userId) {
        return;
      }

      await removerAvatarStorage(userId);

      const { error } = await supabase
        .from('profiles')
        .upsert({ id: userId, avatar_url: null }, { onConflict: 'id' });

      if (error) {
        throw error;
      }
    },
    onSuccess: async () => {
      const userId = sessao?.user?.id;
      if (!userId) {
        return;
      }

      queryClient.setQueryData<PreferenciasPerfil>(['perfil', userId], (atual) => ({
        theme: atual?.theme ?? 'neutro',
        showTranslate: atual?.showTranslate ?? true,
        showWatching: atual?.showWatching ?? true,
        displayName: atual?.displayName ?? null,
        avatarUrl: null,
        role: atual?.role ?? 'critic',
        favoriteGenres: atual?.favoriteGenres ?? [],
        genresPromptedAt: atual?.genresPromptedAt ?? null,
      }));
      await queryClient.invalidateQueries({ queryKey: ['perfil', userId] });
    },
  });
}
