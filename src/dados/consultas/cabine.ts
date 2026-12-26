import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { DadosPedidoAcesso } from '../../dominio/pedidosAcesso';
import { chamarFuncao } from '../funcoes';
import { useSession } from '../sessao';

export type PapelUsuario = 'director' | 'critic';
export type CanalConvite = 'email' | 'whatsapp';

export interface MetricasCabine {
  pessoas: number;
  convitesPendentes: number;
  titulosComNota: number;
  notasDadas: number;
  comentarios: number;
  itensListas: number;
  traducoesEmCache: number;
}

export interface PessoaCabine {
  id: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  role: PapelUsuario;
  createdAt: string;
  isSelf: boolean;
}

export interface ConviteCabine {
  id: string;
  email: string;
  name: string | null;
  role: PapelUsuario;
  note: string | null;
  token: string;
  phone: string | null;
  inviteUrl: string;
  expiresAt: string;
  createdAt: string;
}

export interface PedidoAcesso {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  note: string | null;
  createdAt: string;
}

export interface OverviewCabine {
  metricas: MetricasCabine;
  pessoas: PessoaCabine[];
  convites: ConviteCabine[];
  /** Ausente enquanto a função publicada for anterior aos pedidos de acesso. */
  pedidos?: PedidoAcesso[];
}

export interface ResultadoCriarConvite extends ConviteCabine {
  emailSent: boolean;
}

export interface ConvitePublico {
  valid: boolean;
  expired: boolean;
  email: string | null;
  name: string | null;
  role: PapelUsuario;
  note: string | null;
  expiresAt: string | null;
  invitedByName: string;
}

/** Lê os detalhes públicos de um convite pelo token da URL `/senha?convite=...`. */
export async function buscarConvitePorToken(token: string): Promise<ConvitePublico> {
  return chamarFuncao('cabine', {
    action: 'get_invite',
    token,
  });
}

/** Conclui o convite definindo a senha do usuário no Supabase Auth. */
export async function aceitarConviteComSenha(params: {
  token: string;
  password: string;
}): Promise<{ ok: boolean; email: string }> {
  return chamarFuncao('cabine', {
    action: 'accept_invite',
    token: params.token,
    password: params.password,
  });
}

/** Pede acesso ao app; não exige login. */
export async function solicitarAcesso(
  pedido: DadosPedidoAcesso,
): Promise<{ ok: boolean }> {
  return chamarFuncao('cabine', {
    action: 'request_access',
    name: pedido.nome,
    email: pedido.email,
    phone: pedido.telefone,
    note: pedido.recado,
  });
}

/** Lê métricas, pessoas e convites pendentes da Cabine de Projeção (somente Diretor). */
export function useCabineOverview(habilitado: boolean) {
  const { sessao } = useSession();
  const userId = sessao?.user?.id ?? null;

  return useQuery<OverviewCabine>({
    queryKey: ['cabine', 'overview', userId],
    queryFn: () =>
      chamarFuncao<Record<string, unknown>, OverviewCabine>('cabine', {
        action: 'overview',
      }),
    enabled: Boolean(userId && habilitado),
  });
}

/** Cria um novo convite válido por 7 dias na Cabine. */
export function useCriarConvite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: {
      email: string;
      name?: string;
      role: PapelUsuario;
      note?: string;
      phone?: string;
      channel: CanalConvite;
    }) =>
      chamarFuncao<Record<string, unknown>, ResultadoCriarConvite>('cabine', {
        action: 'create_invite',
        email: params.email,
        name: params.name,
        role: params.role,
        note: params.note,
        phone: params.phone,
        channel: params.channel,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['cabine', 'overview'] });
    },
  });
}

/** Renova a validade (+7 dias) e reenvia um convite pendente. */
export function useReenviarConvite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (inviteId: string) =>
      chamarFuncao<
        Record<string, unknown>,
        { ok: boolean; inviteUrl: string; emailSent: boolean; expiresAt: string }
      >('cabine', {
        action: 'resend_invite',
        inviteId,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['cabine', 'overview'] });
    },
  });
}

/** Registra que o Diretor abriu o WhatsApp para mandar o convite. */
export function useMarcarWhatsApp() {
  return useMutation({
    mutationFn: (inviteId: string) =>
      chamarFuncao<Record<string, unknown>, { ok: boolean }>('cabine', {
        action: 'mark_whatsapp_shared',
        inviteId,
      }),
  });
}

/** Cancela um convite pendente. */
export function useCancelarConvite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (inviteId: string) =>
      chamarFuncao<Record<string, unknown>, { ok: boolean }>('cabine', {
        action: 'cancel_invite',
        inviteId,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['cabine', 'overview'] });
    },
  });
}

/** Apaga um pedido de acesso sem convidar a pessoa. */
export function useDispensarPedido() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (requestId: string) =>
      chamarFuncao<Record<string, unknown>, { ok: boolean }>('cabine', {
        action: 'dismiss_request',
        requestId,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['cabine', 'overview'] });
    },
  });
}

/** Alterna o tipo de um usuário entre Diretor e Crítico. */
export function useMudarTipoUsuario() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: { userId: string; role: PapelUsuario }) =>
      chamarFuncao<Record<string, unknown>, { ok: boolean; role: PapelUsuario }>(
        'cabine',
        {
          action: 'change_role',
          userId: params.userId,
          role: params.role,
        },
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['cabine', 'overview'] });
      await queryClient.invalidateQueries({ queryKey: ['perfil'] });
    },
  });
}

/** Revoga o acesso de um usuário cadastrado. */
export function useTirarAcessoUsuario() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) =>
      chamarFuncao<Record<string, unknown>, { ok: boolean }>('cabine', {
        action: 'revoke_user',
        userId,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['cabine', 'overview'] });
    },
  });
}

/** Limpa o cache compartilhado de traduções do banco. */
export function useLimparCacheTraducoes() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () =>
      chamarFuncao<Record<string, unknown>, { ok: boolean }>('cabine', {
        action: 'clear_translations_cache',
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['cabine', 'overview'] });
    },
  });
}
