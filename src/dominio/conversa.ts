export const MAX_TEXTO = 1000;

export interface MensagemSala {
  id: string;
  userId: string;
  nome: string;
  avatarUrl: string | null;
  texto: string;
  enviadaEm: string;
  apagada: boolean;
}

export function validarNomeGrupo(nome: string): string | null {
  const tamanho = nome.trim().length;
  return tamanho < 3 || tamanho > 60 ? 'O nome precisa ter de 3 a 60 caracteres.' : null;
}

/** Histórico e novas numa lista só, da mais antiga para a mais nova. */
export function juntarMensagens(
  historico: MensagemSala[],
  novas: MensagemSala[],
  apagadas: ReadonlySet<string>,
): MensagemSala[] {
  const porId = new Map(historico.concat(novas).map((m) => [m.id, m]));
  return [...porId.values()]
    .map((m) => (apagadas.has(m.id) ? { ...m, texto: '', apagada: true } : m))
    .sort((a, b) => Date.parse(a.enviadaEm) - Date.parse(b.enviadaEm));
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
    apagada: false,
  };
}
