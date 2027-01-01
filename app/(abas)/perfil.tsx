import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvatarUsuario } from '../../src/componentes/AvatarUsuario';
import { Botao } from '../../src/componentes/Botao';
import { Cartao } from '../../src/componentes/Cartao';
import { ColecaoReprises } from '../../src/componentes/ColecaoReprises';
import { IconeCamera, IconeSair } from '../../src/componentes/Icones';
import { PicoteVertical } from '../../src/componentes/Picote';
import { SeloDiretor } from '../../src/componentes/SeloDiretor';
import { useAssistidos, useQueroAssistir } from '../../src/dados/consultas/listas';
import {
  useAtualizarAvatar,
  useAtualizarPerfil,
  usePerfil,
  useRemoverAvatar,
} from '../../src/dados/consultas/perfil';
import { useSession } from '../../src/dados/sessao';
import { obterGenerosSelecionados } from '../../src/dominio/generos';
import { formatarNotaDecimal } from '../../src/dominio/notas';
import { useTema } from '../../src/temas/ThemeProvider';
import { useResponsivo } from '../../src/temas/useResponsivo';

/** Tela de Perfil do usuário: carteirinha de cinéfilo, foto de avatar, nome e logout. */
export default function PerfilScreen() {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();
  const { sessao, sair } = useSession();
  const router = useRouter();
  const perfil = usePerfil();
  const assistidos = useAssistidos();
  const queroAssistir = useQueroAssistir();
  const atualizarPerfil = useAtualizarPerfil();
  const atualizarAvatar = useAtualizarAvatar();
  const removerAvatar = useRemoverAvatar();

  const [nomeDigitado, setNomeDigitado] = useState(perfil.displayName ?? '');
  const [mensagemNome, setMensagemNome] = useState<string | null>(null);
  const [erroAcao, setErroAcao] = useState<string | null>(null);
  const [saindo, setSaindo] = useState(false);

  const nomeDoPerfil = perfil.displayName ?? '';
  const [nomeDoPerfilAnterior, setNomeDoPerfilAnterior] = useState(nomeDoPerfil);
  if (nomeDoPerfilAnterior !== nomeDoPerfil) {
    setNomeDoPerfilAnterior(nomeDoPerfil);
    setNomeDigitado(nomeDoPerfil);
  }

  const emailUsuario = sessao?.user?.email ?? 'Conta conectada';
  const mediaFormatada =
    assistidos.mediaNotas !== null ? formatarNotaDecimal(assistidos.mediaNotas) : null;
  const resumoEstatisticas = [
    assistidos.total === 1 ? '1 assistido' : `${assistidos.total} assistidos`,
    mediaFormatada ? `média ${mediaFormatada}` : null,
    queroAssistir.total === 1 ? '1 na lista' : `${queroAssistir.total} na lista`,
  ]
    .filter(Boolean)
    .join(' · ');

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

  async function aoEscolherFoto() {
    setErroAcao(null);
    setMensagemNome(null);
    try {
      await atualizarAvatar.mutateAsync();
    } catch (erro) {
      setErroAcao(
        erro instanceof Error ? erro.message : 'Não foi possível enviar sua foto agora.',
      );
    }
  }

  async function aoRemoverFoto() {
    setErroAcao(null);
    setMensagemNome(null);
    try {
      await removerAvatar.mutateAsync();
    } catch {
      setErroAcao('Não foi possível remover sua foto agora.');
    }
  }

  async function aoSalvarNome() {
    setErroAcao(null);
    setMensagemNome(null);
    const limpo = nomeDigitado.trim();
    try {
      await atualizarPerfil.mutateAsync({
        displayName: limpo || null,
      });
      setMensagemNome('Nome salvo na sua conta.');
    } catch {
      setErroAcao('Não foi possível salvar seu nome agora.');
    }
  }

  async function aoSair() {
    if (saindo) return;
    setErroAcao(null);
    setSaindo(true);
    try {
      await sair();
    } catch {
      setErroAcao('Não foi possível sair do app agora.');
    } finally {
      setSaindo(false);
    }
  }

  const processandoFoto = atualizarAvatar.isPending || removerAvatar.isPending;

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
              paddingHorizontal: ehDesktop ? 48 : 20,
              paddingTop: ehDesktop ? 36 : 24,
              gap: ehDesktop ? 28 : 20,
            },
          ]}
        >
          <View style={estilos.cabecalhoPagina}>
            <Text
              style={[
                estilos.titulo,
                { fontSize: ehDesktop ? 40 : 30 },
                estiloTituloSecao,
              ]}
            >
              Carteirinha
            </Text>
            <Text
              style={[
                estilos.subtituloPagina,
                { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
              ]}
            >
              Seu perfil de sócio do Assiste Aí.
            </Text>
          </View>

          <View style={estilos.colunaConteudo}>
            <View
              testID="carteirinha-perfil"
              style={[
                estilos.carteirinha,
                {
                  backgroundColor: tema.cor.cartao,
                  borderColor: tema.cor.borda,
                  borderRadius: tema.raio.cartao,
                  shadowColor: tema.extras.sombraCor,
                },
              ]}
            >
              <View
                style={[
                  estilos.canhotoSocio,
                  {
                    backgroundColor: tema.cor.destaque,
                    width: ehDesktop ? 132 : 98,
                  },
                ]}
              >
                <AvatarUsuario
                  nome={perfil.nomeExibicao}
                  avatarUrl={perfil.avatarUrl}
                  tamanho={ehDesktop ? 64 : 52}
                  invertido
                />
                <Text
                  style={[
                    estilos.rotuloSocio,
                    {
                      color: tema.cor.sobreDestaque,
                      fontFamily: tema.fonte.textoNegrito,
                    },
                  ]}
                >
                  SÓCIO
                </Text>
                {perfil.ehDiretor ? (
                  <SeloDiretor invertido compacto={!ehDesktop} />
                ) : null}
              </View>

              <PicoteVertical tamanhoCorte={16} />

              <View style={estilos.corpoCarteirinha}>
                <Text
                  style={[
                    estilos.sobretitulo,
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
                    estilos.nomeCarteirinha,
                    {
                      color: tema.cor.texto,
                      fontFamily: tema.fonte.titulo,
                      fontSize: ehDesktop ? 24 : 20,
                    },
                  ]}
                >
                  {perfil.nomeExibicao}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[
                    estilos.emailCarteirinha,
                    {
                      color: tema.cor.textoSuave,
                      fontFamily: tema.fonte.texto,
                    },
                  ]}
                >
                  {emailUsuario}
                </Text>
                <Text
                  style={[
                    estilos.resumoCarteirinha,
                    {
                      color: tema.cor.texto,
                      fontFamily: tema.fonte.textoSemi,
                      fontVariant: ['tabular-nums'],
                    },
                  ]}
                >
                  {resumoEstatisticas}
                </Text>
              </View>
            </View>

            <ColecaoReprises />

            <Cartao style={estilos.cartaoEdicao}>
              <Text
                style={[
                  estilos.subtituloSecao,
                  { fontSize: ehDesktop ? 22 : 18 },
                  estiloTituloSecao,
                ]}
              >
                Foto e nome
              </Text>

              <View style={estilos.linhaAvatar}>
                <AvatarUsuario
                  nome={perfil.nomeExibicao}
                  avatarUrl={perfil.avatarUrl}
                  tamanho={72}
                />

                <View style={estilos.acoesAvatar}>
                  <View style={estilos.botoesAvatar}>
                    <Botao
                      titulo={perfil.avatarUrl ? 'Alterar foto' : 'Adicionar foto'}
                      variante="secundario"
                      carregando={atualizarAvatar.isPending}
                      desabilitado={processandoFoto}
                      icone={<IconeCamera cor={tema.cor.destaqueTexto} tamanho={18} />}
                      onPress={() => {
                        void aoEscolherFoto();
                      }}
                    />

                    {perfil.avatarUrl ? (
                      <Botao
                        titulo="Remover foto"
                        variante="fantasma"
                        carregando={removerAvatar.isPending}
                        desabilitado={processandoFoto}
                        onPress={() => {
                          void aoRemoverFoto();
                        }}
                      />
                    ) : null}
                  </View>

                  <Text
                    style={[
                      estilos.dicaFoto,
                      { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                    ]}
                  >
                    JPG, PNG ou WebP até 2 MB.
                  </Text>
                </View>
              </View>

              <View style={estilos.campoNome}>
                <Text
                  style={[
                    estilos.rotuloCampo,
                    { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                  ]}
                >
                  Como você quer ser chamado
                </Text>
                <View style={estilos.linhaNomeInput}>
                  <TextInput
                    accessibilityLabel="Como você quer ser chamado"
                    value={nomeDigitado}
                    onChangeText={(texto) => {
                      setNomeDigitado(texto);
                      setMensagemNome(null);
                    }}
                    placeholder="Seu nome"
                    placeholderTextColor={tema.cor.textoSuave}
                    maxLength={80}
                    style={[
                      estilos.inputNome,
                      {
                        backgroundColor: tema.cor.fundo,
                        borderColor: tema.cor.borda,
                        borderRadius: tema.raio.pequeno,
                        color: tema.cor.texto,
                        fontFamily: tema.fonte.texto,
                      },
                    ]}
                  />
                  <Botao
                    titulo="Salvar nome"
                    variante="primario"
                    carregando={atualizarPerfil.isPending}
                    onPress={() => {
                      void aoSalvarNome();
                    }}
                  />
                </View>
                {mensagemNome ? (
                  <Text
                    style={[
                      estilos.feedbackSucesso,
                      { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoSemi },
                    ]}
                  >
                    {mensagemNome}
                  </Text>
                ) : null}
              </View>

              {erroAcao ? (
                <Text
                  accessibilityRole="alert"
                  style={[
                    estilos.feedbackErro,
                    { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoSemi },
                  ]}
                >
                  {erroAcao}
                </Text>
              ) : null}
            </Cartao>

            <Cartao style={estilos.cartaoEdicao}>
              <Text
                style={[
                  estilos.subtituloSecao,
                  { fontSize: ehDesktop ? 22 : 18 },
                  estiloTituloSecao,
                ]}
              >
                Gêneros favoritos
              </Text>
              {perfil.favoriteGenres.length > 0 ? (
                <View style={estilos.listaGeneros}>
                  {obterGenerosSelecionados(perfil.favoriteGenres).map((genero) => (
                    <View
                      key={genero.id}
                      style={[estilos.chipGenero, { borderColor: tema.cor.textoSuave }]}
                    >
                      <Text
                        style={{ color: tema.cor.texto, fontFamily: tema.fonte.texto }}
                      >
                        {genero.nome}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : (
                <Text
                  style={{ color: tema.cor.textoSuave, fontFamily: tema.fonte.texto }}
                >
                  Nenhum gênero escolhido.
                </Text>
              )}
              <Botao
                titulo="Editar"
                accessibilityLabel="Editar gêneros"
                variante="secundario"
                onPress={() => router.push('/generos')}
              />
            </Cartao>

            <View style={estilos.blocoSair}>
              <Text
                style={{
                  color: tema.cor.textoSuave,
                  fontFamily: tema.fonte.texto,
                  fontSize: 13,
                }}
              >
                Para voltar, entre de novo com seu e-mail e senha.
              </Text>
              <Botao
                titulo="Sair do app"
                variante="secundario"
                carregando={saindo}
                icone={
                  saindo ? (
                    <ActivityIndicator size="small" color={tema.cor.destaqueTexto} />
                  ) : (
                    <IconeSair cor={tema.cor.destaqueTexto} tamanho={18} />
                  )
                }
                onPress={() => {
                  void aoSair();
                }}
              />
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
  cabecalhoPagina: {
    gap: 4,
  },
  subtituloPagina: {
    fontSize: 15,
  },
  colunaConteudo: {
    maxWidth: 680,
    width: '100%',
    gap: 20,
  },
  carteirinha: {
    flexDirection: 'row',
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 2,
  },
  canhotoSocio: {
    paddingVertical: 18,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  rotuloSocio: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  corpoCarteirinha: {
    flex: 1,
    minWidth: 0,
    padding: 18,
    justifyContent: 'center',
    gap: 4,
  },
  sobretitulo: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  nomeCarteirinha: {
    fontWeight: '700',
  },
  emailCarteirinha: {
    fontSize: 14,
  },
  resumoCarteirinha: {
    marginTop: 4,
    fontSize: 14,
    fontWeight: '600',
  },
  cartaoEdicao: {
    gap: 20,
    padding: 22,
  },
  subtituloSecao: {
    fontSize: 18,
  },
  linhaAvatar: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 18,
  },
  acoesAvatar: {
    flex: 1,
    minWidth: 200,
    gap: 8,
  },
  botoesAvatar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  dicaFoto: {
    fontSize: 13,
  },
  campoNome: {
    gap: 8,
  },
  rotuloCampo: {
    fontSize: 14,
    fontWeight: '600',
  },
  linhaNomeInput: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    alignItems: 'center',
  },
  inputNome: {
    flex: 1,
    minWidth: 200,
    minHeight: 48,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 16,
  },
  feedbackSucesso: {
    fontSize: 13,
    fontWeight: '600',
  },
  feedbackErro: {
    fontSize: 14,
    fontWeight: '600',
  },
  listaGeneros: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chipGenero: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  blocoSair: {
    paddingTop: 4,
  },
});
