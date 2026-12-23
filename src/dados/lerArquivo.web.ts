import type { DocumentPickerAsset } from 'expo-document-picker';

/** Na web o seletor entrega o `File` do navegador. */
export async function lerArquivo(arquivo: DocumentPickerAsset): Promise<string> {
  return arquivo.file ? arquivo.file.text() : (await fetch(arquivo.uri)).text();
}
