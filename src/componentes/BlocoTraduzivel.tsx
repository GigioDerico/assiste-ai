import React, { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTema } from '../temas/ThemeProvider';

/** Propriedades aceitas pelo componente `BlocoTraduzivel`. */
export interface BlocoTraduzivelProps {
  textoOriginal: string;
  precisaTraduzir: boolean;
  habilitado?: boolean;
  aoTraduzir: (texto: string) => Promise<string>;
  estiloTexto?: StyleProp<TextStyle>;
}

interface TraducaoCache {
  origem: string;
  texto: string;
}

/** Bloco de texto com tradução sob demanda, cache local por texto e alternância com o original. */
export function BlocoTraduzivel({
  textoOriginal,
  precisaTraduzir,
  habilitado = true,
  aoTraduzir,
  estiloTexto,
}: BlocoTraduzivelProps) {
  const { tema } = useTema();
  const [traducaoCache, setTraducaoCache] = useState<TraducaoCache | null>(null);
  const [mostrandoTraducao, setMostrandoTraducao] = useState(false);
  const [traduzindo, setTraduzindo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pressionado, setPressionado] = useState(false);

  const montadoRef = useRef(true);
  const textoAtualRef = useRef(textoOriginal);
  useEffect(() => {
    textoAtualRef.current = textoOriginal;
  }, [textoOriginal]);

  useEffect(() => {
    return () => {
      montadoRef.current = false;
    };
  }, []);

  const [textoAnterior, setTextoAnterior] = useState(textoOriginal);
  if (textoAnterior !== textoOriginal) {
    setTextoAnterior(textoOriginal);
    setMostrandoTraducao(false);
    setErro(null);
    setTraduzindo(false);
  }

  const podeTraduzir = precisaTraduzir && habilitado;
  const temCacheAtual = traducaoCache !== null && traducaoCache.origem === textoOriginal;
  const exibindoTraducao = podeTraduzir && mostrandoTraducao && temCacheAtual;
  const textoExibido = exibindoTraducao ? traducaoCache.texto : textoOriginal;

  async function lidarComAlternancia() {
    if (traduzindo) {
      return;
    }

    if (exibindoTraducao) {
      setMostrandoTraducao(false);
      return;
    }

    if (temCacheAtual) {
      setErro(null);
      setMostrandoTraducao(true);
      return;
    }

    const textoSolicitado = textoOriginal;
    setTraduzindo(true);
    setErro(null);

    try {
      const traduzido = await aoTraduzir(textoSolicitado);
      if (!montadoRef.current || textoAtualRef.current !== textoSolicitado) {
        return;
      }
      if (!traduzido || !traduzido.trim()) {
        setErro('Tradução offline no momento.');
        return;
      }
      setTraducaoCache({ origem: textoSolicitado, texto: traduzido });
      setMostrandoTraducao(true);
    } catch {
      if (!montadoRef.current || textoAtualRef.current !== textoSolicitado) {
        return;
      }
      setErro('Tradução offline no momento.');
    } finally {
      if (montadoRef.current && textoAtualRef.current === textoSolicitado) {
        setTraduzindo(false);
      }
    }
  }

  const rotuloBotao = traduzindo
    ? 'Traduzindo...'
    : exibindoTraducao
      ? 'Ver original'
      : 'Traduzir';

  return (
    <View style={estilos.container}>
      <Text
        style={[
          estilos.texto,
          {
            color: tema.cor.texto,
            fontFamily: tema.fonte.texto,
          },
          estiloTexto,
        ]}
      >
        {textoExibido}
      </Text>

      {exibindoTraducao ? (
        <Text
          style={[
            estilos.marcaTraducao,
            {
              color: tema.cor.textoSuave,
              fontFamily: tema.fonte.texto,
            },
          ]}
        >
          Traduzido automaticamente
        </Text>
      ) : null}

      {erro ? (
        <View
          accessibilityRole="alert"
          style={[
            estilos.erroCaixa,
            {
              backgroundColor: tema.cor.cartao,
              borderColor: tema.cor.destaqueTexto,
              borderRadius: tema.raio.pequeno,
            },
          ]}
        >
          <Text
            style={[
              estilos.erro,
              {
                color: tema.cor.destaqueTexto,
                fontFamily: tema.fonte.textoSemi,
              },
            ]}
          >
            {erro}
          </Text>
        </View>
      ) : null}

      {podeTraduzir ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={rotuloBotao}
          accessibilityState={{
            busy: traduzindo,
            disabled: traduzindo,
          }}
          disabled={traduzindo}
          onPress={() => {
            void lidarComAlternancia();
          }}
          onPressIn={() => {
            if (!traduzindo) {
              setPressionado(true);
            }
          }}
          onPressOut={() => setPressionado(false)}
          style={[
            estilos.botao,
            {
              borderColor: tema.cor.destaqueTexto,
              borderRadius: tema.raio.botao,
              opacity: traduzindo ? 0.6 : pressionado ? 0.8 : 1,
            },
          ]}
        >
          <Svg
            width={18}
            height={18}
            viewBox="0 0 24 24"
            fill="none"
            stroke={tema.cor.destaqueTexto}
            strokeWidth={2}
            strokeLinecap="round"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Path d="M4 5h9M8.5 3v2M6 5c.5 3 3 6 6 7M11 5c-.5 3-3 6-6 7M13 21l4-9 4 9M14.5 18h5" />
          </Svg>
          <Text
            style={[
              estilos.rotuloBotao,
              {
                color: tema.cor.destaqueTexto,
                fontFamily: tema.fonte.texto,
              },
            ]}
          >
            {rotuloBotao}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  container: {
    gap: 8,
  },
  texto: {
    fontSize: 15,
    lineHeight: 22.5,
  },
  marcaTraducao: {
    fontSize: 12,
  },
  erroCaixa: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  erro: {
    fontSize: 13,
    fontWeight: '600',
  },
  botao: {
    alignSelf: 'flex-start',
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rotuloBotao: {
    fontSize: 14,
    fontWeight: '600',
  },
});
