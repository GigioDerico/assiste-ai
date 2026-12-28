import React, { useContext, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { QueryClientContext } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvatarUsuario } from '../../src/componentes/AvatarUsuario';
import { Botao } from '../../src/componentes/Botao';
import { Cartao } from '../../src/componentes/Cartao';
import { IconeProjetor, IconeSair } from '../../src/componentes/Icones';
import { LogoTmdb } from '../../src/componentes/LogoTmdb';
import { PicoteVertical } from '../../src/componentes/Picote';
import { SeloDiretor } from '../../src/componentes/SeloDiretor';
import { useAssistidos } from '../../src/dados/consultas/listas';
import { useAtualizarPerfil, usePerfil } from '../../src/dados/consultas/perfil';
import { obterGenerosSelecionados } from '../../src/dominio/generos';
import { useSession } from '../../src/dados/sessao';
import { formatarNotaDecimal } from '../../src/dominio/notas';
import { LISTA_TEMAS } from '../../src/temas/indice';
import {
  ParteDaApresentacao,
  RolagemDaApresentacao,
  useApresentacao,
} from '../../src/componentes/ParteDaApresentacao';
import { useTema } from '../../src/temas/ThemeProvider';
import type { Tema } from '../../src/temas/tokens';
import { useResponsivo } from '../../src/temas/useResponsivo';

function agruparEmLinhas<T>(itens: readonly T[], colunas: number): T[][] {
  const linhas: T[][] = [];
  for (let i = 0; i < itens.length; i += colunas) {
    linhas.push(itens.slice(i, i + colunas));
  }
  return linhas;
}

function ResumoEstatisticasMobile() {
  const { tema } = useTema();
  const assistidos = useAssistidos();
  const media =
    assistidos.mediaNotas !== null ? formatarNotaDecimal(assistidos.mediaNotas) : null;
  const texto =
    media !== null
      ? `${assistidos.total} assistidos · média ${media}`
      : `${assistidos.total} assistidos`;

  return (
    <Text
      style={[
        estilos.resumoCarteirinha,
        {
          color: tema.cor.textoSuave,
          fontFamily: tema.fonte.texto,
          fontVariant: ['tabular-nums'],
        },
      ]}
    >
      {texto}
    </Text>
  );
}

/** Tela 7 · Ajustes: carteirinha no mobile, seleção dos 4 temas, switch de tradução, conta e créditos TMDB/OMDb. */
export default function AjustesScreen() {
  const { tema, temaId } = useTema();
  const { ehDesktop } = useResponsivo();
  const { sessao, sair } = useSession();
  const router = useRouter();
  const queryClient = useContext(QueryClientContext);
  const perfil = usePerfil();
  const atualizarPerfil = useAtualizarPerfil();
  const [erroAcao, setErroAcao] = useState<string | null>(null);
  const [saindo, setSaindo] = useState(false);

  const linhasTemas = useMemo(
    () => (ehDesktop ? agruparEmLinhas(LISTA_TEMAS, 4) : []),
    [ehDesktop],
  );

  const estiloTituloSecao = useMemo(
    () => ({
      color: tema.cor.texto,
      fontFamily: tema.fonte.titulo,
      fontWeight: tema.fonte.tituloPeso,
      textTransform: tema.fonte.tituloTransform,
      letterSpacing: tema.fonte.tituloEspacamento,
    }),
    [tema],
  );

  async function escolherTema(itemTema: Tema) {
    setErroAcao(null);
    try {
      await atualizarPerfil.mutateAsync({ theme: itemTema.id });
    } catch {
      setErroAcao('Não foi possível salvar seu tema na conta agora.');
    }
  }

  async function alternarTraduzir(novoValor: boolean) {
    setErroAcao(null);
    try {
      await atualizarPerfil.mutateAsync({ showTranslate: novoValor });
    } catch {
      setErroAcao('Não foi possível atualizar a preferência de tradução.');
    }
  }

  async function alternarAssistindo(showWatching: boolean) {
    setErroAcao(null);
    try {
      await atualizarPerfil.mutateAsync({ showWatching });
    } catch {
      setErroAcao('Não foi possível atualizar essa preferência.');
    }
  }

  async function aoSair() {
    if (saindo) {
      return;
    }
    setErroAcao(null);
    setSaindo(true);
    try {
      await sair();
    } catch {
      setErroAcao('Não foi possível sair da conta agora.');
    } finally {
      setSaindo(false);
    }
  }

  const emailUsuario = sessao?.user?.email ?? 'Conta conectada';
  const { nomeExibicao } = perfil;
  const { rever } = useApresentacao();

  return (
    <SafeAreaView
      edges={['top']}
      style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
    >
      <RolagemDaApresentacao
        showsVerticalScrollIndicator={false}
        contentContainerStyle={estilos.conteudoScroll}
      >
        <View
          style={[
            estilos.container,
            {
              paddingHorizontal: ehDesktop ? 48 : 20,
              paddingTop: ehDesktop ? 36 : 24,
              gap: ehDesktop ? 28 : 20,
            },
          ]}
        >
          <View style={estilos.cabecalhoSecao}>
            <Text
              style={[
                estilos.titulo,
                { fontSize: ehDesktop ? 40 : 30 },
                estiloTituloSecao,
              ]}
            >
              Bastidores
            </Text>
            <Text
              style={[
                estilos.descricaoSecao,
                { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
              ]}
            >
              Ajustes do app: tema, tradução e conta.
            </Text>
          </View>

          <View style={estilos.colunaSecoes}>
            {!ehDesktop ? (
              <View style={estilos.blocoMobilePerfil}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Abrir perfil de ${nomeExibicao}`}
                  onPress={() => router.push('/perfil')}
                  style={({ pressed }) => [
                    estilos.carteirinhaMobile,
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
                      estilos.canhotoMobile,
                      { backgroundColor: tema.cor.destaque },
                    ]}
                  >
                    <AvatarUsuario
                      nome={nomeExibicao}
                      avatarUrl={perfil.avatarUrl}
                      tamanho={52}
                      invertido
                    />
                    <Text
                      style={[
                        estilos.rotuloSocioMobile,
                        {
                          color: tema.cor.sobreDestaque,
                          fontFamily: tema.fonte.textoNegrito,
                        },
                      ]}
                    >
                      SÓCIO
                    </Text>
                    {perfil.ehDiretor ? <SeloDiretor invertido compacto /> : null}
                  </View>

                  <PicoteVertical tamanhoCorte={16} />

                  <View style={estilos.corpoCarteirinhaMobile}>
                    <Text
                      style={[
                        estilos.sobretituloCarteirinha,
                        {
                          color: tema.cor.textoSuave,
                          fontFamily: tema.fonte.textoNegrito,
                        },
                      ]}
                    >
                      CARTEIRINHA
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        estilos.nomeCarteirinhaMobile,
                        { color: tema.cor.texto, fontFamily: tema.fonte.titulo },
                      ]}
                    >
                      {nomeExibicao}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        estilos.emailCarteirinhaMobile,
                        { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                      ]}
                    >
                      {emailUsuario}
                    </Text>
                    {queryClient ? <ResumoEstatisticasMobile /> : null}
                  </View>
                </Pressable>

                <Botao
                  titulo="Sair do app"
                  variante="secundario"
                  carregando={saindo}
                  icone={<IconeSair cor={tema.cor.destaqueTexto} tamanho={18} />}
                  onPress={() => {
                    void aoSair();
                  }}
                />
              </View>
            ) : null}

            <ParteDaApresentacao parte="imdb">
              <View style={estilos.secao}>
                <Text
                  style={[
                    estilos.subtituloSecao,
                    { fontSize: ehDesktop ? 22 : 18 },
                    estiloTituloSecao,
                  ]}
                >
                  Seus dados
                </Text>
                <Botao
                  titulo="Importar do IMDb"
                  variante="secundario"
                  onPress={() => router.push('/importar' as never)}
                />
              </View>
            </ParteDaApresentacao>

            <View style={estilos.secao}>
              <Text
                style={[
                  estilos.subtituloSecao,
                  { fontSize: ehDesktop ? 22 : 18 },
                  estiloTituloSecao,
                ]}
              >
                Gêneros favoritos
              </Text>
              <Cartao
                style={[estilos.cartaoLinha, !ehDesktop && estilos.cartaoEmpilhado]}
              >
                <Text
                  style={[
                    estilos.textoPreferencia,
                    !ehDesktop && estilos.textoEmpilhado,
                    { color: tema.cor.texto, fontFamily: tema.fonte.texto },
                  ]}
                >
                  {obterGenerosSelecionados(perfil.favoriteGenres)
                    .map((genero) => genero.nome)
                    .join(', ') || 'Nenhum gênero escolhido.'}
                </Text>
                <Botao
                  titulo="Editar"
                  accessibilityLabel="Editar gêneros"
                  variante="secundario"
                  onPress={() => router.push('/generos')}
                />
              </Cartao>
            </View>

            <View style={estilos.secao}>
              <Text
                style={[
                  estilos.subtituloSecao,
                  { fontSize: ehDesktop ? 22 : 18 },
                  estiloTituloSecao,
                ]}
              >
                Apresentação do app
              </Text>
              <Botao
                titulo="Rever a apresentação"
                variante="secundario"
                onPress={rever}
              />
            </View>

            <View style={estilos.secao}>
              <View style={estilos.cabecalhoSecao}>
                <Text
                  style={[
                    estilos.subtituloSecao,
                    { fontSize: ehDesktop ? 22 : 18 },
                    estiloTituloSecao,
                  ]}
                >
                  Tema
                </Text>
                <Text
                  style={[
                    estilos.descricaoSecao,
                    { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                  ]}
                >
                  Muda cores e fontes de todas as telas na hora e fica guardado na sua
                  conta.
                </Text>
              </View>

              {ehDesktop ? (
                <View style={estilos.gradeTemas}>
                  {linhasTemas.map((linha, indiceLinha) => (
                    <View key={`tema-linha-${indiceLinha}`} style={estilos.linhaTemas}>
                      {linha.map((itemTema) => {
                        const emUso = itemTema.id === temaId;

                        return (
                          <Pressable
                            key={itemTema.id}
                            accessibilityRole="button"
                            accessibilityLabel={`Tema ${itemTema.rotulo}`}
                            accessibilityState={{ selected: emUso }}
                            onPress={() => {
                              void escolherTema(itemTema);
                            }}
                            style={({ pressed }) => [
                              estilos.cartaoTema,
                              {
                                backgroundColor: tema.cor.superficie,
                                borderColor: emUso
                                  ? tema.cor.destaqueTexto
                                  : tema.cor.borda,
                                borderWidth: emUso ? 2 : 1,
                                borderRadius: tema.raio.cartao,
                              },
                              pressed && estilos.pressionado,
                            ]}
                          >
                            <View
                              style={[
                                estilos.previewTema,
                                {
                                  backgroundColor: itemTema.cor.fundo,
                                  borderBottomColor: tema.cor.borda,
                                },
                              ]}
                            >
                              <View
                                style={[
                                  estilos.previewBloco,
                                  { backgroundColor: itemTema.cor.destaque },
                                ]}
                              />
                              <View
                                style={[
                                  estilos.previewBloco,
                                  estilos.previewBlocoSuave,
                                  { backgroundColor: itemTema.cor.destaque },
                                ]}
                              />
                              <View
                                style={[
                                  estilos.previewPonto,
                                  { backgroundColor: itemTema.extras.logo.brilho },
                                ]}
                              />
                            </View>

                            <View style={estilos.infoTema}>
                              <Text
                                style={[
                                  estilos.rotuloTema,
                                  {
                                    color: tema.cor.texto,
                                    fontFamily: tema.fonte.textoSemi,
                                  },
                                ]}
                              >
                                {itemTema.rotulo}
                              </Text>
                              <Text
                                style={[
                                  estilos.descricaoTema,
                                  {
                                    color: tema.cor.textoSuave,
                                    fontFamily: tema.fonte.texto,
                                  },
                                ]}
                              >
                                {itemTema.descricao}
                              </Text>
                              <Text
                                style={[
                                  estilos.marcaEmUso,
                                  {
                                    color: tema.cor.destaqueTexto,
                                    fontFamily: tema.fonte.textoNegrito,
                                  },
                                ]}
                              >
                                {emUso ? 'Em uso' : ' '}
                              </Text>
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                  ))}
                </View>
              ) : (
                <View style={estilos.listaTemasMobile}>
                  {LISTA_TEMAS.map((itemTema) => {
                    const emUso = itemTema.id === temaId;

                    return (
                      <Pressable
                        key={itemTema.id}
                        accessibilityRole="button"
                        accessibilityLabel={`Tema ${itemTema.rotulo}`}
                        accessibilityState={{ selected: emUso }}
                        onPress={() => {
                          void escolherTema(itemTema);
                        }}
                        style={({ pressed }) => [
                          estilos.linhaTemaMobile,
                          {
                            backgroundColor: tema.cor.superficie,
                            borderColor: emUso ? tema.cor.destaqueTexto : tema.cor.borda,
                            borderWidth: emUso ? 2 : 1,
                            borderRadius: tema.raio.pequeno,
                          },
                          pressed && estilos.pressionado,
                        ]}
                      >
                        <View style={estilos.amostraCoresMobile}>
                          <View
                            style={[
                              estilos.faixaCorMobile,
                              { backgroundColor: itemTema.cor.fundo },
                            ]}
                          />
                          <View
                            style={[
                              estilos.faixaCorMobile,
                              { backgroundColor: itemTema.cor.destaque },
                            ]}
                          />
                          <View
                            style={[
                              estilos.faixaCorMobile,
                              { backgroundColor: itemTema.cor.cartao },
                            ]}
                          />
                        </View>

                        <View style={estilos.textoTemaMobile}>
                          <Text
                            style={[
                              estilos.rotuloTema,
                              { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                            ]}
                          >
                            {itemTema.rotulo}
                          </Text>
                          <Text
                            numberOfLines={1}
                            style={[
                              estilos.descricaoTema,
                              {
                                color: tema.cor.textoSuave,
                                fontFamily: tema.fonte.texto,
                              },
                            ]}
                          >
                            {itemTema.descricao}
                          </Text>
                        </View>

                        {emUso ? (
                          <Text
                            style={[
                              estilos.marcaEmUsoMobile,
                              {
                                color: tema.cor.destaqueTexto,
                                fontFamily: tema.fonte.textoNegrito,
                              },
                            ]}
                          >
                            Em uso
                          </Text>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>

            {perfil.ehDiretor ? (
              <View style={estilos.secao}>
                <Text
                  style={[
                    estilos.subtituloSecao,
                    { fontSize: ehDesktop ? 22 : 18 },
                    estiloTituloSecao,
                  ]}
                >
                  Administração
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Abrir Cabine de Projeção"
                  onPress={() => router.push('/cabine')}
                  style={({ pressed }) => [
                    estilos.cartaoCabine,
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
                      estilos.faixaCabine,
                      {
                        backgroundColor: tema.cor.destaque,
                        width: ehDesktop ? 76 : 60,
                      },
                    ]}
                  >
                    <IconeProjetor cor={tema.cor.sobreDestaque} tamanho={24} />
                  </View>
                  <PicoteVertical tamanhoCorte={16} />
                  <View style={estilos.corpoCabine}>
                    <Text
                      style={[
                        estilos.tituloCabine,
                        { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
                      ]}
                    >
                      Cabine de Projeção
                    </Text>
                    <Text
                      style={[
                        estilos.descricaoCabine,
                        { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                      ]}
                    >
                      {ehDesktop
                        ? 'Convites, números do app e uso das APIs. Só aparece para o Diretor, o admin do app.'
                        : 'Só para o Diretor (admin)'}
                    </Text>
                  </View>
                  <View
                    style={[
                      estilos.badgeAdminCard,
                      {
                        backgroundColor: tema.cor.destaque,
                        borderRadius: tema.raio.pequeno,
                        marginRight: ehDesktop ? 20 : 12,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        estilos.badgeAdminCardTexto,
                        {
                          color: tema.cor.sobreDestaque,
                          fontFamily: tema.fonte.textoNegrito,
                        },
                      ]}
                    >
                      ADMIN
                    </Text>
                  </View>
                </Pressable>
              </View>
            ) : null}

            <View style={estilos.secao}>
              <Text
                style={[
                  estilos.subtituloSecao,
                  { fontSize: ehDesktop ? 22 : 18 },
                  estiloTituloSecao,
                ]}
              >
                Beta
              </Text>
              <Cartao
                style={[estilos.cartaoLinha, !ehDesktop && estilos.cartaoEmpilhado]}
              >
                <Text
                  style={[
                    estilos.textoPreferencia,
                    !ehDesktop && estilos.textoEmpilhado,
                    { color: tema.cor.texto, fontFamily: tema.fonte.texto },
                  ]}
                >
                  Encontrou algo estranho? Conte para a gente.
                </Text>
                <Botao
                  titulo="Reportar um problema"
                  variante="secundario"
                  onPress={() => router.push('/reportar?tela=Bastidores' as never)}
                />
              </Cartao>
            </View>

            <View style={estilos.secao}>
              <Text
                style={[
                  estilos.subtituloSecao,
                  { fontSize: ehDesktop ? 22 : 18 },
                  estiloTituloSecao,
                ]}
              >
                Leitura
              </Text>
              <Cartao style={estilos.cartaoLinha}>
                <Text
                  style={[
                    estilos.textoPreferencia,
                    { color: tema.cor.texto, fontFamily: tema.fonte.texto },
                  ]}
                >
                  Mostrar botão Traduzir nas resenhas
                </Text>
                <Switch
                  accessibilityRole="switch"
                  accessibilityLabel="Mostrar botão Traduzir nas resenhas"
                  value={perfil.showTranslate}
                  onValueChange={(valor) => {
                    void alternarTraduzir(valor);
                  }}
                  trackColor={{
                    false: tema.cor.borda,
                    true: tema.cor.destaque,
                  }}
                  thumbColor={tema.cor.superficie}
                />
              </Cartao>
            </View>

            <View style={estilos.secao}>
              <Text
                style={[
                  estilos.subtituloSecao,
                  { fontSize: ehDesktop ? 22 : 18 },
                  estiloTituloSecao,
                ]}
              >
                Privacidade
              </Text>
              <Cartao style={estilos.cartaoLinha}>
                <Text
                  style={[
                    estilos.textoPreferencia,
                    { color: tema.cor.texto, fontFamily: tema.fonte.texto },
                  ]}
                >
                  Mostrar o que estou assistindo
                </Text>
                <Switch
                  accessibilityRole="switch"
                  accessibilityLabel="Mostrar o que estou assistindo"
                  value={perfil.showWatching}
                  onValueChange={(valor) => {
                    void alternarAssistindo(valor);
                  }}
                  trackColor={{ false: tema.cor.borda, true: tema.cor.destaque }}
                  thumbColor={tema.cor.superficie}
                />
              </Cartao>
            </View>

            {ehDesktop ? (
              <View style={estilos.secao}>
                <Text
                  style={[estilos.subtituloSecao, { fontSize: 22 }, estiloTituloSecao]}
                >
                  Conta
                </Text>
                <Cartao style={estilos.cartaoConta}>
                  <View style={estilos.contaEsquerda}>
                    <AvatarUsuario
                      nome={nomeExibicao}
                      avatarUrl={perfil.avatarUrl}
                      tamanho={44}
                    />
                    <View style={estilos.contaInfo}>
                      <Text
                        style={[
                          estilos.entrouComo,
                          { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                        ]}
                      >
                        Entrou como
                      </Text>
                      <Text
                        style={[
                          estilos.emailConta,
                          { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                        ]}
                      >
                        {emailUsuario}
                      </Text>
                    </View>
                  </View>

                  <View style={estilos.contaAcoes}>
                    <Botao
                      titulo="Editar perfil"
                      variante="fantasma"
                      onPress={() => router.push('/perfil')}
                    />
                    <Botao
                      titulo="Sair"
                      variante="secundario"
                      onPress={() => {
                        void aoSair();
                      }}
                      carregando={saindo}
                    />
                  </View>
                </Cartao>
              </View>
            ) : null}

            {erroAcao ? (
              <Text
                accessibilityRole="alert"
                style={[
                  estilos.erroInline,
                  { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                {erroAcao}
              </Text>
            ) : null}

            <View style={estilos.secao}>
              <Text
                style={[
                  estilos.subtituloSecao,
                  { fontSize: ehDesktop ? 22 : 18 },
                  estiloTituloSecao,
                ]}
              >
                Fontes dos dados
              </Text>

              <View style={estilos.linhaTmdb}>
                <LogoTmdb />
                <Text
                  style={[
                    estilos.textoCredito,
                    estilos.creditoFlex,
                    { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                  ]}
                >
                  This product uses the TMDB API but is not endorsed or certified by TMDB.
                </Text>
              </View>

              <Text
                style={[
                  estilos.textoCredito,
                  { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                ]}
              >
                Notas do IMDb, Rotten Tomatoes e Metacritic pela OMDb API.
              </Text>
            </View>
          </View>
        </View>
      </RolagemDaApresentacao>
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
  titulo: {
    fontSize: 30,
  },
  colunaSecoes: {
    maxWidth: 920,
    width: '100%',
    gap: 28,
  },
  blocoMobilePerfil: {
    gap: 12,
  },
  carteirinhaMobile: {
    flexDirection: 'row',
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 2,
  },
  canhotoMobile: {
    width: 92,
    paddingVertical: 14,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  rotuloSocioMobile: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  corpoCarteirinhaMobile: {
    flex: 1,
    minWidth: 0,
    padding: 14,
    justifyContent: 'center',
    gap: 2,
  },
  sobretituloCarteirinha: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  nomeCarteirinhaMobile: {
    fontSize: 18,
    fontWeight: '700',
  },
  emailCarteirinhaMobile: {
    fontSize: 13,
  },
  resumoCarteirinha: {
    fontSize: 13,
    marginTop: 2,
  },
  secao: {
    gap: 14,
  },
  cabecalhoSecao: {
    gap: 4,
  },
  subtituloSecao: {
    fontSize: 18,
  },
  descricaoSecao: {
    fontSize: 15,
    lineHeight: 22,
  },
  gradeTemas: {
    gap: 14,
  },
  linhaTemas: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 14,
  },
  cartaoTema: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    overflow: 'hidden',
  },
  previewTema: {
    height: 96,
    padding: 12,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  previewBloco: {
    width: 44,
    height: 64,
    borderRadius: 6,
  },
  previewBlocoSuave: {
    opacity: 0.55,
  },
  previewPonto: {
    width: 22,
    height: 22,
    borderRadius: 11,
    marginLeft: 'auto',
  },
  infoTema: {
    flex: 1,
    padding: 14,
    justifyContent: 'space-between',
    gap: 4,
  },
  rotuloTema: {
    fontSize: 16,
  },
  descricaoTema: {
    fontSize: 13,
    lineHeight: 18,
  },
  marcaEmUso: {
    fontSize: 13,
    marginTop: 4,
    minHeight: 18,
  },
  listaTemasMobile: {
    gap: 10,
  },
  linhaTemaMobile: {
    minHeight: 60,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  amostraCoresMobile: {
    flexDirection: 'row',
    borderRadius: 6,
    overflow: 'hidden',
  },
  faixaCorMobile: {
    width: 14,
    height: 28,
  },
  textoTemaMobile: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  marcaEmUsoMobile: {
    fontSize: 13,
    fontWeight: '700',
  },
  cartaoLinha: {
    minHeight: 64,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  // Celular: ao lado do botão o texto fica com poucos pixels e quebra letra a letra.
  cartaoEmpilhado: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 12,
    paddingVertical: 16,
  },
  textoEmpilhado: {
    flex: 0,
  },
  textoPreferencia: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
  },
  cartaoConta: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 16,
  },
  contaEsquerda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  contaInfo: {
    gap: 2,
  },
  contaAcoes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  entrouComo: {
    fontSize: 13,
  },
  emailConta: {
    fontSize: 16,
  },
  erroInline: {
    fontSize: 14,
  },
  linhaTmdb: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14,
  },
  creditoFlex: {
    flex: 1,
    minWidth: 240,
  },
  textoCredito: {
    fontSize: 14,
    lineHeight: 21,
  },
  cartaoCabine: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 2,
  },
  faixaCabine: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  corpoCabine: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 2,
  },
  tituloCabine: {
    fontSize: 16,
    fontWeight: '700',
  },
  descricaoCabine: {
    fontSize: 13,
    lineHeight: 19,
  },
  badgeAdminCard: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeAdminCardTexto: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  pressionado: {
    opacity: 0.85,
  },
});
