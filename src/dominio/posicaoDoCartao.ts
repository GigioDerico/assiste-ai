export interface Janela {
  largura: number;
  altura: number;
}

export interface Retangulo {
  x: number;
  y: number;
  largura: number;
  altura: number;
}

/** Espaço entre a seção e a borda do destaque. */
const FOLGA = 8;
/** Espaço entre o destaque e o cartão, e entre o cartão e a borda da tela. */
const MARGEM = 12;
const LARGURA_MAXIMA = 460;

const limitar = (valor: number, minimo: number, maximo: number) =>
  Math.max(minimo, Math.min(maximo, valor));

/** Onde ficam o destaque e o cartão: embaixo, em cima ou, sem destaque, no centro. */
export function posicionarCartao(
  janela: Janela,
  alvo: Retangulo | null,
  alturaCartao: number,
): {
  destaque: Retangulo | null;
  cartao: { left: number; top: number; largura: number };
} {
  const largura = Math.min(LARGURA_MAXIMA, janela.largura - 2 * MARGEM);
  const ultimoTopo = Math.max(MARGEM, janela.altura - MARGEM - alturaCartao);
  const centro = {
    destaque: null,
    cartao: {
      left: (janela.largura - largura) / 2,
      top: Math.max(MARGEM, (janela.altura - alturaCartao) / 2),
      largura,
    },
  };
  if (!alvo) {
    return centro;
  }

  const x = limitar(alvo.x - FOLGA, 0, janela.largura);
  const y = limitar(alvo.y - FOLGA, 0, janela.altura);
  const direita = limitar(alvo.x + alvo.largura + FOLGA, 0, janela.largura);
  const base = limitar(alvo.y + alvo.altura + FOLGA, 0, janela.altura);
  const visivel =
    alvo.y < janela.altura && alvo.y + alvo.altura > 0 && alvo.largura > 0 && direita > x;
  if (!visivel) {
    return centro;
  }

  const left = limitar(x, MARGEM, janela.largura - MARGEM - largura);
  const embaixo = base + MARGEM;
  const emCima = y - MARGEM - alturaCartao;
  if (embaixo > ultimoTopo && emCima >= MARGEM) {
    return {
      destaque: { x, y, largura: direita - x, altura: base - y },
      cartao: { left, top: emCima, largura },
    };
  }

  // Alto demais para os dois: o destaque perde a ponta de baixo.
  const top = Math.min(embaixo, ultimoTopo);
  const altura = Math.min(base, top - MARGEM) - y;
  if (altura <= 0) {
    return centro;
  }
  return {
    destaque: { x, y, largura: direita - x, altura },
    cartao: { left, top, largura },
  };
}

/** Novo deslocamento da lista para caber destaque e cartão; `null` se não precisa rolar. */
export function calcularRolagem(
  janela: Janela,
  alvo: Retangulo,
  alturaCartao: number,
  lista: { y: number; deslocamento: number },
): number | null {
  const cabe =
    alvo.y - FOLGA >= lista.y &&
    alvo.y + alvo.altura + FOLGA + MARGEM + alturaCartao + MARGEM <= janela.altura;
  if (cabe) {
    return null;
  }
  const novo = Math.max(0, alvo.y - lista.y + lista.deslocamento - 2 * FOLGA);
  return Math.abs(novo - lista.deslocamento) < 2 ? null : novo;
}
