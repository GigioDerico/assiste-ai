import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Botao } from '../../src/componentes/Botao';
import { Cartao } from '../../src/componentes/Cartao';
import { LogoTmdb } from '../../src/componentes/LogoTmdb';
import {
  useAtualizarPerfil,
  usePerfil,
} from '../../src/dados/consultas/perfil';
import { useSession } from '../../src/dados/sessao';
import { LISTA_TEMAS } from '../../src/temas/indice';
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

/** Tela 7 · Ajustes: seleção dos 4 temas, switch de tradução, conta e créditos TMDB/OMDb (A1–A5). */
export default function AjustesScreen() {
  const { tema, temaId } = useTema();
  const { ehDesktop } = useResponsivo();
  const { sessao, sair } = useSession();
  const perfil = usePerfil();
  const atualizarPerfil = useAtualizarPerfil();
  const [erroAcao, setErroAcao] = useState<string | null>(null);
  const [saindo, setSaindo] = useState(false);

  const colunasTemas = ehDesktop ? 4 : 2;
  const linhasTemas = useMemo(
    () => agruparEmLinhas(LISTA_TEMAS, colunasTemas),
    [colunasTemas],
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
              paddingTop: ehDesktop ? 36 : 20,
              gap: ehDesktop ? 28 : 20,
            },
          ]}
        >
          <Text
            style={[
              estilos.titulo,
              { fontSize: ehDesktop ? 40 : 30 },
              estiloTituloSecao,
            ]}
          >
            Ajustes
          </Text>

          <View style={estilos.colunaSecoes}>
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

              <View style={estilos.gradeTemas}>
                {linhasTemas.map((linha, indiceLinha) => {
                  const espacosVazios = colunasTemas - linha.length;

                  return (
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
                      {Array.from({ length: espacosVazios }, (_, idx) => (
                        <View key={`vazio-t-${idx}`} style={estilos.cartaoTemaVazio} />
                      ))}
                    </View>
                  );
                })}
              </View>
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
                Conta
              </Text>
              <Cartao style={estilos.cartaoConta}>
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

                <Botao
                  titulo="Sair"
                  variante="secundario"
                  onPress={() => {
                    void aoSair();
                  }}
                  carregando={saindo}
                />
              </Cartao>
            </View>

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
                  This product uses the TMDB API but is not endorsed or certified by
                  TMDB.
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
  titulo: {
    fontSize: 30,
  },
  colunaSecoes: {
    maxWidth: 920,
    width: '100%',
    gap: 32,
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
    gap: 14,
  },
  cartaoTema: {
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
  },
  cartaoTemaVazio: {
    flex: 1,
    minWidth: 0,
  },
  previewTema: {
    height: 88,
    padding: 12,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  previewBloco: {
    width: 36,
    height: 54,
    borderRadius: 6,
  },
  previewBlocoSuave: {
    opacity: 0.55,
  },
  previewPonto: {
    width: 20,
    height: 20,
    borderRadius: 10,
    marginLeft: 'auto',
  },
  infoTema: {
    padding: 14,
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
  cartaoLinha: {
    minHeight: 64,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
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
  contaInfo: {
    gap: 2,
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
  pressionado: {
    opacity: 0.85,
  },
});
