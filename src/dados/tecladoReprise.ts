export interface AcoesTecladoReprise {
  aoAvancar: () => void;
  aoVoltar: () => void;
  aoFechar: () => void;
  aoAlternarPausa?: () => void;
}

/** No app nativo não há atalhos de teclado físico na tela da Reprise. */
export function ouvirTecladoReprise(_acoes: AcoesTecladoReprise): () => void {
  return () => {};
}
