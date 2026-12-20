import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useRankingSelos } from '../dados/consultas/selos';
import { type ItemRankingSelo } from '../dominio/selos';
import { estiloHoverCardWeb, estiloSombraWeb } from '../temas/estiloWeb';
import { useTema } from '../temas/ThemeProvider';
import { useResponsivo } from '../temas/useResponsivo';
import { IconeSelo } from './Icones';
import { PicoteVertical } from './Picote';

/** Feature flag da faixa "Em cartaz esta semana" na Bilheteria. */
export const MOSTRAR_FAIXA_EM_CARTAZ = true;

function rotaItem(item: ItemRankingSelo): string {
  if (item.tipo === 'temporada') {
    return item.temporada !== null
      ? `/titulo/serie/${item.tmdbId}?temporada=${item.temporada}`
      : `/titulo/serie/${item.tmdbId}`;
  }
  return `/titulo/filme/${item.tmdbId}`;
}

function tituloItem(item: ItemRankingSelo): string {
  const base =
    item.title?.trim() ||
    (item.tipo === 'temporada' ? `Série #${item.tmdbId}` : `Filme #${item.tmdbId}`);
  return item.tipo === 'temporada' && item.temporada !== null
    ? `${base} · Temporada ${item.temporada}`
    : base;
}

function CartaoFaixaEmCartaz({
  item,
  posicao,
  onPress,
}: {
  item: ItemRankingSelo;
  posicao: number;
  onPress: () => void;
}) {
  const { tema } = useTema();
  const [emHover, setEmHover] = useState(false);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${posicao}º da semana: ${tituloItem(item)}`}
      onPress={onPress}
      onHoverIn={() => setEmHover(true)}
      onHoverOut={() => setEmHover(false)}
      style={({ pressed }) => [
        estilos.cartao,
        {
          backgroundColor: tema.cor.cartao,
          borderColor: emHover ? tema.cor.textoSuave : tema.cor.borda,
          borderRadius: tema.raio.pequeno,
          shadowColor: tema.extras.sombraCor,
        },
        estiloHoverCardWeb(tema, emHover, -3),
        pressed && estilos.pressionado,
      ]}
    >
      <View
        style={[
          estilos.canhoto,
          {
            backgroundColor: posicao === 1 ? tema.cor.destaque : tema.cor.superficie,
          },
        ]}
      >
        <Text
          style={[
            estilos.posicao,
            {
              color: posicao === 1 ? tema.cor.sobreDestaque : tema.cor.texto,
              fontFamily: tema.fonte.titulo,
              fontVariant: ['tabular-nums'],
            },
          ]}
        >
          {`${posicao}º`}
        </Text>
      </View>
      <PicoteVertical tamanhoCorte={14} corFundoCorte={tema.cor.superficie} />
      <View style={estilos.corpo}>
        <Text
          numberOfLines={1}
          style={[
            estilos.itemTitulo,
            { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
          ]}
        >
          {tituloItem(item)}
        </Text>
        <Text
          numberOfLines={1}
          style={[
            estilos.itemMeta,
            { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
          ]}
        >
          {`${item.tipo === 'temporada' ? 'Série' : 'Filme'}${item.year ? ` · ${item.year}` : ''}`}
        </Text>
        <View style={estilos.linhaSelo}>
          <IconeSelo cor={tema.cor.destaqueTexto} tamanho={14} />
          <Text
            style={[
              estilos.contagem,
              {
                color: tema.cor.destaqueTexto,
                fontFamily: tema.fonte.textoSemi,
                fontVariant: ['tabular-nums'],
              },
            ]}
          >
            {`${item.total} ${item.total === 1 ? 'selo' : 'selos'}`}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

/** Faixa compacta com os 3 primeiros da semana na Bilheteria, controlada por `MOSTRAR_FAIXA_EM_CARTAZ`. */
export function FaixaEmCartaz() {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();
  const router = useRouter();
  const ranking = useRankingSelos('semana', 3, MOSTRAR_FAIXA_EM_CARTAZ);

  if (!MOSTRAR_FAIXA_EM_CARTAZ || ranking.isLoading || ranking.isError) {
    return null;
  }

  const itens = ranking.data ?? [];

  return (
    <View
      testID="faixa-em-cartaz-semana"
      style={[
        estilos.caixa,
        {
          backgroundColor: tema.cor.superficie,
          borderColor: tema.cor.borda,
          borderRadius: tema.raio.cartao,
          padding: ehDesktop ? 20 : 16,
          shadowColor: tema.extras.sombraCor,
        },
        estiloSombraWeb(tema.extras.sombraRepousoCss),
      ]}
    >
      <View style={estilos.cabecalho}>
        <Text
          style={[
            estilos.titulo,
            {
              color: tema.cor.texto,
              fontFamily: tema.fonte.titulo,
              fontWeight: tema.fonte.tituloPeso,
              textTransform: tema.fonte.tituloTransform,
              letterSpacing: tema.fonte.tituloEspacamento,
            },
          ]}
        >
          Em cartaz esta semana
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ver o ranking"
          onPress={() => router.push('/em-cartaz')}
          style={({ pressed }) => [estilos.linkRanking, pressed && estilos.pressionado]}
        >
          <Text
            style={[
              estilos.textoLinkRanking,
              { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoSemi },
            ]}
          >
            Ver o ranking
          </Text>
        </Pressable>
      </View>

      {itens.length === 0 ? (
        <Text
          style={[
            estilos.textoVazio,
            { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
          ]}
        >
          Nenhum título recebeu o selo Assiste Aí nesta semana ainda. Dê um selo em um
          filme ou série assistida para aparecer aqui.
        </Text>
      ) : (
        <View
          style={[estilos.grade, ehDesktop ? estilos.gradeDesktop : estilos.gradeMobile]}
        >
          {itens.slice(0, 3).map((item, idx) => (
            <CartaoFaixaEmCartaz
              key={`${item.tipo}-${item.tmdbId}-${item.temporada ?? 'filme'}`}
              item={item}
              posicao={idx + 1}
              onPress={() => router.push(rotaItem(item))}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  caixa: {
    borderWidth: 1,
    gap: 14,
  },
  textoVazio: {
    fontSize: 14,
    lineHeight: 20,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  titulo: {
    fontSize: 22,
    lineHeight: 26,
  },
  linkRanking: {
    minHeight: 44,
    justifyContent: 'center',
  },
  textoLinkRanking: {
    fontSize: 15,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  grade: {
    gap: 10,
  },
  gradeDesktop: {
    flexDirection: 'row',
  },
  gradeMobile: {
    flexDirection: 'column',
  },
  cartao: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'stretch',
    borderWidth: 1,
    overflow: 'hidden',
  },
  canhoto: {
    width: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  posicao: {
    fontSize: 22,
    fontWeight: '700',
  },
  corpo: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 2,
  },
  itemTitulo: {
    fontSize: 15,
    fontWeight: '700',
  },
  itemMeta: {
    fontSize: 12,
  },
  linhaSelo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  contagem: {
    fontSize: 13,
    fontWeight: '600',
  },
  pressionado: {
    opacity: 0.85,
  },
});
