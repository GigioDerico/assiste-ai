import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import type {
  AlturaCartaoReprise,
  ImagemPreparadaReprise,
  ResultadoCompartilhamentoArquivo,
} from './compartilharImagem';

export type {
  AlturaCartaoReprise,
  ImagemPreparadaReprise,
  ResultadoCompartilhamentoArquivo,
};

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

function dispararDownload(arquivo: File) {
  const url = URL.createObjectURL(arquivo);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = arquivo.name;
    link.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

/**
 * Gera o `File` PNG da Reprise ao abrir/atualizar a prévia (antes do toque),
 * para que o navegador aceite `navigator.share` dentro do gesto do usuário.
 */
export async function prepararImagemReprise(
  alvo: RefObject<ComponentRef<typeof View> | null>,
  altura: AlturaCartaoReprise,
  nomeArquivo = 'reprise-assiste-ai.png',
): Promise<ImagemPreparadaReprise> {
  const uri = await captureRef(alvo, {
    format: 'png',
    width: 1080,
    height: altura,
    result: 'data-uri',
  });
  const resposta = await fetch(uri);
  const blob = await resposta.blob();
  const arquivo = new File([blob], nomeArquivo, { type: 'image/png' });
  return {
    nomeArquivo,
    altura,
    arquivo,
  };
}

/** Envia o PNG para a folha do celular (`navigator.share`); se indisponível, baixa como reserva. */
export async function compartilharArquivoReprise(
  preparada: ImagemPreparadaReprise,
): Promise<ResultadoCompartilhamentoArquivo> {
  const arquivo = preparada.arquivo;
  if (!arquivo) {
    throw new Error('Imagem ainda não preparada.');
  }

  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  if (nav?.canShare?.({ files: [arquivo] }) && typeof nav.share === 'function') {
    try {
      await nav.share({ files: [arquivo] });
      return 'enviou';
    } catch (erro) {
      if ((erro as { name?: string })?.name === 'AbortError') {
        return 'cancelou';
      }
    }
  }

  dispararDownload(arquivo);
  return 'baixou';
}

/** Baixa o PNG diretamente como opção de reserva. */
export async function baixarArquivoReprise(
  preparada: ImagemPreparadaReprise,
): Promise<void> {
  if (!preparada.arquivo) {
    throw new Error('Imagem ainda não preparada.');
  }
  dispararDownload(preparada.arquivo);
}
