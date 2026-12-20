/* eslint-disable import/no-duplicates -- importa de propósito as versões nativa e .web do mesmo módulo */
import { lerItem, gravarItem, removerItem } from '../armazenamento';
import {
  lerItem as lerItemWeb,
  gravarItem as gravarItemWeb,
  removerItem as removerItemWeb,
} from '../armazenamento.web';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('armazenamento (nativo)', () => {
  const originalWindow = globalThis.window;

  afterEach(() => {
    Object.defineProperty(globalThis, 'window', {
      value: originalWindow,
      configurable: true,
      writable: true,
    });
  });

  test('grava, lê e remove item sem depender de window', async () => {
    Object.defineProperty(globalThis, 'window', {
      value: undefined,
      configurable: true,
      writable: true,
    });

    await gravarItem('assisteai.teste', 'neutro');
    expect(await lerItem('assisteai.teste')).toBe('neutro');
    await removerItem('assisteai.teste');
    expect(await lerItem('assisteai.teste')).toBeNull();
  });
});

describe('armazenamento.web', () => {
  const originalWindow = globalThis.window;

  afterEach(() => {
    Object.defineProperty(globalThis, 'window', {
      value: originalWindow,
      configurable: true,
      writable: true,
    });
  });

  test('retorna null e não lança erro quando window é undefined (SSR)', async () => {
    Object.defineProperty(globalThis, 'window', {
      value: undefined,
      configurable: true,
      writable: true,
    });

    await expect(gravarItemWeb('assisteai.teste', 'neutro')).resolves.toBeUndefined();
    expect(await lerItemWeb('assisteai.teste')).toBeNull();
    await expect(removerItemWeb('assisteai.teste')).resolves.toBeUndefined();
  });

  test('grava, lê e remove item usando localStorage quando window está definido', async () => {
    const store = new Map<string, string>();
    const localStorageMock = {
      getItem: jest.fn((chave: string) => store.get(chave) ?? null),
      setItem: jest.fn((chave: string, valor: string) => {
        store.set(chave, valor);
      }),
      removeItem: jest.fn((chave: string) => {
        store.delete(chave);
      }),
    };

    Object.defineProperty(globalThis, 'window', {
      value: { localStorage: localStorageMock },
      configurable: true,
      writable: true,
    });

    await gravarItemWeb('assisteai.teste', 'neutro');
    expect(localStorageMock.setItem).toHaveBeenCalledWith('assisteai.teste', 'neutro');
    expect(await lerItemWeb('assisteai.teste')).toBe('neutro');
    expect(localStorageMock.getItem).toHaveBeenCalledWith('assisteai.teste');

    await removerItemWeb('assisteai.teste');
    expect(localStorageMock.removeItem).toHaveBeenCalledWith('assisteai.teste');
    expect(await lerItemWeb('assisteai.teste')).toBeNull();
  });
});
