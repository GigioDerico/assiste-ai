import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { BlocoTraduzivel } from '../../src/componentes/BlocoTraduzivel';
import { Botao } from '../../src/componentes/Botao';
import { CardPoster } from '../../src/componentes/CardPoster';
import { FolhaEpisodio } from '../../src/componentes/FolhaEpisodio';
import { Cartao } from '../../src/componentes/Cartao';
import { IconeOlho } from '../../src/componentes/Icones';
import { ModalClassificarRapido } from '../../src/componentes/ModalClassificarRapido';
import { Poster } from '../../src/componentes/Poster';
import { ShellWeb } from '../../src/componentes/ShellWeb';
import { useAcoesCardTitulo } from '../../src/dados/consultas/acoesCard';
import { usePessoa } from '../../src/dados/consultas/pessoa';
import { useTraduzirTexto } from '../../src/dados/consultas/titulo';
import { resolverEstadoFilmografia } from '../../src/dominio/listas';
import {
  formatarNascimento,
  organizarFilmografia,
  selecionarConhecidoPor,
  type CreditoPessoa,
} from '../../src/dominio/pessoa';
import { useTema } from '../../src/temas/ThemeProvider';
import { useResponsivo } from '../../src/temas/useResponsivo';

function normalizarParametro(valor: string | string[] | undefined): string | undefined {
  return Array.isArray(valor) ? valor[0] : valor;
}

function parsePersonId(valor: string | undefined): number | null {
  if (!valor || !/^\d+$/.test(valor.trim())) {
    return null;
  }
  const parsed = Number.parseInt(valor.trim(), 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function rotaParaCredito(credito: CreditoPessoa): string {
  return credito.mediaType === 'tv'
    ? `/titulo/serie/${credito.tmdbId}`
    : `/titulo/filme/${credito.tmdbId}`;
}

function rotuloTipoCredito(mediaType: 'movie' | 'tv'): string {
  return mediaType === 'tv' ? 'Série' : 'Filme';
}

function IconeVoltar({ cor }: { cor: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M15 5l-7 7 7 7"
        stroke={cor}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function BotaoVoltar({
  onPress,
  ehDesktop,
}: {
  onPress: () => void;
  ehDesktop: boolean;
}) {
  const { tema } = useTema();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Voltar"
      onPress={onPress}
      style={({ pressed }) => [
        estilos.botaoVoltar,
        !ehDesktop && estilos.botaoVoltarMobile,
        {
          backgroundColor: tema.cor.superficie,
          borderColor: tema.cor.borda,
          borderRadius: tema.raio.botao,
        },
        pressed && estilos.pressionado,
      ]}
    >
      <IconeVoltar cor={tema.cor.texto} />
      {ehDesktop ? (
        <Text
          style={[
            estilos.textoVoltar,
            { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
          ]}
        >
          Voltar
        </Text>
      ) : null}
    </Pressable>
  );
}

/** Tela 4 · Página de ator ou atriz: foto, dados, biografia traduzível, Conhecido por e Filmografia (P1–P3). */
export default function PessoaScreen() {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();

  const idParam = normalizarParametro(params.id);
  const personId = parsePersonId(idParam);
  const parametroValido = personId !== null;

  const pessoaQuery = usePessoa(personId);
  const acoesCard = useAcoesCardTitulo();
  const { estadoTitulos } = acoesCard;
  const traduzir = useTraduzirTexto();
  const pessoa = pessoaQuery.data;

  const conhecidoPor = useMemo(
    () => (pessoa ? selecionarConhecidoPor(pessoa.credits) : []),
    [pessoa],
  );
  const filmografia = useMemo(
    () => (pessoa ? organizarFilmografia(pessoa.credits) : []),
    [pessoa],
  );

  function voltar() {
    if (typeof router.canGoBack === 'function' && router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/');
  }

  const estiloTitulo = useMemo(
    () => ({
      color: tema.cor.texto,
      fontFamily: tema.fonte.titulo,
      fontWeight: tema.fonte.tituloPeso,
      textTransform: tema.fonte.tituloTransform,
      letterSpacing: tema.fonte.tituloEspacamento,
    }),
    [tema],
  );

  const estiloContainerResponsivo = useMemo(
    () => ({
      paddingHorizontal: ehDesktop ? 48 : 16,
      paddingTop: ehDesktop ? 36 : 18,
      gap: ehDesktop ? 28 : 20,
    }),
    [ehDesktop],
  );

  if (parametroValido && (pessoaQuery.isLoading || pessoaQuery.isPending)) {
    return (
      <ShellWeb abaAtiva="buscar">
        <SafeAreaView
          edges={['top', 'bottom']}
          style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
        >
          <View style={[estilos.containerEstado, estiloContainerResponsivo]}>
            <BotaoVoltar onPress={voltar} ehDesktop={ehDesktop} />
            <View style={estilos.estadoCentral}>
              <ActivityIndicator size="large" color={tema.cor.destaque} />
              <Text
                style={[
                  estilos.mensagemSuave,
                  { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                ]}
              >
                Carregando pessoa...
              </Text>
            </View>
          </View>
        </SafeAreaView>
      </ShellWeb>
    );
  }

  if (!parametroValido || pessoaQuery.isError || !pessoa) {
    return (
      <ShellWeb abaAtiva="buscar">
        <SafeAreaView
          edges={['top', 'bottom']}
          style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
        >
          <View style={[estilos.containerEstado, estiloContainerResponsivo]}>
            <BotaoVoltar onPress={voltar} ehDesktop={ehDesktop} />
            <View style={estilos.estadoCentral}>
              <Text
                style={[
                  estilos.mensagemErro,
                  { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                Não foi possível carregar esta pessoa
              </Text>
              {parametroValido ? (
                <Botao
                  titulo="Tentar novamente"
                  onPress={() => {
                    void pessoaQuery.refetch();
                  }}
                />
              ) : null}
            </View>
          </View>
        </SafeAreaView>
      </ShellWeb>
    );
  }

  const linhaNascimento = formatarNascimento(
    pessoa.department,
    pessoa.birthday,
    pessoa.placeOfBirth,
  );
  const temBiografia = pessoa.biography.trim().length > 0;

  const blocoConhecidoPor =
    conhecidoPor.length > 0 ? (
      <View style={estilos.blocoConhecido}>
        <Text style={[estilos.subtituloSecao, { fontSize: 18 }, estiloTitulo]}>
          Conhecido por
        </Text>
        <View style={[estilos.gradeConhecido, { gap: ehDesktop ? 20 : 12 }]}>
          {conhecidoPor.map((obra) => {
            const anoTexto = obra.year !== null ? String(obra.year) : '–';
            const subtitulo = `${anoTexto} · ${rotuloTipoCredito(obra.mediaType).toLowerCase()}`;

            return (
              <View
                key={`conhecido-${obra.mediaType}-${obra.tmdbId}`}
                testID="conhecido-por-card"
                style={[
                  estilos.conhecidoCard,
                  ehDesktop ? estilos.conhecidoCardDesktop : null,
                ]}
              >
                <CardPoster
                  titulo={obra.title}
                  subtitulo={subtitulo}
                  posterPath={obra.posterPath}
                  acoesCard={acoesCard.construirAcoesCard({
                    mediaType: obra.mediaType,
                    tmdbId: obra.tmdbId,
                    title: obra.title,
                    year: obra.year,
                    posterPath: obra.posterPath,
                  })}
                  accessibilityLabel={`${obra.title}. ${subtitulo}. Abrir página`}
                  onPress={() => router.push(rotaParaCredito(obra))}
                />
              </View>
            );
          })}
        </View>
      </View>
    ) : null;

  return (
    <ShellWeb abaAtiva="buscar">
      <SafeAreaView
        edges={['top', 'bottom']}
        style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={estilos.conteudoScroll}
        >
          <View style={[estilos.container, estiloContainerResponsivo]}>
            <BotaoVoltar onPress={voltar} ehDesktop={ehDesktop} />

            <View
              style={[
                ehDesktop ? estilos.cabecalhoDesktop : estilos.cabecalhoMobile,
                { gap: ehDesktop ? 40 : 16 },
              ]}
            >
              <View
                style={[
                  estilos.molduraFoto,
                  { borderRadius: ehDesktop ? tema.raio.cartao : 48 },
                ]}
              >
                <Poster
                  caminho={pessoa.profilePath}
                  largura={ehDesktop ? 240 : 96}
                  altura={ehDesktop ? 320 : 96}
                  circular={!ehDesktop}
                  textoAlternativo={`Foto de ${pessoa.name}`}
                />
              </View>

              <View style={estilos.infoPrincipal}>
                <Text
                  style={[
                    estilos.nomePessoa,
                    {
                      fontSize: ehDesktop ? 52 : 28,
                      lineHeight: ehDesktop ? 56 : 32,
                    },
                    estiloTitulo,
                  ]}
                >
                  {pessoa.name}
                </Text>

                <Text
                  style={[
                    estilos.nascimento,
                    {
                      fontSize: ehDesktop ? 17 : 14,
                      color: tema.cor.textoSuave,
                      fontFamily: tema.fonte.texto,
                      fontVariant: ['tabular-nums'],
                    },
                  ]}
                >
                  {linhaNascimento}
                </Text>

                {ehDesktop && temBiografia ? (
                  <BlocoTraduzivel
                    textoOriginal={pessoa.biography}
                    precisaTraduzir={pessoa.biographyNeedsTranslation}
                    aoTraduzir={(texto) => traduzir.mutateAsync(texto)}
                    estiloTexto={{ color: tema.cor.textoSuave }}
                  />
                ) : null}

                {ehDesktop ? blocoConhecidoPor : null}
              </View>
            </View>

            {!ehDesktop && temBiografia ? (
              <BlocoTraduzivel
                textoOriginal={pessoa.biography}
                precisaTraduzir={pessoa.biographyNeedsTranslation}
                aoTraduzir={(texto) => traduzir.mutateAsync(texto)}
                estiloTexto={{ color: tema.cor.textoSuave }}
              />
            ) : null}

            {!ehDesktop ? blocoConhecidoPor : null}

            <View style={estilos.secaoFilmografia}>
              <View style={estilos.cabecalhoSecao}>
                <Text
                  style={[
                    estilos.subtituloSecao,
                    { fontSize: ehDesktop ? 22 : 18 },
                    estiloTitulo,
                  ]}
                >
                  Filmografia
                </Text>
                <Text
                  style={[
                    estilos.subtituloFilmografia,
                    { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                  ]}
                >
                  Filmes e séries, do mais novo para o mais antigo.
                </Text>
              </View>

              <Cartao style={estilos.filmografiaCartao}>
                {filmografia.length === 0 ? (
                  <Text
                    style={[
                      estilos.textoVazio,
                      { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                    ]}
                  >
                    Nenhum crédito encontrado para esta pessoa.
                  </Text>
                ) : ehDesktop ? (
                  <View>
                    <View
                      style={[
                        estilos.tabelaCabecalho,
                        { borderBottomColor: tema.cor.textoSuave },
                      ]}
                    >
                      <Text
                        style={[
                          estilos.thTexto,
                          estilos.colAno,
                          {
                            color: tema.cor.textoSuave,
                            fontFamily: tema.fonte.textoSemi,
                          },
                        ]}
                      >
                        Ano
                      </Text>
                      <Text
                        style={[
                          estilos.thTexto,
                          estilos.colTitulo,
                          {
                            color: tema.cor.textoSuave,
                            fontFamily: tema.fonte.textoSemi,
                          },
                        ]}
                      >
                        Título
                      </Text>
                      <Text
                        style={[
                          estilos.thTexto,
                          estilos.colTipo,
                          {
                            color: tema.cor.textoSuave,
                            fontFamily: tema.fonte.textoSemi,
                          },
                        ]}
                      >
                        Tipo
                      </Text>
                      <Text
                        style={[
                          estilos.thTexto,
                          estilos.colPersonagem,
                          {
                            color: tema.cor.textoSuave,
                            fontFamily: tema.fonte.textoSemi,
                          },
                        ]}
                      >
                        Personagem
                      </Text>
                      <Text
                        style={[
                          estilos.thTexto,
                          estilos.colVoce,
                          estilos.textoAlinhadoDireita,
                          {
                            color: tema.cor.textoSuave,
                            fontFamily: tema.fonte.textoSemi,
                          },
                        ]}
                      >
                        Você
                      </Text>
                    </View>

                    {filmografia.map((credito, indice) => {
                      const anoTexto = credito.year !== null ? String(credito.year) : '–';
                      const tipoTexto = rotuloTipoCredito(credito.mediaType);
                      const papelTexto = credito.role || '–';
                      const estadoUsuario = resolverEstadoFilmografia(
                        credito.mediaType,
                        credito.tmdbId,
                        estadoTitulos.mapaEstados,
                      );
                      const ehUltima = indice === filmografia.length - 1;

                      return (
                        <Pressable
                          key={`${credito.mediaType}-${credito.tmdbId}`}
                          testID="filmografia-linha"
                          accessibilityRole="button"
                          accessibilityLabel={`${credito.title}, ${anoTexto}, ${tipoTexto}`}
                          onPress={() => router.push(rotaParaCredito(credito))}
                          style={({ pressed }) => [
                            estilos.tabelaLinha,
                            !ehUltima && {
                              borderBottomWidth: 1,
                              borderBottomColor: tema.cor.borda,
                            },
                            pressed && estilos.pressionado,
                          ]}
                        >
                          <Text
                            style={[
                              estilos.colAno,
                              estilos.celulaAno,
                              {
                                color: tema.cor.textoSuave,
                                fontFamily: tema.fonte.textoSemi,
                                fontVariant: ['tabular-nums'],
                              },
                            ]}
                          >
                            {anoTexto}
                          </Text>
                          <Text
                            numberOfLines={2}
                            style={[
                              estilos.colTitulo,
                              estilos.celulaTitulo,
                              { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                            ]}
                          >
                            {credito.title}
                          </Text>
                          <Text
                            style={[
                              estilos.colTipo,
                              estilos.celulaSecundaria,
                              {
                                color: tema.cor.textoSuave,
                                fontFamily: tema.fonte.texto,
                              },
                            ]}
                          >
                            {tipoTexto}
                          </Text>
                          <Text
                            numberOfLines={2}
                            style={[
                              estilos.colPersonagem,
                              estilos.celulaSecundaria,
                              {
                                color: tema.cor.textoSuave,
                                fontFamily: tema.fonte.texto,
                              },
                            ]}
                          >
                            {papelTexto}
                          </Text>
                          <View style={[estilos.colVoce, estilos.celulaVoceLinha]}>
                            {estadoUsuario && estadoUsuario !== 'Quero assistir' ? (
                              <IconeOlho cor={tema.cor.destaqueTexto} tamanho={15} />
                            ) : null}
                            <Text
                              numberOfLines={1}
                              style={[
                                estilos.celulaVoce,
                                estilos.textoAlinhadoDireita,
                                {
                                  color: tema.cor.destaqueTexto,
                                  fontFamily: tema.fonte.textoNegrito,
                                  fontVariant: ['tabular-nums'],
                                },
                              ]}
                            >
                              {estadoUsuario ?? ''}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : (
                  <View>
                    {filmografia.map((credito, indice) => {
                      const anoTexto = credito.year !== null ? String(credito.year) : '–';
                      const tipoTexto = rotuloTipoCredito(credito.mediaType);
                      const papelTexto = credito.role;
                      const estadoUsuario = resolverEstadoFilmografia(
                        credito.mediaType,
                        credito.tmdbId,
                        estadoTitulos.mapaEstados,
                      );
                      const ehUltima = indice === filmografia.length - 1;

                      return (
                        <Pressable
                          key={`${credito.mediaType}-${credito.tmdbId}`}
                          testID="filmografia-linha"
                          accessibilityRole="button"
                          accessibilityLabel={`${credito.title}, ${anoTexto}, ${tipoTexto}`}
                          onPress={() => router.push(rotaParaCredito(credito))}
                          style={({ pressed }) => [
                            estilos.linhaMobile,
                            !ehUltima && {
                              borderBottomWidth: 1,
                              borderBottomColor: tema.cor.borda,
                            },
                            pressed && estilos.pressionado,
                          ]}
                        >
                          <Text
                            style={[
                              estilos.anoMobile,
                              {
                                color: tema.cor.textoSuave,
                                fontFamily: tema.fonte.textoSemi,
                                fontVariant: ['tabular-nums'],
                              },
                            ]}
                          >
                            {anoTexto}
                          </Text>
                          <View style={estilos.textoMobile}>
                            <Text
                              numberOfLines={2}
                              style={[
                                estilos.celulaTitulo,
                                {
                                  color: tema.cor.texto,
                                  fontFamily: tema.fonte.textoSemi,
                                },
                              ]}
                            >
                              {credito.title}
                            </Text>
                            <Text
                              numberOfLines={2}
                              style={[
                                estilos.subtituloLinhaMobile,
                                {
                                  color: tema.cor.textoSuave,
                                  fontFamily: tema.fonte.texto,
                                },
                              ]}
                            >
                              {papelTexto ? `${tipoTexto} · ${papelTexto}` : tipoTexto}
                            </Text>
                            {estadoUsuario ? (
                              <View style={estilos.linhaEstadoMobile}>
                                {estadoUsuario !== 'Quero assistir' ? (
                                  <IconeOlho cor={tema.cor.destaqueTexto} tamanho={14} />
                                ) : null}
                                <Text
                                  numberOfLines={1}
                                  style={[
                                    estilos.estadoLinhaMobile,
                                    {
                                      color: tema.cor.destaqueTexto,
                                      fontFamily: tema.fonte.textoNegrito,
                                      fontVariant: ['tabular-nums'],
                                    },
                                  ]}
                                >
                                  {estadoUsuario}
                                </Text>
                              </View>
                            ) : null}
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </Cartao>
            </View>
          </View>
        </ScrollView>

        <FolhaEpisodio {...acoesCard.folhaEpisodio} />
        <ModalClassificarRapido
          item={acoesCard.itemClassificar}
          seloDado={
            acoesCard.itemClassificar
              ? acoesCard.meusSelos.temSelo(
                  acoesCard.itemClassificar.mediaType,
                  acoesCard.itemClassificar.tmdbId,
                )
              : false
          }
          aoFechar={acoesCard.fecharClassificar}
        />
      </SafeAreaView>
    </ShellWeb>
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
  containerEstado: {
    flex: 1,
    width: '100%',
    maxWidth: 1160,
    alignSelf: 'center',
  },
  estadoCentral: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  botaoVoltar: {
    minWidth: 44,
    minHeight: 44,
    alignSelf: 'flex-start',
    borderWidth: 1,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  botaoVoltarMobile: {
    width: 44,
    height: 44,
    paddingHorizontal: 0,
  },
  textoVoltar: {
    fontSize: 15,
  },
  pressionado: {
    opacity: 0.85,
  },
  cabecalhoDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  cabecalhoMobile: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  molduraFoto: {
    overflow: 'hidden',
  },
  infoPrincipal: {
    flex: 1,
    minWidth: 0,
    width: '100%',
    gap: 14,
  },
  nomePessoa: {
    fontSize: 30,
  },
  nascimento: {
    lineHeight: 24,
  },
  blocoConhecido: {
    gap: 14,
    marginTop: 6,
  },
  gradeConhecido: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  conhecidoCard: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    minHeight: 44,
    gap: 6,
  },
  conhecidoCardDesktop: {
    maxWidth: 170,
  },
  conhecidoTitulo: {
    fontSize: 14,
    lineHeight: 19,
  },
  conhecidoSubtitulo: {
    fontSize: 13,
  },
  secaoFilmografia: {
    gap: 14,
  },
  cabecalhoSecao: {
    gap: 4,
  },
  subtituloSecao: {
    fontSize: 18,
  },
  subtituloFilmografia: {
    fontSize: 15,
  },
  filmografiaCartao: {
    paddingVertical: 4,
    paddingHorizontal: 16,
  },
  textoVazio: {
    fontSize: 15,
    paddingVertical: 16,
  },
  tabelaCabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    paddingVertical: 12,
    gap: 12,
  },
  thTexto: {
    fontSize: 13,
  },
  tabelaLinha: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  colAno: {
    width: '10%',
    minWidth: 52,
  },
  colTitulo: {
    width: '32%',
    minWidth: 0,
  },
  colTipo: {
    width: '12%',
    minWidth: 58,
  },
  colPersonagem: {
    width: '26%',
    minWidth: 0,
  },
  colVoce: {
    flex: 1,
    minWidth: 96,
  },
  celulaVoceLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  textoAlinhadoDireita: {
    textAlign: 'right',
  },
  celulaVoce: {
    fontSize: 13,
  },
  celulaAno: {
    fontSize: 15,
  },
  celulaTitulo: {
    fontSize: 15,
  },
  celulaSecundaria: {
    fontSize: 14,
    lineHeight: 20,
  },
  linhaMobile: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    gap: 12,
  },
  anoMobile: {
    width: 48,
    fontSize: 14,
    paddingTop: 2,
  },
  textoMobile: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  subtituloLinhaMobile: {
    fontSize: 13,
    lineHeight: 18,
  },
  linhaEstadoMobile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  estadoLinhaMobile: {
    fontSize: 13,
    lineHeight: 18,
  },
  mensagemSuave: {
    fontSize: 15,
    textAlign: 'center',
  },
  mensagemErro: {
    fontSize: 16,
    textAlign: 'center',
  },
});
