import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render } from '@testing-library/react-native';

import type { LinhaImdb } from '../../../dominio/importacaoImdb';
import { supabase } from '../../supabase';
import { useImportarImdb } from '../importacao';

jest.mock('../../sessao', () => ({
  useSession: () => ({ sessao: { user: { id: 'u1' } } }),
}));
jest.mock('../../supabase', () => ({
  supabase: { from: jest.fn(), functions: { invoke: jest.fn() } },
}));

const invoke = supabase.functions.invoke as jest.Mock;
const linhas = (n: number): LinhaImdb[] =>
  Array.from({ length: n }, (_, i) => ({
    imdbId: `tt${i + 1}`,
    titulo: `T${i + 1}`,
    nota: 8,
    data: '2025-01-01',
    episodio: false,
  }));
const PARAMS = {
  tipo: 'ratings' as const,
  destino: 'watched' as const,
  nomeArquivo: 'x.csv',
  substituir: false,
};
const lotes = () =>
  invoke.mock.calls.filter(([nome]) => nome === 'importar_imdb').map(([, o]) => o.body);

type Importador = ReturnType<typeof useImportarImdb>;
let atual: Importador;
function Sonda({ aoRenderizar }: { aoRenderizar: (i: Importador) => void }) {
  aoRenderizar(useImportarImdb());
  return null;
}
async function montar() {
  const qc = new QueryClient({ defaultOptions: { mutations: { gcTime: 0 } } });
  await render(
    <QueryClientProvider client={qc}>
      <Sonda
        aoRenderizar={(i) => {
          atual = i;
        }}
      />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  (supabase.from as jest.Mock).mockReturnValue({
    insert: () => ({
      select: () => ({ single: async () => ({ data: { id: 'imp' }, error: null }) }),
    }),
  });
});

const resposta = (body: { linhas: { imdbId: string }[] }) => ({
  data: {
    importados: [{ mediaType: 'movie', tmdbId: Number(body.linhas[0].imdbId.slice(2)) }],
    pulados: body.linhas.length - 1,
    falhas: [],
  },
  error: null,
});

test('manda lotes de 50 em ordem, sem episódios, e busca os títulos', async () => {
  invoke.mockImplementation(async (nome, { body }) =>
    nome === 'tmdb' ? { data: {}, error: null } : resposta(body),
  );
  await montar();
  const todas = [...linhas(120), { ...linhas(1)[0], imdbId: 'tt999', episodio: true }];
  await act(async () => atual.importar({ ...PARAMS, linhas: todas }));

  expect(lotes().map((b) => [b.linhas.length, b.ultimo])).toEqual([
    [50, false],
    [50, false],
    [20, true],
  ]);
  expect(invoke.mock.calls.filter(([n]) => n === 'tmdb')).toHaveLength(3);
  expect(atual.resumo).toEqual({ importados: 3, pulados: 117, episodios: 1, falhas: [] });
  expect(atual.progresso).toEqual({ feitos: 120, total: 120 });
});

test('falha para a barra e tentar de novo recomeça no lote que falhou', async () => {
  let falhar = true;
  invoke.mockImplementation(async (nome, { body }) => {
    if (nome === 'tmdb') return { data: {}, error: null };
    if (body.linhas[0].imdbId === 'tt51' && falhar) {
      return { data: null, error: new Error('fora') };
    }
    return resposta(body);
  });
  await montar();
  await act(async () => atual.importar({ ...PARAMS, linhas: linhas(60) }));
  expect(atual.erro).toBeTruthy();
  expect(atual.resumo).toBeNull();
  expect(atual.progresso).toEqual({ feitos: 50, total: 60 });

  falhar = false;
  await act(async () => atual.tentarDeNovo());
  expect(lotes().map((b) => b.linhas[0].imdbId)).toEqual(['tt1', 'tt51', 'tt51']);
  expect(supabase.from).toHaveBeenCalledTimes(1);
  expect(atual.resumo?.importados).toBe(2);
});
