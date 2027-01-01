import type { ComponentRef, RefObject } from 'react';
import { PixelRatio, Platform, type View } from 'react-native';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';

export const ROTULO_COMPARTILHAR = 'Compartilhar';

export type AlturaCartaoReprise = 1920 | 1350;

export type ResultadoCompartilhamentoArquivo = 'enviou' | 'cancelou' | 'baixou';

export interface ImagemPreparadaReprise {
  nomeArquivo: string;
  altura: AlturaCartaoReprise;
  uri?: string;
  arquivo?: File;
}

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

/** Captura o cartão da Reprise (1080×1920 Story ou 1080×1350 Feed) antes do toque. */
export async function prepararImagemReprise(
  alvo: RefObject<ComponentRef<typeof View> | null>,
  altura: AlturaCartaoReprise,
  nomeArquivo = 'reprise-assiste-ai.png',
): Promise<ImagemPreparadaReprise> {
  const escala = Platform.OS === 'ios' ? PixelRatio.get() : 1;
  const baseNome = nomeArquivo.replace(/\.png$/i, '');
  const uri = await captureRef(alvo, {
    format: 'png',
    width: 1080 / escala,
    height: altura / escala,
    result: 'tmpfile',
    fileName: baseNome,
  });
  return {
    nomeArquivo,
    altura,
    uri: uri.startsWith('file://') ? uri : `file://${uri}`,
  };
}

/** Envia a imagem preparada para a folha de compartilhamento do aparelho. */
export async function compartilharArquivoReprise(
  preparada: ImagemPreparadaReprise,
): Promise<ResultadoCompartilhamentoArquivo> {
  if (!preparada.uri || !(await Sharing.isAvailableAsync())) {
    throw new Error('Compartilhamento indisponível neste aparelho.');
  }
  await Sharing.shareAsync(preparada.uri, {
    mimeType: 'image/png',
    UTI: 'public.png',
  });
  return 'enviou';
}

/** No app nativo, salvar passa pela mesma folha do sistema. */
export async function baixarArquivoReprise(
  preparada: ImagemPreparadaReprise,
): Promise<void> {
  await compartilharArquivoReprise(preparada);
}
