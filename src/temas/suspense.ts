import type { Tema } from './tokens';

/** Tema Suspense e terror: quase preto e vermelho escuro (Oswald + Inter). */
export const temaSuspense: Tema = {
  id: 'suspense',
  rotulo: 'Suspense e terror',
  descricao: 'Quase preto e vermelho escuro',
  cor: {
    fundo: '#0E0D0D',
    fundoPagina: '#050505',
    superficie: '#1A1717',
    cartao: '#2C1817',
    rebaixada: '#241F1F',
    texto: '#EDE6E3',
    textoSuave: '#A99E99',
    borda: '#332B2A',
    destaque: '#B3201F',
    destaqueTexto: '#E5534B',
    sobreDestaque: '#FFFFFF',
    destaqueSuave: '#3A1413',
    sobreDestaqueSuave: '#F4B4AF',
    estrela: '#E5534B',
  },
  fonte: {
    titulo: 'Oswald_600SemiBold',
    tituloPeso: '600',
    tituloTransform: 'uppercase',
    tituloEspacamento: 0.6,
    texto: 'Inter_400Regular',
    textoMedio: 'Inter_500Medium',
    textoSemi: 'Inter_600SemiBold',
    textoNegrito: 'Inter_700Bold',
  },
  raio: {
    cartao: 6,
    pequeno: 4,
    botao: 6,
  },
  extras: {
    sombraCor: 'rgba(0, 0, 0, 0.65)',
    sombraCss: '0 10px 30px rgba(0, 0, 0, 0.65)',
    sombraRepousoCss: '0 2px 8px rgba(0, 0, 0, 0.40)',
    granulado: true,
    texturaFundoCss:
      'repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.018) 0 1px, transparent 1px 3px)',
    logo: {
      sofa: '#B3201F',
      sofaBrilho: '#D2413A',
      traco: '#EDE6E3',
      brilho: '#E5534B',
      listra: '#B3201F',
      pipoca: '#F4EDEA',
      textoAi: '#E5534B',
      fundoIcone: '#050505',
    },
  },
};
