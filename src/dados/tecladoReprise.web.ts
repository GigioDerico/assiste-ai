import type { AcoesTecladoReprise } from './tecladoReprise';

/** Escuta setas, Esc e Espaço na web enquanto a Reprise está aberta. */
export function ouvirTecladoReprise(acoes: AcoesTecladoReprise): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  function aoPressionar(evento: KeyboardEvent) {
    if (evento.key === 'ArrowRight') {
      evento.preventDefault();
      acoes.aoAvancar();
    } else if (evento.key === 'ArrowLeft') {
      evento.preventDefault();
      acoes.aoVoltar();
    } else if (evento.key === 'Escape') {
      evento.preventDefault();
      acoes.aoFechar();
    } else if (evento.key === ' ' && acoes.aoAlternarPausa) {
      evento.preventDefault();
      acoes.aoAlternarPausa();
    }
  }

  window.addEventListener('keydown', aoPressionar);
  return () => {
    window.removeEventListener('keydown', aoPressionar);
  };
}
