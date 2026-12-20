import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Botao } from '../src/componentes/Botao';
import { Cartao } from '../src/componentes/Cartao';
import { IconeVoltar } from '../src/componentes/Icones';
import { ShellWeb } from '../src/componentes/ShellWeb';
import {
  coletarDadosAparelho,
  escolherPrintReporte,
  useEnviarReporte,
  type PrintSelecionado,
} from '../src/dados/consultas/reportes';
import { useTema } from '../src/temas/ThemeProvider';
import { useResponsivo } from '../src/temas/useResponsivo';

const MIN_CARACTERES_DESCRICAO = 10;

function normalizarParametro(valor: string | string[] | undefined): string {
  if (Array.isArray(valor)) {
    return valor[0] ?? '';
  }
  return valor ?? '';
}

/** Tela de reporte de problemas do beta (`/reportar?tela=&erro=`). */
export default function ReportarScreen() {
  const { tema, temaId } = useTema();
  const { largura, altura, ehDesktop } = useResponsivo();
  const router = useRouter();
  const params = useLocalSearchParams<{ tela?: string; erro?: string }>();

  const enviarReporte = useEnviarReporte();

  const telaInicial = normalizarParametro(params.tela).trim() || 'Geral';
  const erroInicial = normalizarParametro(params.erro).trim() || null;

  const [descricao, setDescricao] = useState('');
  const [tela, setTela] = useState(telaInicial);
  const [print, setPrint] = useState<PrintSelecionado | null>(null);
  const [mostrarDadosAparelho, setMostrarDadosAparelho] = useState(false);
  const [erroAcao, setErroAcao] = useState<string | null>(null);
  const [reporteEnviadoId, setReporteEnviadoId] = useState<number | null>(null);

  const dadosAparelho = useMemo(
    () =>
      coletarDadosAparelho({
        temaId,
        largura,
        altura,
        codigoErro: erroInicial,
      }),
    [altura, erroInicial, largura, temaId],
  );

  const caracteresAtual = descricao.trim().length;
  const caracteresFaltando = Math.max(0, MIN_CARACTERES_DESCRICAO - caracteresAtual);
  const podeEnviar = caracteresFaltando === 0 && !enviarReporte.isPending;

  function voltar() {
    if (typeof router.canGoBack === 'function' && router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/ajustes');
  }

  async function aoAnexarPrint() {
    setErroAcao(null);
    try {
      const selecionado = await escolherPrintReporte();
      if (selecionado) {
        setPrint(selecionado);
      }
    } catch (erro) {
      setErroAcao(
        erro instanceof Error
          ? erro.message
          : 'Não foi possível selecionar o print agora.',
      );
    }
  }

  async function aoEnviar() {
    if (!podeEnviar) return;
    setErroAcao(null);
    try {
      const resposta = await enviarReporte.mutateAsync({
        screen: tela,
        description: descricao,
        errorCode: erroInicial,
        print,
        deviceInfo: dadosAparelho,
      });
      setReporteEnviadoId(resposta.id);
    } catch (erro) {
      setErroAcao(
        erro instanceof Error
          ? erro.message
          : 'Não foi possível enviar o reporte agora. Verifique sua conexão.',
      );
    }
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

  return (
    <ShellWeb abaAtiva="ajustes">
      <SafeAreaView
        edges={['top', 'bottom']}
        style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={estilos.conteudoScroll}
        >
          <View
            style={[
              estilos.container,
              {
                paddingHorizontal: ehDesktop ? 48 : 20,
                paddingTop: ehDesktop ? 36 : 20,
                gap: ehDesktop ? 24 : 18,
              },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Voltar"
              onPress={voltar}
              style={({ pressed }) => [
                estilos.botaoVoltar,
                {
                  backgroundColor: tema.cor.superficie,
                  borderColor: tema.cor.borda,
                  borderRadius: tema.raio.botao,
                },
                pressed && estilos.pressionado,
              ]}
            >
              <IconeVoltar cor={tema.cor.texto} />
              <Text
                style={[
                  estilos.textoVoltar,
                  { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                Voltar
              </Text>
            </Pressable>

            <View style={estilos.cabecalho}>
              <Text
                style={[estilos.titulo, { fontSize: ehDesktop ? 36 : 28 }, estiloTitulo]}
              >
                Reportar um problema
              </Text>
              <Text
                style={[
                  estilos.subtitulo,
                  { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                ]}
              >
                Conte o que aconteceu para corrigirmos no beta do Assiste Aí.
              </Text>
            </View>

            {reporteEnviadoId !== null ? (
              <Cartao style={estilos.cartaoSucesso}>
                <Text
                  style={[
                    estilos.tituloSucesso,
                    { color: tema.cor.texto, fontFamily: tema.fonte.titulo },
                  ]}
                >
                  {`Obrigado! Reporte nº ${reporteEnviadoId} enviado.`}
                </Text>
                <Text
                  style={[
                    estilos.descricaoSucesso,
                    { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                  ]}
                >
                  Vamos analisar o registro na Cabine de Projeção.
                </Text>
                <Botao titulo="Voltar" onPress={voltar} />
              </Cartao>
            ) : (
              <Cartao style={estilos.formulario}>
                <View style={estilos.campoGrupo}>
                  <Text
                    style={[
                      estilos.rotulo,
                      { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                    ]}
                  >
                    O que aconteceu
                  </Text>
                  <TextInput
                    accessibilityLabel="O que aconteceu"
                    multiline
                    numberOfLines={4}
                    maxLength={4000}
                    value={descricao}
                    onChangeText={setDescricao}
                    placeholder="Explique o que você tentou fazer e o que deu errado..."
                    placeholderTextColor={tema.cor.textoSuave}
                    textAlignVertical="top"
                    style={[
                      estilos.campoTextoGrande,
                      {
                        backgroundColor: tema.cor.fundo,
                        borderColor: tema.cor.borda,
                        borderRadius: tema.raio.pequeno,
                        color: tema.cor.texto,
                        fontFamily: tema.fonte.texto,
                      },
                    ]}
                  />
                  {caracteresFaltando > 0 ? (
                    <Text
                      style={[
                        estilos.dicaCampo,
                        { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                      ]}
                    >
                      {caracteresFaltando === 1
                        ? 'Falta 1 caractere para liberar o envio (mínimo 10).'
                        : `Faltam ${caracteresFaltando} caracteres para liberar o envio (mínimo 10).`}
                    </Text>
                  ) : null}
                </View>

                <View style={estilos.campoGrupo}>
                  <Text
                    style={[
                      estilos.rotulo,
                      { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                    ]}
                  >
                    Em que tela
                  </Text>
                  <TextInput
                    accessibilityLabel="Em que tela"
                    value={tela}
                    onChangeText={setTela}
                    placeholder="Ex.: Bilheteria, Título, Bastidores"
                    placeholderTextColor={tema.cor.textoSuave}
                    maxLength={80}
                    style={[
                      estilos.campoTexto,
                      {
                        backgroundColor: tema.cor.fundo,
                        borderColor: tema.cor.borda,
                        borderRadius: tema.raio.pequeno,
                        color: tema.cor.texto,
                        fontFamily: tema.fonte.texto,
                      },
                    ]}
                  />
                </View>

                <View style={estilos.campoGrupo}>
                  <Text
                    style={[
                      estilos.rotulo,
                      { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                    ]}
                  >
                    Print (opcional, até 5 MB)
                  </Text>
                  <View style={estilos.linhaPrint}>
                    <Botao
                      titulo={print ? 'Trocar print' : 'Anexar print'}
                      variante="secundario"
                      onPress={() => {
                        void aoAnexarPrint();
                      }}
                    />
                    {print ? (
                      <>
                        <Text
                          numberOfLines={1}
                          style={[
                            estilos.nomePrint,
                            { color: tema.cor.texto, fontFamily: tema.fonte.texto },
                          ]}
                        >
                          {print.nomeArquivo}
                        </Text>
                        <Botao
                          titulo="Remover"
                          variante="secundario"
                          onPress={() => setPrint(null)}
                        />
                      </>
                    ) : null}
                  </View>
                </View>

                <View
                  style={[
                    estilos.blocoAparelho,
                    {
                      borderColor: tema.cor.borda,
                      borderRadius: tema.raio.pequeno,
                      backgroundColor: tema.cor.fundo,
                    },
                  ]}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Dados do aparelho"
                    accessibilityState={{ expanded: mostrarDadosAparelho }}
                    onPress={() => setMostrarDadosAparelho((v) => !v)}
                    style={estilos.cabecalhoAparelho}
                  >
                    <Text
                      style={[
                        estilos.rotuloAparelho,
                        { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                      ]}
                    >
                      Dados do aparelho (enviados juntos, sem senha)
                    </Text>
                    <Text
                      style={{
                        color: tema.cor.destaqueTexto,
                        fontFamily: tema.fonte.textoSemi,
                      }}
                    >
                      {mostrarDadosAparelho ? 'Ocultar' : 'Ver'}
                    </Text>
                  </Pressable>

                  {mostrarDadosAparelho ? (
                    <Text
                      style={[
                        estilos.jsonAparelho,
                        { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                      ]}
                    >
                      {JSON.stringify(dadosAparelho, null, 2)}
                    </Text>
                  ) : null}
                </View>

                {erroAcao ? (
                  <Text
                    accessibilityRole="alert"
                    style={[
                      estilos.erroTexto,
                      { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoSemi },
                    ]}
                  >
                    {erroAcao}
                  </Text>
                ) : null}

                <View style={estilos.rodapeEnvio}>
                  <Botao
                    titulo="Enviar reporte"
                    desabilitado={!podeEnviar}
                    carregando={enviarReporte.isPending}
                    onPress={() => {
                      void aoEnviar();
                    }}
                  />
                </View>
              </Cartao>
            )}
          </View>
        </ScrollView>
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
    maxWidth: 760,
    alignSelf: 'center',
  },
  botaoVoltar: {
    alignSelf: 'flex-start',
    minHeight: 44,
    paddingHorizontal: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  textoVoltar: {
    fontSize: 14,
    fontWeight: '600',
  },
  cabecalho: {
    gap: 4,
  },
  titulo: {
    fontSize: 28,
  },
  subtitulo: {
    fontSize: 15,
    lineHeight: 22,
  },
  formulario: {
    padding: 20,
    gap: 18,
  },
  campoGrupo: {
    gap: 6,
  },
  rotulo: {
    fontSize: 14,
    fontWeight: '600',
  },
  campoTexto: {
    minHeight: 46,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 15,
  },
  campoTextoGrande: {
    minHeight: 112,
    borderWidth: 1,
    padding: 12,
    fontSize: 15,
  },
  dicaCampo: {
    fontSize: 12,
  },
  linhaPrint: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
  },
  nomePrint: {
    fontSize: 13,
    maxWidth: 220,
  },
  blocoAparelho: {
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  cabecalhoAparelho: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rotuloAparelho: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  jsonAparelho: {
    fontSize: 12,
    lineHeight: 18,
  },
  erroTexto: {
    fontSize: 14,
  },
  rodapeEnvio: {
    alignItems: 'flex-start',
  },
  cartaoSucesso: {
    padding: 24,
    alignItems: 'flex-start',
    gap: 12,
  },
  tituloSucesso: {
    fontSize: 20,
    fontWeight: '700',
  },
  descricaoSucesso: {
    fontSize: 15,
    lineHeight: 22,
  },
  pressionado: {
    opacity: 0.85,
  },
});
