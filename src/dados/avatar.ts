import { Platform } from 'react-native';

import { supabase } from './supabase';

const BUCKET_AVATARES = 'avatars';
const TAMANHO_MAXIMO_BYTES = 2 * 1024 * 1024;
const EXTENSOES_SUPORTADAS = ['jpg', 'jpeg', 'png', 'webp'] as const;

type ExtensaoAvatar = (typeof EXTENSOES_SUPORTADAS)[number];

const MIME_POR_EXTENSAO: Record<ExtensaoAvatar, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

/** Nome que a pessoa e a turma veem: o salvo ou Cinéfilo, nunca o e-mail. */
export function nomeDoSocio(displayName: string | null | undefined): string {
  return displayName?.trim() || 'Cinéfilo';
}

/** Nome na lista da Cabine: sem nome salvo, usa o e-mail, que o Diretor já vê ao lado. */
export function derivarNomeUsuario(
  displayName: string | null | undefined,
  email: string | null | undefined,
): string {
  const nomeLimpo = displayName?.trim();
  if (nomeLimpo) {
    return nomeLimpo;
  }

  const local = email?.split('@')[0]?.trim();
  if (!local) {
    return 'Cinéfilo';
  }

  const palavras = local
    .split(/[._-]+/)
    .map((parte) => parte.trim())
    .filter(Boolean);

  if (palavras.length === 0) {
    return 'Cinéfilo';
  }

  return palavras
    .map((parte) => parte.charAt(0).toUpperCase() + parte.slice(1))
    .join(' ');
}

/** Retorna a letra inicial em maiúsculo para exibição no avatar circular. */
export function obterInicialUsuario(nome: string): string {
  const limpo = nome.trim();
  if (!limpo) {
    return 'A';
  }
  return limpo.charAt(0).toUpperCase();
}

function resolverExtensao(
  mimeType: string | null | undefined,
  nomeArquivo?: string | null,
): ExtensaoAvatar {
  const mime = mimeType?.toLowerCase().trim() ?? '';
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  if (mime === 'image/jpeg' || mime === 'image/jpg') return 'jpg';

  const ext = nomeArquivo?.split('.').pop()?.toLowerCase().trim();
  if (ext === 'png' || ext === 'webp' || ext === 'jpeg' || ext === 'jpg') {
    return ext;
  }
  return 'jpg';
}

function selecionarArquivoWeb(): Promise<File | null> {
  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined') {
      reject(new Error('Seletor de arquivos indisponível neste ambiente.'));
      return;
    }

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/jpeg,image/png,image/webp';
    input.style.display = 'none';

    let finalizado = false;
    const limpar = () => {
      input.remove();
      window.removeEventListener('focus', aoFocarJanela);
    };

    const aoFocarJanela = () => {
      setTimeout(() => {
        if (!finalizado && (!input.files || input.files.length === 0)) {
          finalizado = true;
          limpar();
          resolve(null);
        }
      }, 350);
    };

    input.onchange = () => {
      if (finalizado) return;
      finalizado = true;
      const arquivo = input.files?.[0] ?? null;
      limpar();
      resolve(arquivo);
    };

    window.addEventListener('focus', aoFocarJanela, { once: true });
    document.body.appendChild(input);
    input.click();
  });
}

async function enviarBytesAvatar(
  userId: string,
  ext: ExtensaoAvatar,
  conteudo: File | ArrayBuffer,
  contentType: string,
): Promise<string> {
  const caminho = `${userId}/avatar.${ext}`;
  const { error } = await supabase.storage
    .from(BUCKET_AVATARES)
    .upload(caminho, conteudo, {
      upsert: true,
      contentType,
    });

  if (error) {
    throw error;
  }

  const { data } = supabase.storage.from(BUCKET_AVATARES).getPublicUrl(caminho);
  const separador = data.publicUrl.includes('?') ? '&' : '?';
  return `${data.publicUrl}${separador}v=${Date.now()}`;
}

/** Abre o seletor de imagem (Web ou galeria nativa) e envia o avatar para o bucket `avatars`. */
export async function escolherEEnviarAvatar(userId: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    const arquivo = await selecionarArquivoWeb();
    if (!arquivo) {
      return null;
    }

    if (arquivo.size > TAMANHO_MAXIMO_BYTES) {
      throw new Error('A foto deve ter no máximo 2 MB.');
    }

    const ext = resolverExtensao(arquivo.type, arquivo.name);
    const contentType = MIME_POR_EXTENSAO[ext];
    return enviarBytesAvatar(userId, ext, arquivo, contentType);
  }

  const ImagePicker = await import('expo-image-picker');
  const permissao = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permissao.granted) {
    throw new Error('Permita o acesso às suas fotos para escolher um avatar.');
  }

  const resultado = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  });

  if (resultado.canceled || !resultado.assets?.[0]) {
    return null;
  }

  const asset = resultado.assets[0];
  if (typeof asset.fileSize === 'number' && asset.fileSize > TAMANHO_MAXIMO_BYTES) {
    throw new Error('A foto deve ter no máximo 2 MB.');
  }

  const resposta = await fetch(asset.uri);
  const buffer = await resposta.arrayBuffer();
  if (buffer.byteLength > TAMANHO_MAXIMO_BYTES) {
    throw new Error('A foto deve ter no máximo 2 MB.');
  }

  const ext = resolverExtensao(asset.mimeType, asset.fileName ?? asset.uri);
  const contentType = MIME_POR_EXTENSAO[ext];
  return enviarBytesAvatar(userId, ext, buffer, contentType);
}

/** Remove possíveis arquivos de avatar do usuário no bucket `avatars`. */
export async function removerAvatarStorage(userId: string): Promise<void> {
  const caminhos = EXTENSOES_SUPORTADAS.map((ext) => `${userId}/avatar.${ext}`);
  await supabase.storage.from(BUCKET_AVATARES).remove(caminhos);
}
