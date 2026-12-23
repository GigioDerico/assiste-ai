export const MAX_TEXTO = 1000;

export interface MensagemSala {
  id: string;
  userId: string;
  nome: string;
  avatarUrl: string | null;
  texto: string;
  enviadaEm: string;
  apagada: boolean;
  editada: boolean;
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
  editadas: ReadonlyMap<string, string>,
): MensagemSala[] {
  // O que veio do banco vence: a cópia ao vivo pode ser anterior a uma edição.
  const porId = new Map(novas.concat(historico).map((m) => [m.id, m]));
  return [...porId.values()]
    .map((m) => {
      if (apagadas.has(m.id)) {
        return { ...m, texto: '', apagada: true };
      }
      const texto = editadas.get(m.id);
      return texto === undefined ? m : { ...m, texto, editada: true };
    })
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
    editada: false,
  };
}

const PRAZO_EDICAO_MS = 15 * 60_000;

/** Mesma regra da função `editar_mensagem`; aqui só decide se o ícone aparece. */
export function podeEditar(
  mensagem: Pick<MensagemSala, 'userId' | 'enviadaEm' | 'apagada'>,
  userId: string | undefined,
  agoraMs: number,
): boolean {
  return (
    !mensagem.apagada &&
    mensagem.userId === userId &&
    agoraMs - Date.parse(mensagem.enviadaEm) <= PRAZO_EDICAO_MS
  );
}

type GrupoSeparavel = {
  criadoPor: string;
  aprovado: boolean;
  souMembro: boolean;
  ultimaEm: string | null;
};

/** Cada grupo cai em uma lista só; os meus, do mais movimentado para o mais quieto. */
export function separarGrupos<T extends GrupoSeparavel>(
  grupos: T[],
  userId: string | undefined,
  ehDiretor: boolean,
): { pendentes: T[]; meus: T[]; explorar: T[] } {
  const pendentes: T[] = [];
  const meus: T[] = [];
  const explorar: T[] = [];
  for (const g of grupos) {
    if (!g.aprovado) {
      if (ehDiretor) {
        pendentes.push(g);
      } else if (g.criadoPor === userId) {
        meus.push(g);
      }
    } else if (g.souMembro) {
      meus.push(g);
    } else {
      explorar.push(g);
    }
  }
  const quando = (g: T) => (g.ultimaEm ? Date.parse(g.ultimaEm) : 0);
  meus.sort((a, b) => quando(b) - quando(a));
  return { pendentes, meus, explorar };
}
