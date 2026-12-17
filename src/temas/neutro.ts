import type { Tema } from './tokens';

/** Tema padrão Neutro: Sofá de sala (verde-petróleo e creme). */
export const temaNeutro: Tema = {
  id: 'neutro',
  rotulo: 'Neutro',
  descricao: 'Sofá de sala: verde-petróleo e creme',
  cor: {
    fundo: '#FBF8F4',
    fundoPagina: '#EFE9E0',
    superficie: '#FFFFFF',
    cartao: '#E6F2EF',
    rebaixada: '#F3EEE7',
    texto: '#1F1B16',
    textoSuave: '#5B534A',
    borda: '#E4DDD3',
    destaque: '#0F6B63',
    destaqueTexto: '#0F6B63',
    sobreDestaque: '#FFFFFF',
    destaqueSuave: '#D6EFEA',
    sobreDestaqueSuave: '#08463F',
    estrela: '#E0A100',
  },
  fonte: {
    titulo: 'BricolageGrotesque_700Bold',
    tituloPeso: '700',
    tituloTransform: 'none',
    tituloEspacamento: 0,
    texto: 'Inter_400Regular',
    textoMedio: 'Inter_500Medium',
    textoSemi: 'Inter_600SemiBold',
    textoNegrito: 'Inter_700Bold',
  },
  raio: {
    cartao: 16,
    pequeno: 12,
    botao: 999,
  },
  extras: {
    sombraCor: 'rgba(60, 40, 20, 0.08)',
    granulado: false,
    logo: {
      sofa: '#1E8A80',
      sofaBrilho: '#46A99E',
      traco: '#1F1B16',
      brilho: '#B44E1A',
      listra: '#B44E1A',
      pipoca: '#FFF8EE',
      textoAi: '#0F6B63',
      fundoIcone: '#1F1B16',
    },
  },
};
