import React, { useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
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
  subtitulo?: string;
  estiloTitulo: StyleProp<TextStyle>;
  gap?: number;
  onCarregarMais?: () => void;
  carregandoMais?: boolean;
  temMais?: boolean;
  rotuloCarregarMais?: string;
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
  subtitulo,
  estiloTitulo,
  gap = 16,
  onCarregarMais,
  carregandoMais = false,
  temMais = false,
  rotuloCarregarMais = 'Ver mais 10',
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
  const podeIrDireita = medido ? scrollX + larguraVisivel < larguraConteudo - 4 : true;

  function rolarPara(direcao: -1 | 1) {
    const passo = Math.max(320, Math.round(larguraVisivel * 0.75) || 480);
    const maximo = medido
      ? Math.max(0, larguraConteudo - larguraVisivel)
      : scrollX + passo;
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
        <View style={estilos.tituloFlex}>
          <Text style={estiloTitulo}>{titulo}</Text>
          {subtitulo ? (
            <Text
              style={[
                estilos.subtitulo,
                { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
              ]}
            >
              {subtitulo}
            </Text>
          ) : null}
        </View>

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

        {onCarregarMais && temMais ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${rotuloCarregarMais} em ${titulo}`}
            accessibilityState={{ disabled: carregandoMais, busy: carregandoMais }}
            disabled={carregandoMais}
            onPress={onCarregarMais}
            style={({ pressed }) => [
              estilos.cartaoCarregarMais,
              {
                backgroundColor: tema.cor.superficie,
                borderColor: tema.cor.borda,
                borderRadius: tema.raio.pequeno,
              },
              pressed && !carregandoMais && estilos.pressionado,
            ]}
          >
            {carregandoMais ? (
              <ActivityIndicator size="small" color={tema.cor.destaque} />
            ) : (
              <View
                style={[
                  estilos.circuloMais,
                  {
                    backgroundColor: tema.cor.destaque,
                  },
                ]}
              >
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M12 5v14M5 12h14"
                    stroke={tema.cor.sobreDestaque}
                    strokeWidth={2.4}
                    strokeLinecap="round"
                  />
                </Svg>
              </View>
            )}
            <Text
              style={[
                estilos.textoCarregarMais,
                {
                  color: tema.cor.texto,
                  fontFamily: tema.fonte.textoSemi,
                },
              ]}
            >
              {carregandoMais ? 'Carregando...' : rotuloCarregarMais}
            </Text>
          </Pressable>
        ) : null}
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
    gap: 2,
  },
  subtitulo: {
    fontSize: 13,
    lineHeight: 18,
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
    paddingRight: 12,
    alignItems: 'stretch',
  },
  cartaoCarregarMais: {
    width: 112,
    minHeight: 112,
    alignSelf: 'stretch',
    borderWidth: 1,
    borderStyle: 'dashed',
    paddingHorizontal: 10,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  circuloMais: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoCarregarMais: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  pressionado: {
    opacity: 0.78,
  },
});
