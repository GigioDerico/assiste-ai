import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvatarUsuario } from '../../src/componentes/AvatarUsuario';
import { Botao } from '../../src/componentes/Botao';
import { IconeSelo } from '../../src/componentes/Icones';
import { PicoteVertical } from '../../src/componentes/Picote';
import { Poster } from '../../src/componentes/Poster';
import { useRankingSelos } from '../../src/dados/consultas/selos';
import { useSession } from '../../src/dados/sessao';
import {
  ABAS_PERIODO_RANKING,
  descreverPeriodoRanking,
  formatarNomesRecomendadores,
  formatarUltimoSelo,
  ordenarRecomendadores,
  type ItemRankingSelo,
  type PeriodoRanking,
} from '../../src/dominio/selos';
import { useTema } from '../../src/temas/ThemeProvider';
import { useResponsivo } from '../../src/temas/useResponsivo';

function rotaItemRanking(item: ItemRankingSelo): string {
  if (item.tipo === 'temporada') {
    return item.temporada !== null
      ? `/titulo/serie/${item.tmdbId}?temporada=${item.temporada}`
      : `/titulo/serie/${item.tmdbId}`;
  }
  return `/titulo/filme/${item.tmdbId}`;
}

function tituloExibicaoRanking(item: ItemRankingSelo): string {
  const base =
    item.title?.trim() ||
    (item.tipo === 'temporada' ? `Série #${item.tmdbId}` : `Filme #${item.tmdbId}`);
  if (item.tipo === 'temporada' && item.temporada !== null) {
    return `${base} · Temporada ${item.temporada}`;
  }
  return base;
}

function subtituloExibicaoRanking(item: ItemRankingSelo): string {
  const tipo = item.tipo === 'temporada' ? 'Série' : 'Filme';
  return item.year ? `${tipo} · ${item.year}` : tipo;
}

/** Tela Em cartaz: ranking coletivo dos títulos e temporadas mais recomendados com o Selo Assiste Aí. */
export default function EmCartazScreen() {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();
  const router = useRouter();
  const { sessao } = useSession();
  const meuUserId = sessao?.user?.id ?? null;

  const [periodo, setPeriodo] = useState<PeriodoRanking>('semana');
  const rankingQuery = useRankingSelos(periodo, 50);

  const descricaoPeriodo = useMemo(
    () => descreverPeriodoRanking(periodo),
    [periodo],
  );

  function renderizarCorpo() {
    if (rankingQuery.isLoading) {
      return (
        <View style={estilos.estadoCentral}>
          <ActivityIndicator size="large" color={tema.cor.destaque} />
          <Text
            style={[
              estilos.mensagemSuave,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            Carregando o ranking...
          </Text>
        </View>
      );
    }

    if (rankingQuery.isError) {
      return (
        <View style={estilos.estadoCentral}>
          <Text
            style={[
              estilos.mensagemErro,
              { color: tema.cor.texto, fontFamily: tema.fonte.texto },
            ]}
          >
            Não foi possível carregar o Em cartaz agora.
          </Text>
          <Botao
            titulo="Tentar novamente"
            variante="secundario"
            onPress={() => {
              void rankingQuery.refetch();
            }}
          />
        </View>
      );
    }

    const itens = rankingQuery.data ?? [];

    if (itens.length === 0) {
      return (
        <View
          style={[
            estilos.estadoVazioCartao,
            {
              backgroundColor: tema.cor.cartao,
              borderColor: tema.cor.borda,
              borderRadius: tema.raio.cartao,
            },
          ]}
        >
          <IconeSelo cor={tema.cor.destaqueTexto} tamanho={32} />
          <Text
            style={[
              estilos.mensagemErro,
              { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
            ]}
          >
            Nenhum selo neste período ainda.
          </Text>
          <Text
            style={[
              estilos.mensagemSuave,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            Quando a turma recomendar filmes ou temporadas assistidas, eles aparecem aqui.
          </Text>
          <Botao
            titulo="Ir para a Bilheteria"
            variante="primario"
            onPress={() => router.push('/')}
          />
        </View>
      );
    }

    return (
      <View style={estilos.listaRanking}>
        {itens.map((item, indice) => {
          const posicao = indice + 1;
          const primeiroLugar = posicao === 1;
          const tituloItem = tituloExibicaoRanking(item);
          const subtituloItem = subtituloExibicaoRanking(item);
          const recomendadores = ordenarRecomendadores(item.quem, meuUserId);
          const textoQuem = formatarNomesRecomendadores(recomendadores, meuUserId);
          const rotuloUltimo = formatarUltimoSelo(item.ultimoSelo);

          return (
            <Pressable
              key={`${item.tipo}-${item.tmdbId}-${item.temporada ?? 'filme'}`}
              accessibilityRole="button"
              accessibilityLabel={`${posicao}º lugar: ${tituloItem}. ${item.total} ${item.total === 1 ? 'selo' : 'selos'}.`}
              onPress={() => router.push(rotaItemRanking(item))}
              style={({ pressed }) => [
                estilos.linhaIngresso,
                {
                  backgroundColor: tema.cor.cartao,
                  borderColor: tema.cor.borda,
                  borderRadius: tema.raio.cartao,
                  shadowColor: tema.extras.sombraCor,
                },
                pressed && estilos.pressionado,
              ]}
            >
              <View
                style={[
                  estilos.canhotoPosicao,
                  {
                    width: ehDesktop ? 84 : 62,
                    backgroundColor: primeiroLugar
                      ? tema.cor.destaque
                      : tema.cor.superficie,
                  },
                ]}
              >
                <Text
                  style={[
                    estilos.canhotoLugarLabel,
                    {
                      color: primeiroLugar
                        ? tema.cor.sobreDestaque
                        : tema.cor.textoSuave,
                      fontFamily: tema.fonte.textoNegrito,
                    },
                  ]}
                >
                  LUGAR
                </Text>
                <Text
                  style={[
                    estilos.canhotoLugarNumero,
                    {
                      fontSize: ehDesktop ? 32 : 24,
                      color: primeiroLugar
                        ? tema.cor.sobreDestaque
                        : tema.cor.texto,
                      fontFamily: tema.fonte.titulo,
                      fontVariant: ['tabular-nums'],
                    },
                  ]}
                >
                  {`${posicao}º`}
                </Text>
              </View>

              <PicoteVertical tamanhoCorte={16} />

              <View style={estilos.posterEnvoltorio}>
                <Poster
                  caminho={item.posterPath}
                  largura={ehDesktop ? 64 : 50}
                  altura={ehDesktop ? 96 : 75}
                  raio={8}
                  textoAlternativo={`Capa de ${tituloItem}`}
                />
              </View>

              <View style={estilos.corpoCentro}>
                <Text
                  numberOfLines={2}
                  style={[
                    estilos.itemTitulo,
                    {
                      fontSize: ehDesktop ? 20 : 16,
                      color: tema.cor.texto,
                      fontFamily: tema.fonte.titulo,
                    },
                  ]}
                >
                  {tituloItem}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[
                    estilos.itemSubtitulo,
                    {
                      color: tema.cor.textoSuave,
                      fontFamily: tema.fonte.texto,
                      fontVariant: ['tabular-nums'],
                    },
                  ]}
                >
                  {subtituloItem}
                </Text>

                <View style={estilos.linhaQuem}>
                  <View style={estilos.avataresSobrepostos}>
                    {recomendadores.slice(0, 4).map((rec, idx) => {
                      const ehProprio = Boolean(meuUserId && rec.userId === meuUserId);
                      return (
                        <View
                          key={rec.userId}
                          style={[
                            estilos.avatarItem,
                            idx > 0 && estilos.avatarDeslocado,
                            {
                              borderColor: ehProprio
                                ? tema.cor.destaque
                                : tema.cor.cartao,
                            },
                          ]}
                        >
                          <AvatarUsuario
                            nome={rec.displayName}
                            avatarUrl={rec.avatarUrl}
                            tamanho={28}
                          />
                        </View>
                      );
                    })}
                  </View>
                  {textoQuem ? (
                    <Text
                      numberOfLines={1}
                      style={[
                        estilos.textoQuem,
                        { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                      ]}
                    >
                      {textoQuem}
                    </Text>
                  ) : null}
                </View>
              </View>

              <PicoteVertical tamanhoCorte={16} />

              <View
                style={[
                  estilos.canhotoContagem,
                  {
                    width: ehDesktop ? 116 : 86,
                    backgroundColor: tema.cor.superficie,
                  },
                ]}
              >
                <View style={estilos.canhotoContagemTopo}>
                  <IconeSelo cor={tema.cor.destaqueTexto} tamanho={ehDesktop ? 20 : 18} />
                  <Text
                    style={[
                      estilos.canhotoTotalNumero,
                      {
                        fontSize: ehDesktop ? 28 : 22,
                        color: tema.cor.destaqueTexto,
                        fontFamily: tema.fonte.titulo,
                        fontVariant: ['tabular-nums'],
                      },
                    ]}
                  >
                    {String(item.total)}
                  </Text>
                </View>
                <Text
                  style={[
                    estilos.canhotoSelosLabel,
                    { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                  ]}
                >
                  {item.total === 1 ? 'selo' : 'selos'}
                </Text>
                {rotuloUltimo ? (
                  <Text
                    numberOfLines={1}
                    style={[
                      estilos.canhotoUltimoLabel,
                      {
                        color: tema.cor.textoSuave,
                        fontFamily: tema.fonte.texto,
                        fontVariant: ['tabular-nums'],
                      },
                    ]}
                  >
                    {rotuloUltimo}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    );
  }

  return (
    <SafeAreaView
      edges={['top']}
      style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={estilos.conteudoScroll}
      >
        <View
          style={[
            estilos.container,
            {
              paddingHorizontal: ehDesktop ? 48 : 16,
              paddingTop: ehDesktop ? 36 : 24,
              gap: ehDesktop ? 22 : 16,
            },
          ]}
        >
          <View style={estilos.cabecalho}>
            <Text
              style={[
                estilos.titulo,
                {
                  fontSize: ehDesktop ? 40 : 30,
                  color: tema.cor.texto,
                  fontFamily: tema.fonte.titulo,
                  fontWeight: tema.fonte.tituloPeso,
                  textTransform: tema.fonte.tituloTransform,
                  letterSpacing: tema.fonte.tituloEspacamento,
                },
              ]}
            >
              Em cartaz
            </Text>
            <Text
              style={[
                estilos.subtitulo,
                { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
              ]}
            >
              O que a turma mais recomendou com o selo Assiste Aí.
            </Text>
          </View>

          <View style={estilos.blocoPeriodo}>
            <View
              accessibilityRole="tablist"
              accessibilityLabel="Período"
              style={estilos.tablist}
            >
              {ABAS_PERIODO_RANKING.map((aba) => {
                const selecionada = periodo === aba.id;
                return (
                  <Pressable
                    key={aba.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: selecionada }}
                    onPress={() => setPeriodo(aba.id)}
                    style={({ pressed }) => [
                      estilos.tabBotao,
                      {
                        backgroundColor: selecionada
                          ? tema.cor.destaqueSuave
                          : tema.cor.superficie,
                        borderColor: selecionada ? 'transparent' : tema.cor.borda,
                        borderRadius: tema.raio.botao,
                      },
                      pressed && estilos.pressionado,
                    ]}
                  >
                    <Text
                      style={[
                        estilos.tabTexto,
                        {
                          color: selecionada
                            ? tema.cor.sobreDestaqueSuave
                            : tema.cor.texto,
                          fontFamily: tema.fonte.textoSemi,
                        },
                      ]}
                    >
                      {aba.rotulo}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text
              style={[
                estilos.explicacaoPeriodo,
                {
                  color: tema.cor.textoSuave,
                  fontFamily: tema.fonte.texto,
                  fontVariant: ['tabular-nums'],
                },
              ]}
            >
              {descricaoPeriodo}
            </Text>
          </View>

          {renderizarCorpo()}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: {
    flex: 1,
  },
  conteudoScroll: {
    paddingBottom: 56,
  },
  container: {
    width: '100%',
    maxWidth: 1160,
    alignSelf: 'center',
  },
  cabecalho: {
    gap: 4,
  },
  titulo: {
    fontSize: 30,
  },
  subtitulo: {
    fontSize: 16,
    lineHeight: 22,
  },
  blocoPeriodo: {
    gap: 10,
  },
  tablist: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tabBotao: {
    minHeight: 44,
    paddingHorizontal: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabTexto: {
    fontSize: 15,
    fontWeight: '600',
  },
  explicacaoPeriodo: {
    fontSize: 14,
  },
  estadoCentral: {
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  estadoVazioCartao: {
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  mensagemSuave: {
    fontSize: 15,
    textAlign: 'center',
  },
  mensagemErro: {
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
  },
  listaRanking: {
    gap: 14,
  },
  linhaIngresso: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 2,
  },
  canhotoPosicao: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    paddingVertical: 12,
    gap: 2,
  },
  canhotoLugarLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  canhotoLugarNumero: {
    fontWeight: '700',
    lineHeight: 36,
  },
  posterEnvoltorio: {
    paddingVertical: 12,
    paddingLeft: 14,
    justifyContent: 'center',
  },
  corpoCentro: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 14,
    paddingVertical: 12,
    justifyContent: 'center',
    gap: 5,
  },
  itemTitulo: {
    fontWeight: '700',
    lineHeight: 24,
  },
  itemSubtitulo: {
    fontSize: 13,
  },
  linhaQuem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  avataresSobrepostos: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarItem: {
    borderWidth: 2,
    borderRadius: 16,
  },
  avatarDeslocado: {
    marginLeft: -8,
  },
  textoQuem: {
    flex: 1,
    minWidth: 0,
    fontSize: 13,
  },
  canhotoContagem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 12,
    gap: 2,
  },
  canhotoContagemTopo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  canhotoTotalNumero: {
    fontWeight: '700',
    lineHeight: 30,
  },
  canhotoSelosLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  canhotoUltimoLabel: {
    fontSize: 11,
    textAlign: 'center',
  },
  pressionado: {
    opacity: 0.85,
  },
});
