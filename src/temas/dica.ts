import type { Tema } from './tokens';

/** Tema Dica Streaming: azul-céu, branco e preto (Montserrat + Poppins). */
export const temaDicaStreaming: Tema = {
  id: 'dica_streaming',
  rotulo: 'Dica Streaming',
  descricao: 'Azul-céu, branco e preto',
  cor: {
    fundo: '#8ED3FF',
    fundoPagina: '#6CC0F5',
    superficie: '#FFFFFF',
    cartao: '#E8F5FF',
    rebaixada: '#E2F3FE',
    texto: '#0A0A0A',
    textoSuave: '#0B2A3F',
    borda: '#86C8F2',
    destaque: '#0A0A0A',
    destaqueTexto: '#0A0A0A',
    sobreDestaque: '#FFFFFF',
    destaqueSuave: '#FFFFFF',
    sobreDestaqueSuave: '#0A0A0A',
    estrela: '#0A0A0A',
  },
  fonte: {
    titulo: 'Montserrat_800ExtraBold',
    tituloPeso: '800',
    tituloTransform: 'uppercase',
    tituloEspacamento: 0,
    texto: 'Poppins_400Regular',
    textoMedio: 'Poppins_500Medium',
    textoSemi: 'Poppins_600SemiBold',
    textoNegrito: 'Poppins_700Bold',
  },
  raio: {
    cartao: 20,
    pequeno: 12,
    botao: 999,
  },
  extras: {
    sombraCor: 'rgba(11, 42, 63, 0.10)',
    granulado: false,
    logo: {
      sofa: '#00B2FF',
      sofaBrilho: '#5CCDFF',
      traco: '#0B192C',
      brilho: '#FFFFFF',
      listra: '#00B2FF',
      pipoca: '#FFFFFF',
      textoAi: '#FFFFFF',
      fundoIcone: '#0B192C',
    },
  },
};
