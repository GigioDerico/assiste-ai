import React from 'react';
import { act, render } from '@testing-library/react-native';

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
  on: jest.fn((tipo: string, _f: unknown, cb: (p: { payload?: unknown }) => void) => {
    ouvintes[tipo] = cb;
    return mockCanal;
  }),
  subscribe: jest.fn((cb: (s: string) => void) => {
    avisarStatus = cb;
    return mockCanal;
  }),
  send: jest.fn().mockResolvedValue('ok'),
  track: jest.fn(),
  presenceState: jest.fn(() => ({ eu: [{}], outro: [{}] })),
};
jest.mock('../../supabase', () => ({
  supabase: {
    channel: jest.fn(() => mockCanal),
    removeChannel: jest.fn().mockResolvedValue('ok'),
    getChannels: jest.fn(() => []),
    realtime: { setAuth: jest.fn().mockResolvedValue(undefined) },
  },
}));

type Sala = ReturnType<typeof useSalaGrupo>;
let sala: Sala;
function Sonda({ aoRenderizar }: { aoRenderizar: (s: Sala) => void }) {
  aoRenderizar(useSalaGrupo('g1'));
  return null;
}
const montar = () =>
  render(
    <Sonda
      aoRenderizar={(s) => {
        sala = s;
      }}
    />,
  );
const msg = {
  id: 'm1',
  userId: 'outro',
  nome: 'Bia',
  avatarUrl: null,
  texto: 'oi',
  enviadaEm: '2026-12-23T12:00:00Z',
};

beforeEach(() => jest.clearAllMocks());

test('entra no canal privado, junta mensagens sem repetir e conta presentes', async () => {
  const tela = await montar();
  await act(async () => avisarStatus('SUBSCRIBED'));
  await act(async () => {
    ouvintes.broadcast({ payload: msg });
    ouvintes.broadcast({ payload: msg });
    ouvintes.broadcast({ payload: { texto: 'lixo' } });
    ouvintes.presence({});
  });

  expect(supabase.channel).toHaveBeenCalledWith('grupo:g1', {
    config: { private: true, broadcast: { self: true }, presence: { key: 'eu' } },
  });
  expect(mockCanal.track).toHaveBeenCalledWith({ nome: 'Ana' });
  expect(sala.mensagens).toEqual([msg]);
  expect(sala.presentes).toBe(2);
  expect(sala.conectado).toBe(true);

  await tela.unmount();
  expect(supabase.removeChannel).toHaveBeenCalledWith(mockCanal);
});

test('não envia sem conexão e limita a 10 por minuto', async () => {
  await montar();
  await act(async () => {
    expect(await sala.enviar('oi')).toBe('offline');
  });
  await act(async () => avisarStatus('SUBSCRIBED'));
  const resultados: string[] = [];
  await act(async () => {
    for (let i = 0; i < 11; i += 1) resultados.push(await sala.enviar(`m${i}`));
  });
  expect(resultados.filter((r) => r === 'ok')).toHaveLength(10);
  expect(resultados[10]).toBe('limite');
  expect(mockCanal.send).toHaveBeenCalledTimes(10);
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
