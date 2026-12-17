import type { Tema } from './tokens';

/** Tema Romance: rosa antigo, vinho e serifa (Playfair Display + DM Sans). */
export const temaRomance: Tema = {
  id: 'romance',
  rotulo: 'Romance',
  descricao: 'Rosa antigo, vinho e serifa',
  cor: {
    fundo: '#FBF1F1',
    fundoPagina: '#F3E2E4',
    superficie: '#FFFFFF',
    cartao: '#FAE6EB',
    rebaixada: '#F6E4E6',
    texto: '#2A1418',
    textoSuave: '#6B4A50',
    borda: '#EBD3D7',
    destaque: '#8C2F45',
    destaqueTexto: '#8C2F45',
    sobreDestaque: '#FFFFFF',
    destaqueSuave: '#F6DCE2',
    sobreDestaqueSuave: '#6E1F33',
    estrela: '#C0506A',
  },
  fonte: {
    titulo: 'PlayfairDisplay_700Bold',
    tituloPeso: '700',
    tituloTransform: 'none',
    tituloEspacamento: 0,
    texto: 'DMSans_400Regular',
    textoMedio: 'DMSans_500Medium',
    textoSemi: 'DMSans_600SemiBold',
    textoNegrito: 'DMSans_700Bold',
  },
  raio: {
    cartao: 24,
    pequeno: 18,
    botao: 999,
  },
  extras: {
    sombraCor: 'rgba(140, 47, 69, 0.08)',
    granulado: false,
    logo: {
      sofa: '#C0506A',
      sofaBrilho: '#DB7E92',
      traco: '#2A1418',
      brilho: '#8C2F45',
      listra: '#8C2F45',
      pipoca: '#FFF6F4',
      textoAi: '#8C2F45',
      fundoIcone: '#2A1418',
    },
  },
};
