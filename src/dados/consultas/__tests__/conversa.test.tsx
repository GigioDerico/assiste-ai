import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, waitFor } from '@testing-library/react-native';

import { supabase } from '../../supabase';
import { useSalaGrupo } from '../conversa';

jest.mock('../../sessao', () => ({
  useSession: () => ({ sessao: { user: { id: 'eu' } } }),
}));
jest.mock('../perfil', () => ({
  usePerfil: () => ({ nomeExibicao: 'Ana', avatarUrl: null }),
}));

const ouvintes: Record<string, (p: { payload?: unknown }) => void> = {};
let avisarStatus: (s: string) => void;
const mockCanal: any = {
  on: jest.fn(
    (tipo: string, f: { event: string }, cb: (p: { payload?: unknown }) => void) => {
      ouvintes[`${tipo}:${f.event}`] = cb;
      return mockCanal;
    },
  ),
  subscribe: jest.fn((cb: (s: string) => void) => {
    avisarStatus = cb;
    return mockCanal;
  }),
  send: jest.fn(),
  track: jest.fn(),
  presenceState: jest.fn(() => ({ eu: [{}], outro: [{}] })),
};
jest.mock('../../supabase', () => ({
  supabase: {
    channel: jest.fn(() => mockCanal),
    removeChannel: jest.fn().mockResolvedValue('ok'),
    getChannels: jest.fn(() => []),
    realtime: { setAuth: jest.fn().mockResolvedValue(undefined) },
    rpc: jest.fn(),
    from: jest.fn(),
  },
}));

const rpc = supabase.rpc as jest.Mock;
const insert = jest.fn();
const linha = (id: string, minuto: number) => ({
  id,
  user_id: 'outro',
  display_name: 'Bia',
  avatar_url: null,
  body: id,
  created_at: `2026-12-23T12:${String(minuto).padStart(2, '0')}:00Z`,
  apagada: false,
});
const viva = (id: string, minuto: number) => ({
  id,
  userId: 'outro',
  nome: 'Bia',
  avatarUrl: null,
  texto: id,
  enviadaEm: `2026-12-23T12:${String(minuto).padStart(2, '0')}:00Z`,
});

type Sala = ReturnType<typeof useSalaGrupo>;
let sala: Sala;
function Sonda({ aoRenderizar }: { aoRenderizar: (s: Sala) => void }) {
  aoRenderizar(useSalaGrupo('g1'));
  return null;
}
function montar() {
  const qc = new QueryClient({ defaultOptions: { queries: { gcTime: 0 } } });
  return render(
    <QueryClientProvider client={qc}>
      <Sonda
        aoRenderizar={(s) => {
          sala = s;
        }}
      />
    </QueryClientProvider>,
  );
}
const ids = () => sala.mensagens.map((m) => m.id);

beforeEach(() => {
  jest.clearAllMocks();
  insert.mockResolvedValue({ error: null });
  (supabase.from as jest.Mock).mockReturnValue({ insert });
  rpc.mockImplementation(async (nome: string) =>
    nome === 'mensagens_do_grupo'
      ? { data: [linha('b', 1), linha('a', 0)], error: null }
      : { data: null, error: null },
  );
});

test('mostra o histórico, junta as novas sem repetir e marca as apagadas', async () => {
  const tela = await montar();
  await waitFor(() => expect(ids()).toEqual(['a', 'b']));
  await act(async () => avisarStatus('SUBSCRIBED'));
  await act(async () => {
    ouvintes['broadcast:mensagem']({ payload: viva('b', 1) });
    ouvintes['broadcast:mensagem']({ payload: viva('c', 2) });
    ouvintes['broadcast:mensagem']({ payload: { texto: 'lixo' } });
    ouvintes['broadcast:apagada']({ payload: { id: 'a' } });
    ouvintes['presence:sync']({});
  });

  expect(supabase.channel).toHaveBeenCalledWith('grupo:g1', {
    config: { private: true, presence: { key: 'eu' } },
  });
  expect(ids()).toEqual(['a', 'b', 'c']);
  expect(sala.mensagens[0].apagada).toBe(true);
  expect(sala.presentes).toBe(2);

  await tela.unmount();
  expect(supabase.removeChannel).toHaveBeenCalledWith(mockCanal);
});

test('envia gravando no banco e traduz o limite', async () => {
  await montar();
  await act(async () => avisarStatus('SUBSCRIBED'));
  await act(async () => {
    expect(await sala.enviar('  oi  ')).toBe('ok');
  });
  expect(insert).toHaveBeenCalledWith({ group_id: 'g1', body: 'oi' });
  expect(mockCanal.send).not.toHaveBeenCalled();

  insert.mockResolvedValue({ error: { message: 'rate_limited' } });
  await act(async () => {
    expect(await sala.enviar('oi')).toBe('limite');
  });
});

test('apaga pela função do banco', async () => {
  await montar();
  await waitFor(() => expect(ids()).toEqual(['a', 'b']));
  await act(async () => {
    expect(await sala.apagar('a')).toBe(true);
  });
  expect(rpc).toHaveBeenCalledWith('apagar_mensagem', { p_id: 'a' });
  expect(sala.mensagens[0].apagada).toBe(true);
});

test('ao reabrir, espera o canal antigo sair antes de criar outro', async () => {
  const antigo = { topic: 'realtime:grupo:g1' };
  (supabase.getChannels as jest.Mock).mockReturnValueOnce([antigo]);
  let liberar: () => void = () => {};
  (supabase.removeChannel as jest.Mock).mockReturnValueOnce(
    new Promise<void>((resolve) => {
      liberar = resolve;
    }),
  );
  await montar();
  expect(supabase.removeChannel).toHaveBeenCalledWith(antigo);
  expect(supabase.channel).not.toHaveBeenCalled();
  await act(async () => liberar());
  expect(supabase.channel).toHaveBeenCalledTimes(1);
});

test('edita pela função do banco e mostra o texto novo', async () => {
  await montar();
  await waitFor(() => expect(ids()).toEqual(['a', 'b']));
  await act(async () => {
    expect(await sala.editar('a', '  corrigido ')).toBe(true);
  });
  expect(rpc).toHaveBeenCalledWith('editar_mensagem', {
    p_id: 'a',
    p_body: 'corrigido',
  });
  expect(sala.mensagens[0]).toMatchObject({ texto: 'corrigido', editada: true });
});
