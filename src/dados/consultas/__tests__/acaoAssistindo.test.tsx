import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useAcaoAssistindo } from '../acaoAssistindo';
import {
  buscarTemporadas,
  useAssistindoAgora,
  useMarcarAssistindo,
  usePararAssistindo,
} from '../assistindo';

jest.mock('../assistindo', () => ({
  buscarTemporadas: jest.fn(),
  useAssistindoAgora: jest.fn(),
  useMarcarAssistindo: jest.fn(),
  usePararAssistindo: jest.fn(),
}));

const marcar = jest.fn();
const parar = jest.fn();
const temporadas = [{ seasonNumber: 1, episodeCount: 8 }];
const filme = { mediaType: 'movie' as const, tmdbId: 2, title: 'Duna' };
const serie = { mediaType: 'tv' as const, tmdbId: 1, title: 'Dark' };

function lista(itens: unknown[]) {
  (useAssistindoAgora as jest.Mock).mockReturnValue({ itens });
}

describe('useAcaoAssistindo', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    marcar.mockResolvedValue(undefined);
    parar.mockResolvedValue(undefined);
    (useMarcarAssistindo as jest.Mock).mockReturnValue({ mutateAsync: marcar });
    (usePararAssistindo as jest.Mock).mockReturnValue({ mutateAsync: parar });
    (buscarTemporadas as jest.Mock).mockResolvedValue(temporadas);
    lista([]);
  });

  test('filme alterna com um toque', async () => {
    const { result, rerender } = await renderHook(() => useAcaoAssistindo());
    await act(async () => result.current.alternar(filme));
    expect(marcar).toHaveBeenCalledWith({ mediaType: 'movie', tmdbId: 2, ponto: null });

    lista([{ ...filme, ponto: null, temporadas: [] }]);
    await rerender(undefined);
    expect(result.current.estaAssistindo('movie', 2)).toBe(true);
    await act(async () => result.current.alternar(filme));
    expect(parar).toHaveBeenCalledWith({ mediaType: 'movie', tmdbId: 2 });
  });

  test('série abre a folha e busca as temporadas, sem gravar', async () => {
    const { result } = await renderHook(() => useAcaoAssistindo());
    await act(async () => result.current.alternar(serie));

    await waitFor(() =>
      expect(result.current.folha).toMatchObject({
        visivel: true,
        temporadas,
        carregando: false,
        atual: null,
      }),
    );
    expect(marcar).not.toHaveBeenCalled();

    await act(async () =>
      result.current.folha.aoConfirmar({ temporada: 1, episodio: 3 }),
    );
    expect(marcar).toHaveBeenCalledWith({
      mediaType: 'tv',
      tmdbId: 1,
      ponto: { temporada: 1, episodio: 3 },
    });
    expect(result.current.folha.visivel).toBe(false);
  });

  test('fica ocupado enquanto grava', async () => {
    (useMarcarAssistindo as jest.Mock).mockReturnValue({
      mutateAsync: marcar,
      isPending: true,
    });
    const { result } = await renderHook(() => useAcaoAssistindo());
    expect(result.current.ocupado).toBe(true);
    expect(result.current.folha.ocupado).toBe(true);
  });

  test('falha ao gravar mantém a folha com aviso', async () => {
    marcar.mockRejectedValueOnce(new Error('x'));
    const { result } = await renderHook(() => useAcaoAssistindo());
    await act(async () => result.current.alternar(filme));

    expect(result.current.folha).toMatchObject({
      visivel: true,
      somenteErro: true,
      erro: 'Não foi possível salvar agora.',
    });
  });
});
