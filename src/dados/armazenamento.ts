import AsyncStorage from '@react-native-async-storage/async-storage';

/** Lê um valor em string armazenado pela chave informada. */
export async function lerItem(chave: string): Promise<string | null> {
  return AsyncStorage.getItem(chave);
}

/** Grava um valor em string associado à chave informada. */
export async function gravarItem(chave: string, valor: string): Promise<void> {
  await AsyncStorage.setItem(chave, valor);
}

/** Remove o valor associado à chave informada. */
export async function removerItem(chave: string): Promise<void> {
  await AsyncStorage.removeItem(chave);
}
