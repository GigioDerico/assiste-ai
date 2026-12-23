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
  return tamanho < 3 || tamanho > 40 ? 'O nome precisa ter de 3 a 40 caracteres.' : null;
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

/** Meus grupos, os para explorar e os meus pedidos esperando o Diretor. */
export function separarGrupos<T extends GrupoSeparavel>(
  grupos: T[],
  userId: string | undefined,
): { pendentes: T[]; meus: T[]; explorar: T[] } {
  const pendentes = grupos.filter((g) => !g.aprovado && g.criadoPor === userId);
  const meus = grupos.filter((g) => g.aprovado && g.souMembro);
  const explorar = grupos.filter((g) => g.aprovado && !g.souMembro);
  const quando = (g: T) => (g.ultimaEm ? Date.parse(g.ultimaEm) : 0);
  meus.sort((a, b) => quando(b) - quando(a));
  return { pendentes, meus, explorar };
}

const PALAVRAS_SEM_INICIAL = new Set(['a', 'o', 'e', 'de', 'da', 'do', 'das', 'dos']);

export function iniciaisDoGrupo(nome: string): string {
  const palavras = nome
    .split(/\s+/)
    .filter((p) => p && !PALAVRAS_SEM_INICIAL.has(p.toLowerCase()));
  const letras =
    palavras.length > 1 ? palavras[0][0] + palavras[1][0] : (palavras[0] ?? nome);
  return letras.slice(0, 2).toUpperCase();
}

const DIAS = ['dom.', 'seg.', 'ter.', 'qua.', 'qui.', 'sex.', 'sáb.'];
const MESES = 'jan. fev. mar. abr. mai. jun. jul. ago. set. out. nov. dez.'.split(' ');

/** Coluna da direita da lista: 21:40, ontem, seg. ou 10 de dez. */
export function horaDaLista(iso: string, agora: Date): string {
  const data = new Date(iso);
  const meiaNoite = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dias = Math.round((meiaNoite(agora) - meiaNoite(data)) / 86_400_000);
  if (dias <= 0) {
    const dois = (n: number) => String(n).padStart(2, '0');
    return `${dois(data.getHours())}:${dois(data.getMinutes())}`;
  }
  if (dias === 1) {
    return 'ontem';
  }
  return dias < 7
    ? DIAS[data.getDay()]
    : `${data.getDate()} de ${MESES[data.getMonth()]}`;
}
