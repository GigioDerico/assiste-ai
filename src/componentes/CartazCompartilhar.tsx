import React, { useRef, useState } from 'react';
import { Modal, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';

import { compartilharImagem, ROTULO_COMPARTILHAR } from '../dados/compartilharImagem';
import { usePerfil } from '../dados/consultas/perfil';
import { rotuloEpisodio, type Ponto } from '../dominio/assistindo';
import { useTema } from '../temas/ThemeProvider';
import { Botao } from './Botao';
import { Logo } from './Logo';
import { PicoteHorizontal } from './Picote';

export interface CartazCompartilharProps {
  titulo: string;
  posterPath: string | null;
  /** `null` em filme. */
  ponto: Ponto | null;
  aoFechar: () => void;
}

/** Onde quem vê o Story encontra o app. */
const ENDERECO_APP = 'assisteai.io';
const BASE_POSTER = 'https://image.tmdb.org/t/p/w780';
/** Largura de referência: tudo dentro do cartaz escala a partir dela. */
const LARGURA_BASE = 360;

/** Prévia 9:16 do ingresso "Assistindo agora", capturada como imagem. */
export function CartazCompartilhar({
  titulo,
  posterPath,
  ponto,
  aoFechar,
}: CartazCompartilharProps) {
  const { tema } = useTema();
  const perfil = usePerfil();
  const janela = useWindowDimensions();
  const cartaz = useRef<React.ComponentRef<typeof View>>(null);
  const [pronto, setPronto] = useState(!posterPath);
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const largura = Math.max(
    200,
    Math.min(LARGURA_BASE, janela.width - 48, ((janela.height - 200) * 9) / 16),
  );
  const u = largura / LARGURA_BASE;

  async function enviar() {
    setErro(null);
    setGerando(true);
    try {
      await compartilharImagem(cartaz);
    } catch {
      setErro('Não foi possível gerar a imagem.');
    } finally {
      setGerando(false);
    }
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={aoFechar}>
      <View style={estilos.overlay}>
        <View
          ref={cartaz}
          collapsable={false}
          style={[
            estilos.cartaz,
            {
              width: largura,
              height: (largura * 16) / 9,
              padding: 24 * u,
              gap: 14 * u,
              backgroundColor: tema.cor.fundo,
            },
          ]}
        >
          <Logo tamanho="pequeno" />
          <View
            style={[
              estilos.ingresso,
              {
                width: 264 * u,
                backgroundColor: tema.cor.cartao,
                borderColor: tema.cor.borda,
                borderRadius: tema.raio.cartao,
              },
            ]}
          >
            {posterPath ? (
              <Image
                testID="cartaz-poster"
                source={{ uri: `${BASE_POSTER}${posterPath}` }}
                contentFit="cover"
                onLoad={() => setPronto(true)}
                onError={() => setPronto(true)}
                style={{ width: 232 * u, height: 348 * u, margin: 15 * u }}
              />
            ) : null}
            <PicoteHorizontal corFundoCorte={tema.cor.fundo} />
            <View style={[estilos.canhoto, { padding: 14 * u, gap: 4 * u }]}>
              <Text
                style={[
                  estilos.centro,
                  {
                    color: tema.cor.destaqueTexto,
                    fontFamily: tema.fonte.textoNegrito,
                    fontSize: 14 * u,
                    letterSpacing: 2 * u,
                  },
                ]}
              >
                ASSISTINDO AGORA
              </Text>
              <Text
                numberOfLines={2}
                style={[
                  estilos.centro,
                  {
                    color: tema.cor.texto,
                    fontFamily: tema.fonte.titulo,
                    fontSize: 24 * u,
                  },
                ]}
              >
                {titulo}
              </Text>
              {ponto ? (
                <Text
                  style={{
                    color: tema.cor.textoSuave,
                    fontFamily: tema.fonte.textoSemi,
                    fontSize: 16 * u,
                  }}
                >
                  {rotuloEpisodio(ponto.temporada, ponto.episodio)}
                </Text>
              ) : null}
            </View>
          </View>
          <Text
            style={{
              color: tema.cor.textoSuave,
              fontFamily: tema.fonte.texto,
              fontSize: 14 * u,
            }}
          >
            {perfil.nomeExibicao}
          </Text>
          <Text
            style={{
              color: tema.cor.destaqueTexto,
              fontFamily: tema.fonte.textoNegrito,
              fontSize: 18 * u,
            }}
          >
            {ENDERECO_APP}
          </Text>
        </View>

        {erro ? (
          <Text
            accessibilityRole="alert"
            style={[
              estilos.erro,
              {
                color: tema.cor.destaqueTexto,
                backgroundColor: tema.cor.cartao,
                fontFamily: tema.fonte.textoSemi,
              },
            ]}
          >
            {erro}
          </Text>
        ) : null}

        <View style={estilos.botoes}>
          <Botao
            titulo={ROTULO_COMPARTILHAR}
            desabilitado={!pronto}
            carregando={gerando}
            onPress={() => {
              void enviar();
            }}
          />
          <Botao titulo="Fechar" variante="secundario" onPress={aoFechar} />
        </View>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 16,
  },
  cartaz: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  ingresso: { borderWidth: 1, alignItems: 'center' },
  canhoto: { alignItems: 'center', alignSelf: 'stretch' },
  centro: { textAlign: 'center' },
  botoes: { flexDirection: 'row', gap: 8 },
  erro: { padding: 8 },
});
