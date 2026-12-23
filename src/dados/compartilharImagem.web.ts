import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

export const ROTULO_COMPARTILHAR = 'Baixar imagem';

/** O navegador não compartilha arquivo local: baixa o PNG. */
export async function compartilharImagem(
  alvo: RefObject<ComponentRef<typeof View> | null>,
) {
  const uri = await captureRef(alvo, {
    format: 'png',
    width: 1080,
    height: 1920,
    result: 'data-uri',
  });
  const link = document.createElement('a');
  link.href = uri;
  link.download = 'assistindo-agora.png';
  link.click();
}
