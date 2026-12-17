import { Platform } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { Json } from '../../tipos/database';
import { useSession } from '../sessao';
import { supabase } from '../supabase';

export type StatusReporte = 'novo' | 'em_analise' | 'resolvido';

export interface ReporteBeta {
  id: number;
  userId: string;
  screen: string;
  description: string;
  errorCode: string | null;
  screenshotPath: string | null;
  deviceInfo: Record<string, unknown>;
  status: StatusReporte;
  createdAt: string;
  resolvedAt: string | null;
}

export interface PrintSelecionado {
  nomeArquivo: string;
  extensao: 'png' | 'jpg' | 'webp';
  contentType: string;
  conteudo: File | ArrayBuffer;
  tamanhoBytes: number;
}

const BUCKET_REPORTES = 'reportes';
const LIMITE_PRINT_BYTES = 5 * 1024 * 1024;
const VERSAO_APP_BETA = 'V1 Beta';

function resolverExtensaoPrint(
  mimeType: string | null | undefined,
  nomeArquivo?: string | null,
): { extensao: 'png' | 'jpg' | 'webp'; contentType: string } {
  const mime = mimeType?.toLowerCase().trim() ?? '';
  if (mime === 'image/png') {
    return { extensao: 'png', contentType: 'image/png' };
  }
  if (mime === 'image/webp') {
    return { extensao: 'webp', contentType: 'image/webp' };
  }
  if (mime === 'image/jpeg' || mime === 'image/jpg') {
    return { extensao: 'jpg', contentType: 'image/jpeg' };
  }

  const ext = nomeArquivo?.split('.').pop()?.toLowerCase().trim();
  if (ext === 'png') return { extensao: 'png', contentType: 'image/png' };
  if (ext === 'webp') return { extensao: 'webp', contentType: 'image/webp' };
  return { extensao: 'jpg', contentType: 'image/jpeg' };
}

function selecionarPrintWeb(): Promise<File | null> {
  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined') {
      reject(new Error('Seletor de arquivos indisponível neste ambiente.'));
      return;
    }

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg,image/webp';
    input.style.display = 'none';

    let finalizado = false;
    const limpar = () => {
      input.remove();
      window.removeEventListener('focus', aoFocar);
    };

    const aoFocar = () => {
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

    window.addEventListener('focus', aoFocar, { once: true });
    document.body.appendChild(input);
    input.click();
  });
}

/** Abre o seletor de imagem (Web ou galeria nativa) validando o limite de 5 MB para anexo de reporte. */
export async function escolherPrintReporte(): Promise<PrintSelecionado | null> {
  if (Platform.OS === 'web') {
    const arquivo = await selecionarPrintWeb();
    if (!arquivo) {
      return null;
    }
    if (arquivo.size > LIMITE_PRINT_BYTES) {
      throw new Error('O print deve ter no máximo 5 MB.');
    }
    const { extensao, contentType } = resolverExtensaoPrint(arquivo.type, arquivo.name);
    return {
      nomeArquivo: arquivo.name || `print.${extensao}`,
      extensao,
      contentType,
      conteudo: arquivo,
      tamanhoBytes: arquivo.size,
    };
  }

  const ImagePicker = await import('expo-image-picker');
  const permissao = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permissao.granted) {
    throw new Error('Permita o acesso às suas fotos para anexar um print.');
  }

  const resultado = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 0.85,
  });

  if (resultado.canceled || !resultado.assets?.[0]) {
    return null;
  }

  const asset = resultado.assets[0];
  if (typeof asset.fileSize === 'number' && asset.fileSize > LIMITE_PRINT_BYTES) {
    throw new Error('O print deve ter no máximo 5 MB.');
  }

  const resposta = await fetch(asset.uri);
  const buffer = await resposta.arrayBuffer();
  if (buffer.byteLength > LIMITE_PRINT_BYTES) {
    throw new Error('O print deve ter no máximo 5 MB.');
  }

  const { extensao, contentType } = resolverExtensaoPrint(
    asset.mimeType,
    asset.fileName ?? asset.uri,
  );
  return {
    nomeArquivo: asset.fileName ?? `print.${extensao}`,
    extensao,
    contentType,
    conteudo: buffer,
    tamanhoBytes: buffer.byteLength,
  };
}

/** Coleta metadados técnicos do aparelho e do app sem incluir senha, token ou e-mail. */
export function coletarDadosAparelho(params: {
  temaId: string;
  largura: number;
  altura: number;
  codigoErro?: string | null;
}): Record<string, unknown> {
  const navegador =
    Platform.OS === 'web' && typeof navigator !== 'undefined'
      ? navigator.userAgent
      : `${Platform.OS} ${String(Platform.Version ?? '')}`.trim();

  return {
    versao: VERSAO_APP_BETA,
    plataforma: navegador || Platform.OS,
    tela: `${Math.round(params.largura)}x${Math.round(params.altura)}`,
    tema: params.temaId,
    dataHora: new Date().toISOString(),
    ultimoErro: params.codigoErro?.trim() || null,
  };
}

function normalizarStatusReporte(valor: unknown): StatusReporte {
  if (valor === 'em_analise' || valor === 'resolvido') {
    return valor;
  }
  return 'novo';
}

/** Envia um reporte de bug do beta (com upload opcional de print em `reportes`) para `bug_reports`. */
export function useEnviarReporte() {
  const { sessao } = useSession();
  const queryClient = useQueryClient();

  return useMutation<
    { id: number },
    Error,
    {
      screen: string;
      description: string;
      errorCode?: string | null;
      print?: PrintSelecionado | null;
      deviceInfo: Record<string, unknown>;
    }
  >({
    mutationFn: async (entrada) => {
      const userId = sessao?.user?.id;
      if (!userId) {
        throw new Error('Entre na sua conta para enviar um reporte.');
      }

      const descricaoLimpa = entrada.description.trim();
      if (descricaoLimpa.length < 10) {
        throw new Error('Descreva o problema com pelo menos 10 caracteres.');
      }

      let screenshotPath: string | null = null;
      if (entrada.print) {
        if (entrada.print.tamanhoBytes > LIMITE_PRINT_BYTES) {
          throw new Error('O print deve ter no máximo 5 MB.');
        }
        const caminho = `${userId}/${Date.now()}.${entrada.print.extensao}`;
        const { error: erroUpload } = await supabase.storage
          .from(BUCKET_REPORTES)
          .upload(caminho, entrada.print.conteudo, {
            upsert: false,
            contentType: entrada.print.contentType,
          });
        if (erroUpload) {
          throw erroUpload;
        }
        screenshotPath = caminho;
      }

      const { data, error } = await supabase
        .from('bug_reports')
        .insert({
          user_id: userId,
          screen: entrada.screen.trim() || 'Geral',
          description: descricaoLimpa,
          error_code: entrada.errorCode?.trim() || null,
          screenshot_path: screenshotPath,
          device_info: entrada.deviceInfo as NonNullable<Json>,
          status: 'novo',
        })
        .select('id')
        .single();

      if (error || !data) {
        throw error ?? new Error('Não foi possível registrar seu reporte.');
      }

      return { id: Number(data.id) };
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['reportes-beta'] });
    },
  });
}

/** Lista todos os reportes do beta ordenados do mais recente para o mais antigo (uso do Diretor na Cabine). */
export function useReportesBeta(habilitado: boolean) {
  const { sessao } = useSession();
  const userId = sessao?.user?.id;

  return useQuery<ReporteBeta[]>({
    queryKey: ['reportes-beta', userId],
    enabled: Boolean(userId && habilitado),
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bug_reports')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        throw error;
      }

      return (data ?? []).map((row) => ({
        id: Number(row.id),
        userId: String(row.user_id),
        screen: String(row.screen),
        description: String(row.description),
        errorCode: row.error_code ?? null,
        screenshotPath: row.screenshot_path ?? null,
        deviceInfo:
          row.device_info &&
          typeof row.device_info === 'object' &&
          !Array.isArray(row.device_info)
            ? (row.device_info as Record<string, unknown>)
            : {},
        status: normalizarStatusReporte(row.status),
        createdAt: String(row.created_at),
        resolvedAt: row.resolved_at ?? null,
      }));
    },
  });
}

/** Atualiza o status de um reporte do beta (`novo`, `em_analise` ou `resolvido`) na Cabine de Projeção. */
export function useAtualizarStatusReporte() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, { id: number; status: StatusReporte }>({
    mutationFn: async ({ id, status }) => {
      const { error } = await supabase
        .from('bug_reports')
        .update({
          status,
          resolved_at: status === 'resolvido' ? new Date().toISOString() : null,
        })
        .eq('id', id);

      if (error) {
        throw error;
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['reportes-beta'] });
    },
  });
}
