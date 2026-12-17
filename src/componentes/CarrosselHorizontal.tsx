import React, { useRef, useState, type ComponentRef } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTema } from '../temas/ThemeProvider';
import { useResponsivo } from '../temas/useResponsivo';

export interface CarrosselHorizontalProps {
  titulo: string;
  estiloTitulo: StyleProp<TextStyle>;
  gap?: number;
  children: React.ReactNode;
}

function IconeSeta({ direcao, cor }: { direcao: 'esq' | 'dir'; cor: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d={direcao === 'esq' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}
        stroke={cor}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Carrossel horizontal com rolagem e botões laterais `<` e `>` no web/desktop. */
export function CarrosselHorizontal({
  titulo,
  estiloTitulo,
  gap = 16,
  children,
}: CarrosselHorizontalProps) {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const [scrollX, setScrollX] = useState(0);
  const [larguraVisivel, setLarguraVisivel] = useState(0);
  const [larguraConteudo, setLarguraConteudo] = useState(0);

  const mostrarControles = Platform.OS === 'web' || ehDesktop;
  const medido = larguraVisivel > 0 && larguraConteudo > 0;
  const podeIrEsquerda = scrollX > 4;
  const podeIrDireita = medido
    ? scrollX + larguraVisivel < larguraConteudo - 4
    : true;

  function rolarPara(direcao: -1 | 1) {
    const passo = Math.max(320, Math.round(larguraVisivel * 0.75) || 480);
    const maximo = medido ? Math.max(0, larguraConteudo - larguraVisivel) : scrollX + passo;
    const destino = Math.max(0, Math.min(maximo, scrollX + direcao * passo));
    scrollRef.current?.scrollTo({ x: destino, animated: true });
    setScrollX(destino);
  }

  function aoRolar(evento: NativeSyntheticEvent<NativeScrollEvent>) {
    setScrollX(evento.nativeEvent.contentOffset.x);
  }

  return (
    <View style={estilos.bloco}>
      <View style={estilos.cabecalho}>
        <Text style={[estiloTitulo, estilos.tituloFlex]}>{titulo}</Text>

        {mostrarControles ? (
          <View style={estilos.controles}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Rolar ${titulo} para a esquerda`}
              accessibilityState={{ disabled: !podeIrEsquerda }}
              disabled={!podeIrEsquerda}
              onPress={() => rolarPara(-1)}
              style={({ pressed }) => [
                estilos.botaoSeta,
                {
                  backgroundColor: tema.cor.superficie,
                  borderColor: tema.cor.borda,
                  opacity: podeIrEsquerda ? 1 : 0.38,
                },
                pressed && podeIrEsquerda && estilos.pressionado,
              ]}
            >
              <IconeSeta direcao="esq" cor={tema.cor.texto} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Rolar ${titulo} para a direita`}
              accessibilityState={{ disabled: !podeIrDireita }}
              disabled={!podeIrDireita}
              onPress={() => rolarPara(1)}
              style={({ pressed }) => [
                estilos.botaoSeta,
                {
                  backgroundColor: tema.cor.superficie,
                  borderColor: tema.cor.borda,
                  opacity: podeIrDireita ? 1 : 0.38,
                },
                pressed && podeIrDireita && estilos.pressionado,
              ]}
            >
              <IconeSeta direcao="dir" cor={tema.cor.texto} />
            </Pressable>
          </View>
        ) : null}
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={Platform.OS === 'web'}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onScroll={aoRolar}
        onLayout={(e) => setLarguraVisivel(e.nativeEvent.layout.width)}
        onContentSizeChange={(largura) => setLarguraConteudo(largura)}
        contentContainerStyle={[estilos.lista, { gap }]}
      >
        {children}
      </ScrollView>
    </View>
  );
}

const estilos = StyleSheet.create({
  bloco: {
    gap: 10,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  tituloFlex: {
    flex: 1,
    minWidth: 0,
  },
  controles: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  botaoSeta: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lista: {
    paddingTop: 6,
    paddingBottom: 14,
    paddingRight: 4,
    alignItems: 'stretch',
  },
  pressionado: {
    opacity: 0.78,
  },
});
