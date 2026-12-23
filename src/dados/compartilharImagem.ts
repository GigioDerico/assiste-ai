import type { ComponentRef, RefObject } from 'react';
import { PixelRatio, Platform, type View } from 'react-native';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';

export const ROTULO_COMPARTILHAR = 'Compartilhar';

/** Gera a imagem no formato de Story e abre o compartilhamento do aparelho. */
export async function compartilharImagem(
  alvo: RefObject<ComponentRef<typeof View> | null>,
) {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Compartilhamento indisponível neste aparelho.');
  }
  // No iOS a biblioteca lê o tamanho em pontos; no Android, em pixels.
  const escala = Platform.OS === 'ios' ? PixelRatio.get() : 1;
  const uri = await captureRef(alvo, {
    format: 'png',
    width: 1080 / escala,
    height: 1920 / escala,
    result: 'tmpfile',
    fileName: 'assistindo-agora',
  });
  await Sharing.shareAsync(uri.startsWith('file://') ? uri : `file://${uri}`, {
    mimeType: 'image/png',
    UTI: 'public.png',
  });
}
