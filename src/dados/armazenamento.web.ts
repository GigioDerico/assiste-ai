function obterLocalStorage(): Storage | null {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }
  return window.localStorage;
}

/** Lê um valor em string armazenado no localStorage na web (seguro em SSR). */
export async function lerItem(chave: string): Promise<string | null> {
  const storage = obterLocalStorage();
  if (!storage) {
    return null;
  }
  return storage.getItem(chave);
}

/** Grava um valor em string no localStorage na web (seguro em SSR). */
export async function gravarItem(chave: string, valor: string): Promise<void> {
  const storage = obterLocalStorage();
  if (!storage) {
    return;
  }
  storage.setItem(chave, valor);
}

/** Remove o valor associado à chave no localStorage na web (seguro em SSR). */
export async function removerItem(chave: string): Promise<void> {
  const storage = obterLocalStorage();
  if (!storage) {
    return;
  }
  storage.removeItem(chave);
}
