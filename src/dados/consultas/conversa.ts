import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import type { RealtimeChannel } from '@supabase/supabase-js';

import {
  MAX_TEXTO,
  juntarMensagens,
  lerMensagem,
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
  ultimaTexto: string | null;
  ultimaAutor: string | null;
  ultimaEm: string | null;
  ultimaAutorId: string | null;
  descricao: string | null;
  entrada: 'open' | 'approval';
  criadoEm: string;
  naoLidas: number;
  /** Já pedi para entrar. */
  pedi: boolean;
  /** Pedidos esperando resposta; só o dono recebe o número. */
  pedidos: number;
  amostra: { nome: string; avatarUrl: string | null }[];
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
        ultimaTexto: g.ultima_texto ?? null,
        ultimaAutor: g.ultima_autor ?? null,
        ultimaEm: g.ultima_em ?? null,
        ultimaAutorId: g.ultima_autor_id ?? null,
        descricao: g.descricao ?? null,
        entrada: g.entrada === 'approval' ? 'approval' : 'open',
        criadoEm: g.criado_em ?? '',
        naoLidas: Number(g.nao_lidas ?? 0),
        pedi: Boolean(g.pedi),
        pedidos: Number(g.pedidos ?? 0),
        amostra: g.amostra ?? [],
      }));
    },
  });

  return {
    grupos: consulta.data ?? SEM_GRUPOS,
    atualizadoEm: consulta.dataUpdatedAt,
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
  descricao: string;
  entrada: 'open' | 'approval';
  titulo: { mediaType: 'movie' | 'tv'; tmdbId: number } | null;
}

/** Pedidos para entrar; o banco só devolve algo ao dono do grupo. */
export function usePedidosGrupo(id: string | null) {
  const consulta = useQuery<MembroGrupo[]>({
    queryKey: ['grupos', 'pedidos', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const { data, error } = await supabase.rpc('pedidos_do_grupo', {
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

  return { pedidos: consulta.data ?? SEM_MEMBROS };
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
    criar: async ({ nome, descricao, entrada, titulo }: NovoGrupo) => {
      // A chave estrangeira pede o título já salvo no app.
      if (titulo) {
        await garantirTitulo(titulo);
      }
      await fazer(
        supabase.from('chat_groups').insert({
          name: nome,
          description: descricao || null,
          entry: entrada,
          media_type: titulo?.mediaType ?? null,
          tmdb_id: titulo?.tmdbId ?? null,
        }),
      );
    },
    pedir: (id: string) =>
      fazer(supabase.from('chat_join_requests').insert({ group_id: id })),
    cancelarPedido: (id: string) =>
      fazer(
        supabase
          .from('chat_join_requests')
          .delete()
          .eq('group_id', id)
          .eq('user_id', userId),
      ),
    responder: (grupoId: string, usuarioId: string, aceitar: boolean) =>
      fazer(
        supabase.rpc('responder_pedido', {
          p_grupo: grupoId,
          p_usuario: usuarioId,
          p_aceitar: aceitar,
        }),
      ),
    marcarLido: (id: string) => fazer(supabase.rpc('marcar_lido', { p_id: id })),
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

const TAMANHO_PAGINA = 50;

/** Histórico guardado (15 dias), 50 por vez. */
function useHistorico(id: string | null) {
  return useInfiniteQuery({
    queryKey: ['mensagens-grupo', id],
    enabled: Boolean(id),
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await supabase.rpc('mensagens_do_grupo', {
        p_id: id as string,
        ...(pageParam ? { p_antes: pageParam } : {}),
      });
      if (error) {
        throw error;
      }
      return (data ?? []).map((m): MensagemSala => ({
        id: m.id,
        userId: m.user_id,
        nome: m.display_name,
        avatarUrl: m.avatar_url,
        texto: m.body,
        enviadaEm: m.created_at,
        apagada: m.apagada,
        editada: Boolean(m.editada),
      }));
    },
    // A página vem da mais nova para a mais antiga.
    getNextPageParam: (pagina) =>
      pagina.length < TAMANHO_PAGINA ? undefined : pagina[pagina.length - 1].enviadaEm,
  });
}

export type ResultadoEnvio = 'ok' | 'vazio' | 'limite' | 'offline';

/** Histórico do banco mais o canal privado do grupo. `id` nulo não conecta. */
export function useSalaGrupo(id: string | null) {
  const { sessao } = useSession();
  const userId = sessao?.user?.id ?? null;
  const { nomeExibicao } = usePerfil();
  const historico = useHistorico(id);
  const [novas, setNovas] = useState<MensagemSala[]>([]);
  const [apagadas, setApagadas] = useState<ReadonlySet<string>>(new Set());
  const [editadas, setEditadas] = useState<ReadonlyMap<string, string>>(new Map());
  const [presentes, setPresentes] = useState(0);
  const [conectado, setConectado] = useState(false);
  // O perfil pode carregar depois de entrar: não reabre o canal por isso.
  const nome = useRef(nomeExibicao);
  useEffect(() => {
    nome.current = nomeExibicao;
  }, [nomeExibicao]);
  const { refetch, hasNextPage, isFetchingNextPage, fetchNextPage } = historico;

  const marcarApagada = useCallback((mensagemId: string) => {
    setApagadas((atuais) => new Set(atuais).add(mensagemId));
  }, []);

  const marcarEditada = useCallback((mensagemId: string, texto: string) => {
    setEditadas((atuais) => new Map(atuais).set(mensagemId, texto));
  }, []);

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
        config: { private: true, presence: { key: userId } },
      });
      aberto = novo;
      novo
        .on('broadcast', { event: 'mensagem' }, ({ payload }) => {
          const mensagem = lerMensagem(payload);
          if (mensagem) {
            setNovas((atuais) => [...atuais, mensagem]);
          }
        })
        .on('broadcast', { event: 'apagada' }, ({ payload }) => {
          if (typeof payload?.id === 'string') {
            marcarApagada(payload.id);
          }
        })
        .on('broadcast', { event: 'editada' }, ({ payload }) => {
          if (typeof payload?.id === 'string' && typeof payload?.texto === 'string') {
            marcarEditada(payload.id, payload.texto.slice(0, MAX_TEXTO));
          }
        })
        .on('presence', { event: 'sync' }, () => {
          setPresentes(Object.keys(novo.presenceState()).length);
        })
        .subscribe((status) => {
          setConectado(status === 'SUBSCRIBED');
          if (status === 'SUBSCRIBED') {
            void novo.track({ nome: nome.current });
            // Busca o que passou enquanto não havia conexão.
            // O histórico relido já traz as edições; as guardadas podem estar velhas.
            void refetch().then(() => setEditadas(new Map()));
          }
        });
    })().catch(() => setConectado(false));

    return () => {
      ativo = false;
      if (aberto) {
        void supabase.removeChannel(aberto);
      }
    };
  }, [id, userId, marcarApagada, marcarEditada, refetch]);

  const mensagens = useMemo(
    () => juntarMensagens(historico.data?.pages.flat() ?? [], novas, apagadas, editadas),
    [historico.data, novas, apagadas, editadas],
  );

  const enviar = useCallback(
    async (texto: string): Promise<ResultadoEnvio> => {
      const limpo = texto.trim().slice(0, MAX_TEXTO);
      if (!limpo) {
        return 'vazio';
      }
      if (!id || !conectado) {
        return 'offline';
      }
      // Quem avisa a sala é o banco, inclusive quem enviou.
      const { error } = await supabase
        .from('chat_messages')
        .insert({ group_id: id, body: limpo });
      if (!error) {
        return 'ok';
      }
      return error.message.includes('rate_limited') ? 'limite' : 'offline';
    },
    [id, conectado],
  );

  const apagar = useCallback(
    async (mensagemId: string) => {
      const { error } = await supabase.rpc('apagar_mensagem', { p_id: mensagemId });
      if (error) {
        return false;
      }
      marcarApagada(mensagemId);
      return true;
    },
    [marcarApagada],
  );

  const editar = useCallback(
    async (mensagemId: string, texto: string) => {
      const limpo = texto.trim().slice(0, MAX_TEXTO);
      if (!limpo) {
        return false;
      }
      const { error } = await supabase.rpc('editar_mensagem', {
        p_id: mensagemId,
        p_body: limpo,
      });
      if (error) {
        return false;
      }
      marcarEditada(mensagemId, limpo);
      return true;
    },
    [marcarEditada],
  );

  function carregarAnteriores() {
    if (hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  }

  return {
    mensagens,
    presentes,
    conectado,
    enviar,
    editar,
    apagar,
    carregarAnteriores,
  };
}
