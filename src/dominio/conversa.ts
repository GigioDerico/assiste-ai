export const MAX_TEXTO = 1000;
const MAX_POR_MINUTO = 10;

export interface MensagemSala {
  id: string;
  userId: string;
  nome: string;
  avatarUrl: string | null;
  texto: string;
  enviadaEm: string;
}

export function validarNomeGrupo(nome: string): string | null {
  const tamanho = nome.trim().length;
  return tamanho < 3 || tamanho > 60 ? 'O nome precisa ter de 3 a 60 caracteres.' : null;
}

/** Só no app: sem mensagem no banco, o servidor não tem o que contar. */
export function podeEnviar(enviosMs: number[], agoraMs: number): boolean {
  return enviosMs.filter((t) => agoraMs - t < 60_000).length < MAX_POR_MINUTO;
}

/** O que chega pelo canal vem de outro aparelho: confere antes de mostrar. */
export function lerMensagem(payload: unknown): MensagemSala | null {
  if (!payload || typeof payload !== 'object') {
    return null;
  }
  const { id, userId, nome, avatarUrl, texto, enviadaEm } = payload as MensagemSala;
  const ehTexto = [id, userId, nome, texto, enviadaEm].every(
    (v) => typeof v === 'string',
  );
  if (!ehTexto || !texto.trim() || texto.length > MAX_TEXTO) {
    return null;
  }
  return {
    id,
    userId,
    nome: nome.slice(0, 80),
    avatarUrl: typeof avatarUrl === 'string' ? avatarUrl : null,
    texto,
    enviadaEm,
  };
}
