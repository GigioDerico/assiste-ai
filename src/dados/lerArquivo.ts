import { File } from 'expo-file-system';
import type { DocumentPickerAsset } from 'expo-document-picker';

/** Texto do arquivo escolhido; nada sobe para o servidor. */
export function lerArquivo(arquivo: DocumentPickerAsset): Promise<string> {
  return new File(arquivo.uri).text();
}
