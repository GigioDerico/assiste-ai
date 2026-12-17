import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useRankingSelos } from '../dados/consultas/selos';
import { type ItemRankingSelo } from '../dominio/selos';
import { useTema } from '../temas/ThemeProvider';
import { useResponsivo } from '../temas/useResponsivo';
import { IconeSelo } from './Icones';
import { PicoteVertical } from './Picote';

/** Feature flag da faixa "Em cartaz esta semana" na Bilheteria (desligada até aprovação final). */
export const MOSTRAR_FAIXA_EM_CARTAZ = false;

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
    ? `${base} · T${item.temporada}`
    : base;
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
  if (itens.length === 0) {
    return null;
  }

  return (
    <View
      testID="faixa-em-cartaz-semana"
      style={[
        estilos.caixa,
        {
          borderColor: tema.cor.destaqueTexto,
          borderRadius: tema.raio.cartao,
        },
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

      <View style={[estilos.grade, ehDesktop ? estilos.gradeDesktop : estilos.gradeMobile]}>
        {itens.slice(0, 3).map((item, idx) => {
          const posicao = idx + 1;
          return (
            <Pressable
              key={`${item.tipo}-${item.tmdbId}-${item.temporada ?? 'filme'}`}
              accessibilityRole="button"
              accessibilityLabel={`${posicao}º da semana: ${tituloItem(item)}`}
              onPress={() => router.push(rotaItem(item))}
              style={({ pressed }) => [
                estilos.cartao,
                {
                  backgroundColor: tema.cor.cartao,
                  borderColor: tema.cor.borda,
                  borderRadius: tema.raio.pequeno,
                },
                pressed && estilos.pressionado,
              ]}
            >
              <View
                style={[
                  estilos.canhoto,
                  {
                    backgroundColor:
                      posicao === 1 ? tema.cor.destaque : tema.cor.superficie,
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
              <PicoteVertical tamanhoCorte={12} />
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
        })}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  caixa: {
    borderWidth: 2,
    borderStyle: 'dashed',
    padding: 16,
    gap: 12,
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
