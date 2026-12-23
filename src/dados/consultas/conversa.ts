import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { RealtimeChannel } from '@supabase/supabase-js';

import {
  MAX_TEXTO,
  lerMensagem,
  podeEnviar,
  type MensagemSala,
} from '../../dominio/conversa';
import { useSession } from '../sessao';
import { supabase } from '../supabase';
import { garantirTitulo } from './assistindo';
import { usePerfil } from './perfil';

export interface Grupo {
  id: string;
  nome: string;
  criadoPor: string;
  criador: string;
  aprovado: boolean;
  membros: number;
  souMembro: boolean;
  /** Nulo só em grupo criado antes de o título ser obrigatório. */
  titulo: string | null;
  posterPath: string | null;
  mediaType: 'movie' | 'tv' | null;
  tmdbId: number | null;
}

const SEM_GRUPOS: Grupo[] = [];

export function useGrupos() {
  const { sessao } = useSession();
  const userId = sessao?.user?.id ?? null;

  const consulta = useQuery<Grupo[]>({
    queryKey: ['grupos', userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc('grupos_visiveis');
      if (error) {
        throw error;
      }
      return (data ?? []).map((g) => ({
        id: g.id,
        nome: g.name,
        criadoPor: g.created_by,
        criador: g.criador,
        aprovado: g.aprovado,
        membros: Number(g.membros),
        souMembro: g.sou_membro,
        titulo: g.titulo,
        posterPath: g.poster_path,
        mediaType: g.media_type,
        tmdbId: g.tmdb_id,
      }));
    },
  });

  return {
    grupos: consulta.data ?? SEM_GRUPOS,
    isLoading: userId ? consulta.isLoading : false,
    isError: consulta.isError,
    refetch: consulta.refetch,
  };
}

async function exigir(pedido: PromiseLike<{ error: unknown }>) {
  const { error } = await pedido;
  if (error) {
    throw error;
  }
}

export interface MembroGrupo {
  userId: string;
  nome: string;
  avatarUrl: string | null;
}

const SEM_MEMBROS: MembroGrupo[] = [];

export function useMembrosGrupo(id: string | null) {
  const consulta = useQuery<MembroGrupo[]>({
    queryKey: ['grupos', 'membros', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const { data, error } = await supabase.rpc('membros_do_grupo', {
        p_id: id as string,
      });
      if (error) {
        throw error;
      }
      return (data ?? []).map((m) => ({
        userId: m.user_id,
        nome: m.display_name,
        avatarUrl: m.avatar_url,
      }));
    },
  });

  return { membros: consulta.data ?? SEM_MEMBROS, refetch: consulta.refetch };
}

export interface NovoGrupo {
  nome: string;
  mediaType: 'movie' | 'tv';
  tmdbId: number;
}

export function useAcoesGrupo() {
  const { sessao } = useSession();
  const userId = sessao?.user?.id ?? '';
  const queryClient = useQueryClient();

  async function fazer(pedido: PromiseLike<{ error: unknown }>) {
    await exigir(pedido);
    await queryClient.invalidateQueries({ queryKey: ['grupos'] });
  }

  return {
    criar: async ({ nome, mediaType, tmdbId }: NovoGrupo) => {
      // A chave estrangeira pede o título já salvo no app.
      await garantirTitulo({ mediaType, tmdbId });
      await fazer(
        supabase
          .from('chat_groups')
          .insert({ name: nome, media_type: mediaType, tmdb_id: tmdbId }),
      );
    },
    entrar: (id: string) =>
      fazer(supabase.from('chat_group_members').insert({ group_id: id })),
    sair: (id: string) =>
      fazer(
        supabase
          .from('chat_group_members')
          .delete()
          .eq('group_id', id)
          .eq('user_id', userId),
      ),
    aprovar: (id: string) => fazer(supabase.rpc('aprovar_grupo', { p_id: id })),
    /** Serve para recusar um pendente e para apagar um aprovado. */
    apagar: (id: string) => fazer(supabase.from('chat_groups').delete().eq('id', id)),
  };
}

export type ResultadoEnvio = 'ok' | 'vazio' | 'limite' | 'offline';

/** Canal privado do grupo. `id` nulo não conecta. Nada fica guardado. */
export function useSalaGrupo(id: string | null) {
  const { sessao } = useSession();
  const userId = sessao?.user?.id ?? null;
  const { nomeExibicao, avatarUrl } = usePerfil();
  const [mensagens, setMensagens] = useState<MensagemSala[]>([]);
  const [presentes, setPresentes] = useState(0);
  const [conectado, setConectado] = useState(false);
  const canal = useRef<RealtimeChannel | null>(null);
  const envios = useRef<number[]>([]);
  const contador = useRef(0);
  // O perfil pode carregar depois de entrar: não reabre o canal por isso.
  const nome = useRef(nomeExibicao);
  useEffect(() => {
    nome.current = nomeExibicao;
  }, [nomeExibicao]);

  useEffect(() => {
    if (!id || !userId) {
      return undefined;
    }
    let ativo = true;
    let aberto: RealtimeChannel | null = null;

    void (async () => {
      await supabase.realtime.setAuth();
      // `channel()` devolve o canal ainda registrado, e inscrever nele de novo falha.
      const antigo = supabase
        .getChannels()
        .find((c) => c.topic === `realtime:grupo:${id}`);
      if (antigo) {
        await supabase.removeChannel(antigo);
      }
      if (!ativo) {
        return;
      }
      const novo = supabase.channel(`grupo:${id}`, {
        config: {
          private: true,
          broadcast: { self: true },
          presence: { key: userId },
        },
      });
      aberto = novo;
      canal.current = novo;
      novo
        .on('broadcast', { event: 'mensagem' }, ({ payload }) => {
          const mensagem = lerMensagem(payload);
          if (mensagem) {
            setMensagens((atuais) =>
              atuais.some((m) => m.id === mensagem.id) ? atuais : [...atuais, mensagem],
            );
          }
        })
        .on('presence', { event: 'sync' }, () => {
          setPresentes(Object.keys(novo.presenceState()).length);
        })
        .subscribe((status) => {
          setConectado(status === 'SUBSCRIBED');
          if (status === 'SUBSCRIBED') {
            void novo.track({ nome: nome.current });
          }
        });
    })().catch(() => setConectado(false));

    return () => {
      ativo = false;
      canal.current = null;
      if (aberto) {
        void supabase.removeChannel(aberto);
      }
    };
  }, [id, userId]);

  const enviar = useCallback(
    async (texto: string): Promise<ResultadoEnvio> => {
      const limpo = texto.trim().slice(0, MAX_TEXTO);
      if (!limpo) {
        return 'vazio';
      }
      if (!conectado || !canal.current || !userId) {
        return 'offline';
      }
      const agora = Date.now();
      if (!podeEnviar(envios.current, agora)) {
        return 'limite';
      }
      envios.current = [...envios.current.filter((t) => agora - t < 60_000), agora];
      contador.current += 1;
      const mensagem: MensagemSala = {
        id: `${userId}-${agora}-${contador.current}`,
        userId,
        nome: nomeExibicao,
        avatarUrl: avatarUrl ?? null,
        texto: limpo,
        enviadaEm: new Date(agora).toISOString(),
      };
      const resposta = await canal.current.send({
        type: 'broadcast',
        event: 'mensagem',
        payload: mensagem,
      });
      return resposta === 'ok' ? 'ok' : 'offline';
    },
    [conectado, userId, nomeExibicao, avatarUrl],
  );

  return { mensagens, presentes, conectado, enviar };
}
