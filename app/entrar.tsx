import React, { type ComponentRef, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextStyle,
  View,
} from 'react-native';

import { Botao } from '../src/componentes/Botao';
import { Cartao } from '../src/componentes/Cartao';
import { Logo } from '../src/componentes/Logo';
import { useSession } from '../src/dados/sessao';
import { normalizarEmail, validarEmail } from '../src/dominio/autenticacao';
import { useTema } from '../src/temas/ThemeProvider';
import { useResponsivo } from '../src/temas/useResponsivo';

const MENSAGEM_EMAIL_INVALIDO = 'Digite um e-mail válido.';
const MENSAGEM_ERRO_INESPERADO =
  'Não foi possível enviar o link agora. Verifique sua conexão e tente novamente.';

const DESTAQUES_ENTRADA: ReadonlyArray<{ titulo: string; descricao: string }> = [
  {
    titulo: 'Busca única',
    descricao: 'Filmes, séries e pessoas num só campo, em português.',
  },
  {
    titulo: 'Todas as notas',
    descricao: 'IMDb, Rotten Tomatoes, Metacritic, TMDB e a sua nota lado a lado.',
  },
  {
    titulo: 'Suas listas',
    descricao: 'Quero assistir, Assistidos e o que você avaliou, sempre à mão.',
  },
];

/** Tela 1 · Entrar: login via magic link sem senha, com layout dividido no desktop (E1, E2, E3). */
export default function EntrarScreen() {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();
  const { enviarLinkAcesso } = useSession();

  const [email, setEmail] = useState('');
  const [emailFocado, setEmailFocado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [mensagemErro, setMensagemErro] = useState<string | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);
  const montadoRef = useRef(true);
  const inputEmailRef = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
    };
  }, []);

  function aoAlterarEmail(novoValor: string) {
    setEmail(novoValor);
    if (mensagemErro) {
      setMensagemErro(null);
    }
    if (mensagemSucesso) {
      setMensagemSucesso(null);
    }
  }

  function usarOutroEmail() {
    setMensagemSucesso(null);
    setMensagemErro(null);
    setEmail('');
    inputEmailRef.current?.focus();
  }

  async function aoEnviar() {
    if (enviando) {
      return;
    }

    const emailNormalizado = normalizarEmail(email);
    if (!validarEmail(emailNormalizado)) {
      setMensagemSucesso(null);
      setMensagemErro(MENSAGEM_EMAIL_INVALIDO);
      return;
    }

    setMensagemErro(null);
    setMensagemSucesso(null);
    setEnviando(true);

    try {
      const resultado = await enviarLinkAcesso(emailNormalizado);
      if (!montadoRef.current) {
        return;
      }

      if (resultado.ok) {
        setMensagemSucesso(resultado.mensagem);
      } else {
        setMensagemErro(resultado.mensagem);
      }
    } catch {
      if (montadoRef.current) {
        setMensagemErro(MENSAGEM_ERRO_INESPERADO);
      }
    } finally {
      if (montadoRef.current) {
        setEnviando(false);
      }
    }
  }

  const formulario = (
    <View style={estilos.formulario}>
      {ehDesktop ? (
        <Text
          style={[
            estilos.tituloCartao,
            {
              color: tema.cor.texto,
              fontFamily: tema.fonte.titulo,
              fontWeight: tema.fonte.tituloPeso,
              textTransform: tema.fonte.tituloTransform,
              letterSpacing: tema.fonte.tituloEspacamento,
            },
          ]}
        >
          Entrar
        </Text>
      ) : null}

      <Text
        nativeID="label-email"
        style={[
          estilos.rotulo,
          {
            color: tema.cor.texto,
            fontFamily: tema.fonte.texto,
          },
        ]}
      >
        Seu e-mail
      </Text>

      <TextInput
        ref={inputEmailRef}
        value={email}
        onChangeText={aoAlterarEmail}
        onFocus={() => setEmailFocado(true)}
        onBlur={() => setEmailFocado(false)}
        placeholder="voce@email.com"
        placeholderTextColor={tema.cor.textoSuave}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        returnKeyType="send"
        onSubmitEditing={() => {
          void aoEnviar();
        }}
        editable={!enviando}
        accessibilityLabel="Seu e-mail"
        style={[
          estilos.campoEmail,
          Platform.OS === 'web'
            ? ({ outlineWidth: 0, outlineStyle: 'none' } as unknown as TextStyle)
            : undefined,
          {
            borderRadius: tema.raio.pequeno,
            borderColor: emailFocado ? tema.cor.destaque : tema.cor.textoSuave,
            borderWidth: emailFocado ? 2 : 1,
            backgroundColor: ehDesktop ? tema.cor.fundo : tema.cor.superficie,
            color: tema.cor.texto,
            fontFamily: tema.fonte.texto,
          },
        ]}
      />

      {mensagemErro ? (
        <Text
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={[
            estilos.mensagemErro,
            {
              color: tema.cor.destaqueTexto,
              fontFamily: tema.fonte.texto,
            },
          ]}
        >
          {mensagemErro}
        </Text>
      ) : null}

      <Botao
        titulo="Receber link de acesso"
        onPress={() => {
          void aoEnviar();
        }}
        carregando={enviando}
      />

      {mensagemSucesso ? (
        <View
          accessibilityLiveRegion="polite"
          style={[
            estilos.caixaConfirmacao,
            {
              backgroundColor: tema.cor.destaqueSuave,
              borderColor: tema.cor.borda,
              borderRadius: tema.raio.pequeno,
            },
          ]}
        >
          <Text
            style={[
              estilos.textoConfirmacao,
              {
                color: tema.cor.sobreDestaqueSuave,
                fontFamily: tema.fonte.texto,
              },
            ]}
          >
            {mensagemSucesso}
          </Text>
          <Botao
            titulo="Usar outro e-mail"
            variante="fantasma"
            onPress={usarOutroEmail}
          />
        </View>
      ) : null}

      <Text
        style={[
          estilos.rodape,
          {
            color: tema.cor.textoSuave,
            fontFamily: tema.fonte.texto,
          },
        ]}
      >
        Mandamos um link para o seu e-mail. Não precisa de senha.
      </Text>
    </View>
  );

  if (ehDesktop) {
    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
      >
        <ScrollView
          contentContainerStyle={estilos.splitScroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={estilos.split}>
            <View
              testID="painel-apresentacao"
              style={[
                estilos.painelEsquerdo,
                {
                  backgroundColor: tema.cor.rebaixada,
                  borderRightColor: tema.cor.borda,
                },
              ]}
            >
              <View style={estilos.apresentacaoConteudo}>
                <View style={estilos.logoEsquerda}>
                  <Logo tamanho="grande" comTexto />
                </View>
                <Text
                  style={[
                    estilos.subtituloDesktop,
                    {
                      color: tema.cor.textoSuave,
                      fontFamily: tema.fonte.texto,
                    },
                  ]}
                >
                  Suas notas de filmes e séries, num lugar só.
                </Text>

                <View style={estilos.listaDestaques}>
                  {DESTAQUES_ENTRADA.map((item) => (
                    <View key={item.titulo} style={estilos.destaqueItem}>
                      <View
                        style={[
                          estilos.destaquePonto,
                          { backgroundColor: tema.cor.destaque },
                        ]}
                      />
                      <View style={estilos.destaqueTexto}>
                        <Text
                          style={[
                            estilos.destaqueTitulo,
                            {
                              color: tema.cor.texto,
                              fontFamily: tema.fonte.texto,
                            },
                          ]}
                        >
                          {item.titulo}
                        </Text>
                        <Text
                          style={[
                            estilos.destaqueDescricao,
                            {
                              color: tema.cor.textoSuave,
                              fontFamily: tema.fonte.texto,
                            },
                          ]}
                        >
                          {item.descricao}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            </View>

            <View style={[estilos.painelDireito, { backgroundColor: tema.cor.fundo }]}>
              <Cartao style={estilos.cartaoDesktop}>{formulario}</Cartao>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
    >
      <ScrollView
        contentContainerStyle={estilos.conteudoScroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={estilos.container}>
          <View style={estilos.cabecalho}>
            <Logo tamanho="grande" comTexto />
            <Text
              style={[
                estilos.subtitulo,
                {
                  color: tema.cor.textoSuave,
                  fontFamily: tema.fonte.texto,
                },
              ]}
            >
              Suas notas de filmes e séries, num lugar só.
            </Text>
          </View>

          {formulario}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  tela: {
    flex: 1,
  },
  splitScroll: {
    flexGrow: 1,
  },
  split: {
    flex: 1,
    flexDirection: 'row',
  },
  painelEsquerdo: {
    flex: 1,
    borderRightWidth: 1,
    padding: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  apresentacaoConteudo: {
    width: '100%',
    maxWidth: 520,
    gap: 24,
  },
  logoEsquerda: {
    alignSelf: 'flex-start',
  },
  subtituloDesktop: {
    fontSize: 22,
    lineHeight: 32,
  },
  listaDestaques: {
    marginTop: 8,
    gap: 18,
  },
  destaqueItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  destaquePonto: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 7,
  },
  destaqueTexto: {
    flex: 1,
    gap: 2,
  },
  destaqueTitulo: {
    fontSize: 16,
    fontWeight: '700',
  },
  destaqueDescricao: {
    fontSize: 15,
    lineHeight: 22,
  },
  painelDireito: {
    flex: 1,
    padding: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartaoDesktop: {
    width: '100%',
    maxWidth: 420,
    padding: 36,
  },
  tituloCartao: {
    fontSize: 30,
    marginBottom: 4,
  },
  conteudoScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 40,
  },
  container: {
    maxWidth: 420,
    width: '100%',
    alignSelf: 'center',
    gap: 36,
  },
  cabecalho: {
    alignItems: 'flex-start',
    gap: 16,
  },
  subtitulo: {
    fontSize: 18,
    lineHeight: 26,
  },
  formulario: {
    gap: 14,
  },
  rotulo: {
    fontSize: 15,
    fontWeight: '600',
  },
  campoEmail: {
    minHeight: 52,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  mensagemErro: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  caixaConfirmacao: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  textoConfirmacao: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '500',
  },
  rodape: {
    fontSize: 14,
    lineHeight: 21,
  },
});
