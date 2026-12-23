import type { LinkPreparado } from './abrirLink';

/**
 * O navegador só deixa abrir aba durante o toque: ela abre vazia agora
 * e recebe o endereço quando ele estiver pronto.
 */
export function prepararLink(): LinkPreparado {
  const janela = window.open('', '_blank');

  return {
    abrir: async (url) => {
      if (!janela || janela.closed) {
        return false;
      }
      janela.opener = null;
      janela.location.href = url;
      return true;
    },
    cancelar: () => janela?.close(),
  };
}
