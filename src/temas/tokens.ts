/** Identificadores suportados para os temas visuais da aplicação. */
export type TemaId = 'neutro' | 'romance' | 'suspense' | 'dica_streaming';

/** Contrato de tokens de design para os temas do Assiste Aí. */
export interface Tema {
  id: TemaId;
  rotulo: string;
  descricao: string;
  cor: {
    fundo: string;
    fundoPagina: string;
    superficie: string;
    cartao: string;
    rebaixada: string;
    texto: string;
    textoSuave: string;
    borda: string;
    destaque: string;
    destaqueTexto: string;
    sobreDestaque: string;
    destaqueSuave: string;
    sobreDestaqueSuave: string;
    estrela: string;
  };
  fonte: {
    titulo: string;
    tituloPeso: '400' | '500' | '600' | '700' | '800' | '900' | 'normal' | 'bold';
    tituloTransform: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
    tituloEspacamento: number;
    texto: string;
    textoMedio: string;
    textoSemi: string;
    textoNegrito: string;
  };
  raio: {
    cartao: number;
    pequeno: number;
    botao: number;
  };
  extras: {
    sombraCor: string;
    sombraCss: string;
    sombraRepousoCss: string;
    granulado: boolean;
    texturaFundoCss?: string;
    logo: {
      sofa: string;
      sofaBrilho: string;
      traco: string;
      brilho: string;
      listra: string;
      pipoca: string;
      textoAi: string;
      fundoIcone: string;
    };
  };
}
