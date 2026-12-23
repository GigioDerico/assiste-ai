import { AccessibilityInfo } from 'react-native';
import { act, renderHook } from '@testing-library/react-native';

import { useReduzirMovimento } from '../useReduzirMovimento';

type Ouvinte = (reduzir: boolean) => void;

/**
 * Imita o `AccessibilityInfo` do react-native-web, que guarda cada ouvinte em
 * `handlers[handler]`, ou seja, pela forma em texto da função.
 */
function espiarOuvintesComoNaWeb() {
  const registrados: { ouvinte: Ouvinte }[] = [];
  const porTexto: Record<string, { ouvinte: Ouvinte }> = {};
  const remover = jest.fn((ouvinte: Ouvinte) => {
    const posicao = registrados.indexOf(porTexto[String(ouvinte)]);
    if (posicao >= 0) {
      registrados.splice(posicao, 1);
    }
  });
  const adicionar = jest
    .spyOn(AccessibilityInfo, 'addEventListener')
    .mockImplementation((_evento, ouvinte) => {
      const registro = { ouvinte: ouvinte as Ouvinte };
      registrados.push(registro);
      porTexto[String(ouvinte)] = registro;
      return { remove: () => remover(registro.ouvinte) } as unknown as ReturnType<
        typeof AccessibilityInfo.addEventListener
      >;
    });
  const mudar = async (reduzir: boolean) => {
    await act(async () => registrados.forEach(({ ouvinte }) => ouvinte(reduzir)));
  };

  return { registrados, adicionar, remover, mudar };
}

describe('useReduzirMovimento', () => {
  beforeEach(() => {
    // O preset já entrega `addEventListener` como mock, que acumula chamadas entre testes.
    jest.clearAllMocks();
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('divide uma inscrição: quem fica ainda recebe mudanças e o último a sair a remove', async () => {
    const { registrados, adicionar, remover, mudar } = espiarOuvintesComoNaWeb();
    const primeiro = await renderHook(() => useReduzirMovimento());
    const segundo = await renderHook(() => useReduzirMovimento());

    expect(adicionar).toHaveBeenCalledTimes(1);

    await primeiro.unmount();
    await mudar(true);

    expect(segundo.result.current).toBe(true);
    expect(remover).not.toHaveBeenCalled();

    await segundo.unmount();

    expect(remover).toHaveBeenCalledTimes(1);
    expect(registrados).toHaveLength(0);
  });

  test('volta a se inscrever depois que todos saíram', async () => {
    const { adicionar, mudar } = espiarOuvintesComoNaWeb();
    await (await renderHook(() => useReduzirMovimento())).unmount();
    const novo = await renderHook(() => useReduzirMovimento());

    await mudar(true);

    expect(adicionar).toHaveBeenCalledTimes(2);
    expect(novo.result.current).toBe(true);
    await novo.unmount();
  });
});
