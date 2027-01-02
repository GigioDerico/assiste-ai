import React, { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import type { ItemFeed } from '../dados/consultas/assistindo';
import { rotuloEpisodio, tempoRelativo } from '../dominio/assistindo';
import { estaAssistindoAgora } from '../dominio/salaAgora';
import { useTema } from '../temas/ThemeProvider';
import { useReduzirMovimento } from '../temas/useReduzirMovimento';
import { useResponsivo } from '../temas/useResponsivo';
import { AvatarUsuario } from './AvatarUsuario';
import { PicoteHorizontal } from './Picote';

const BASE_URL_POSTER_TMDB = 'https://image.tmdb.org/t/p/w342';

function rotaTitulo(item: ItemFeed): string {
  return item.mediaType === 'tv'
    ? `/titulo/serie/${item.tmdbId}`
    : `/titulo/filme/${item.tmdbId}`;
}

function agruparEmLinhas<T>(itens: readonly T[], colunas: number): T[][] {
  const linhas: T[][] = [];
  for (let i = 0; i < itens.length; i += colunas) {
    linhas.push(itens.slice(i, i + colunas));
  }
  return linhas;
}

function PontoAoVivo({ cor }: { cor: string }) {
  const reduzirMovimento = useReduzirMovimento();
  const [opacidade] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (reduzirMovimento) {
      opacidade.setValue(1);
      return;
    }

    const animacao = Animated.loop(
      Animated.sequence([
        Animated.timing(opacidade, {
          toValue: 0.35,
          duration: 800,
          useNativeDriver: false,
        }),
        Animated.timing(opacidade, {
          toValue: 1,
          duration: 800,
          useNativeDriver: false,
        }),
      ]),
    );
    animacao.start();

    return () => {
      animacao.stop();
    };
  }, [opacidade, reduzirMovimento]);

  return (
    <Animated.View
      testID="ponto-ao-vivo"
      style={[estilos.pontoAoVivo, { backgroundColor: cor, opacity: opacidade }]}
    />
  );
}

function IconePausa({ cor }: { cor: string }) {
  return (
    <Svg width={10} height={10} viewBox="0 0 10 10" fill="none">
      <Rect x={1} y={1} width={3} height={8} rx={1} fill={cor} />
      <Rect x={6} y={1} width={3} height={8} rx={1} fill={cor} />
    </Svg>
  );
}

function PlaceholderCapa({ corIcone }: { corIcone: string }) {
  return (
    <View style={estilos.placeholderCapa}>
      <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
        <Rect
          x={3.5}
          y={4.5}
          width={17}
          height={15}
          rx={2.5}
          stroke={corIcone}
          strokeWidth={1.75}
        />
        <Circle cx={9} cy={10} r={1.5} fill={corIcone} />
        <Path
          d="M6 17L10.5 12.5L13.5 15.5L16 13L18.5 17"
          stroke={corIcone}
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

function IngressoNaSala({ item, agora }: { item: ItemFeed; agora: Date }) {
  const { tema } = useTema();
  const router = useRouter();
  const [emHover, setEmHover] = useState(false);

  const vivo = estaAssistindoAgora(item.updatedAt, agora);
  const tempo = tempoRelativo(item.updatedAt, agora);
  const subtitulo = item.ponto
    ? rotuloEpisodio(item.ponto.temporada, item.ponto.episodio)
    : 'Filme';
  const raio = Math.min(tema.raio.cartao, 16);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.nome}, ${item.title}, ${vivo ? 'assistindo' : 'no intervalo'}, ${tempo}. Abrir o título`}
      onPress={() => router.push(rotaTitulo(item) as never)}
      onHoverIn={() => setEmHover(true)}
      onHoverOut={() => setEmHover(false)}
      style={({ pressed }) => [
        estilos.cartao,
        {
          backgroundColor: tema.cor.cartao,
          borderColor: emHover ? tema.cor.textoSuave : tema.cor.borda,
          borderRadius: raio,
        },
        pressed && estilos.pressionado,
      ]}
    >
      <View style={[estilos.capa, { backgroundColor: tema.cor.rebaixada }]}>
        {item.posterPath ? (
          <Image
            source={{ uri: `${BASE_URL_POSTER_TMDB}${item.posterPath}` }}
            contentFit="cover"
            accessibilityLabel={`Capa de ${item.title}`}
            style={estilos.capaImagem}
          />
        ) : (
          <PlaceholderCapa corIcone={tema.cor.textoSuave} />
        )}

        <View
          testID={vivo ? 'selo-assistindo' : 'selo-intervalo'}
          style={[
            estilos.seloTempo,
            {
              backgroundColor: vivo ? tema.cor.destaque : tema.cor.superficie,
            },
          ]}
        >
          {vivo ? (
            <PontoAoVivo cor={tema.cor.sobreDestaque} />
          ) : (
            <IconePausa cor={tema.cor.texto} />
          )}
          <Text
            numberOfLines={1}
            style={[
              estilos.textoTempo,
              {
                color: vivo ? tema.cor.sobreDestaque : tema.cor.texto,
                fontFamily: tema.fonte.textoNegrito,
              },
            ]}
          >
            {tempo}
          </Text>
        </View>
      </View>

      <View style={estilos.picoteEnvoltorio} pointerEvents="none">
        <PicoteHorizontal tamanhoCorte={14} />
      </View>

      <View style={estilos.canhoto}>
        <View style={estilos.linhaPessoa}>
          <AvatarUsuario nome={item.nome} avatarUrl={item.avatarUrl} tamanho={20} />
          <Text
            numberOfLines={1}
            style={[
              estilos.nomePessoa,
              { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
            ]}
          >
            {item.nome}
          </Text>
        </View>

        <Text
          numberOfLines={2}
          style={[
            estilos.tituloObra,
            { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
          ]}
        >
          {item.title}
        </Text>

        <Text
          numberOfLines={1}
          style={[
            estilos.subtituloObra,
            { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
          ]}
        >
          {subtitulo}
        </Text>
      </View>
    </Pressable>
  );
}

/** Grade de ingressos de quem está "Na sala" (capa + selo de tempo + picote + canhoto). */
export function SalaAgoraCartoes({
  itens,
  agora,
  telaCheia = false,
}: {
  itens: ItemFeed[];
  agora: Date;
  /** Na tela "Ver todos" usa mais colunas em telas largas; no Cineclube fica em 3 colunas. */
  telaCheia?: boolean;
}) {
  const { largura, ehDesktop, ehTelaLarga } = useResponsivo();

  const colunas = telaCheia
    ? ehTelaLarga
      ? 6
      : ehDesktop
        ? 5
        : largura >= 560
          ? 4
          : largura >= 340
            ? 3
            : 2
    : largura >= 340
      ? 3
      : 2;

  const linhas = agruparEmLinhas(itens, colunas);

  return (
    <View style={estilos.grade}>
      {linhas.map((linha, indiceLinha) => {
        const vazios = colunas - linha.length;
        return (
          <View key={`linha-${indiceLinha}`} style={estilos.linhaGrade}>
            {linha.map((item) => (
              <View
                key={`${item.userId}-${item.mediaType}-${item.tmdbId}`}
                style={estilos.celula}
              >
                <IngressoNaSala item={item} agora={agora} />
              </View>
            ))}
            {Array.from({ length: vazios }, (_, indiceVazio) => (
              <View key={`vazio-${indiceVazio}`} style={estilos.celula} />
            ))}
          </View>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  grade: {
    width: '100%',
    gap: 10,
  },
  linhaGrade: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
  },
  celula: {
    flex: 1,
    minWidth: 0,
  },
  cartao: {
    flex: 1,
    borderWidth: 1,
    overflow: 'hidden',
  },
  pressionado: {
    opacity: 0.85,
  },
  capa: {
    width: '100%',
    height: 108,
    position: 'relative',
    overflow: 'hidden',
  },
  capaImagem: {
    width: '100%',
    height: '100%',
  },
  placeholderCapa: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seloTempo: {
    position: 'absolute',
    left: 6,
    bottom: 8,
    minHeight: 22,
    paddingHorizontal: 8,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: '92%',
  },
  pontoAoVivo: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  textoTempo: {
    fontSize: 12,
    lineHeight: 14,
  },
  picoteEnvoltorio: {
    marginVertical: -7,
    zIndex: 2,
  },
  canhoto: {
    paddingHorizontal: 8,
    paddingTop: 10,
    paddingBottom: 10,
    gap: 4,
  },
  linhaPessoa: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minWidth: 0,
  },
  nomePessoa: {
    flex: 1,
    fontSize: 13,
    lineHeight: 16,
  },
  tituloObra: {
    fontSize: 12,
    lineHeight: 15,
    minHeight: 30,
  },
  subtituloObra: {
    fontSize: 12,
    lineHeight: 15,
  },
});
