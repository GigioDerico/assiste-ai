import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';

import { useAcoesCardTitulo, type ItemAcaoCard } from '../acoesCard';

const mockMapaEstados = new Map<string, { assistido?: boolean; naLista?: boolean }>();
const mockMarcar = jest.fn();
const mockDesmarcar = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('../../supabase', () => ({
  supabase: {
    functions: { invoke: jest.fn(() => Promise.resolve({ error: null })) },
  },
}));

jest.mock('../avaliacoes', () => ({
  useMarcarAssistido: () => ({ mutateAsync: mockMarcar, isPending: false }),
  useDesmarcarAssistido: () => ({ mutateAsync: mockDesmarcar, isPending: false }),
  useToggleQueroAssistir: () => ({ mutateAsync: jest.fn(), isPending: false }),
}));

jest.mock('../acaoAssistindo', () => ({
  useAcaoAssistindo: () => ({
    estaAssistindo: () => false,
    alternar: jest.fn(),
    folha: { visivel: false },
  }),
}));

jest.mock('../listas', () => ({
  useEstadoTitulosUsuario: () => ({ mapaEstados: mockMapaEstados }),
}));

jest.mock('../selos', () => ({
  useMeusSelos: () => ({ temSelo: () => false }),
  useToggleSelo: () => ({ mutateAsync: jest.fn(), isPending: false }),
}));

const filme: ItemAcaoCard = {
  mediaType: 'movie',
  tmdbId: 1,
  title: 'Filme',
  year: 2026,
  posterPath: null,
};
const outro: ItemAcaoCard = { ...filme, tmdbId: 2 };

const clientesCriados: QueryClient[] = [];

async function montar() {
  const qc = new QueryClient({ defaultOptions: { queries: { gcTime: 0 } } });
  clientesCriados.push(qc);
  const { result } = await renderHook(() => useAcoesCardTitulo(), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    ),
  });
  const card = (item = filme) => result.current.construirAcoesCard(item);
  const alternar = () =>
    act(async () => {
      await card().onAlternarAssistido();
    });
  const fechar = () => act(async () => result.current.fecharClassificar());
  return { result, card, alternar, fechar };
}

describe('useAcoesCardTitulo: animação do carimbo', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockMapaEstados.clear();
    mockMarcar.mockImplementation(async () => {
      mockMapaEstados.set('movie:1', { assistido: true });
    });
    mockDesmarcar.mockImplementation(async () => {
      mockMapaEstados.delete('movie:1');
    });
  });

  afterEach(() => {
    for (const qc of clientesCriados) {
      qc.clear();
    }
    clientesCriados.length = 0;
  });

  test('título já assistido na primeira carga não anima', async () => {
    mockMapaEstados.set('movie:1', { assistido: true });
    const { card } = await montar();

    expect(card().acabouDeMarcar).toBe(false);
  });

  test('marcar só anima depois de fechar o popup, até o fim da animação', async () => {
    const { card, alternar, fechar } = await montar();

    await alternar();
    expect(card().acabouDeMarcar).toBe(false);

    await fechar();
    expect(card().acabouDeMarcar).toBe(true);
    expect(card(outro).acabouDeMarcar).toBe(false);

    await act(async () => card().onFimAnimacao?.());
    expect(card().acabouDeMarcar).toBe(false);
  });

  test('fechar o popup de novo não repete a animação', async () => {
    const { result, card, alternar } = await montar();
    await alternar();
    // Mesma referência nas duas chamadas, como no salvar que termina após o voltar.
    const fecharAntigo = result.current.fecharClassificar;
    await act(async () => fecharAntigo());
    await act(async () => card().onFimAnimacao?.());

    await act(async () => fecharAntigo());

    expect(card().acabouDeMarcar).toBe(false);
  });

  test('marca que nenhum card consome expira', async () => {
    jest.useFakeTimers();
    try {
      const { card, alternar, fechar } = await montar();
      await alternar();
      await fechar();
      expect(card().acabouDeMarcar).toBe(true);

      await act(async () => {
        jest.advanceTimersByTime(1000);
      });

      expect(card().acabouDeMarcar).toBe(false);
    } finally {
      jest.useRealTimers();
    }
  });

  test('falha ao marcar não anima', async () => {
    mockMarcar.mockRejectedValue(new Error('sem rede'));
    const { card, fechar } = await montar();

    await act(async () => {
      await expect(card().onAlternarAssistido()).rejects.toThrow('sem rede');
    });
    await fechar();

    expect(card().acabouDeMarcar).toBe(false);
  });

  test('desmarcar apaga a marca pendente', async () => {
    const { card, alternar, fechar } = await montar();
    await alternar();
    await fechar();

    await alternar();

    expect(card().acabouDeMarcar).toBe(false);
  });
});
