import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Botao } from '../src/componentes/Botao';
import { Logo } from '../src/componentes/Logo';
import { useSession } from '../src/dados/sessao';
import { normalizarEmail, validarEmail } from '../src/dominio/autenticacao';
import { useTema } from '../src/temas/ThemeProvider';

const MENSAGEM_EMAIL_INVALIDO = 'Digite um e-mail válido.';
const MENSAGEM_ERRO_INESPERADO =
  'Não foi possível enviar o link agora. Verifique sua conexão e tente novamente.';

/** Tela 1 · Entrar: login via magic link sem senha (E1, E2, E3). */
export default function EntrarScreen() {
  const { tema } = useTema();
  const { enviarLinkAcesso } = useSession();

  const [email, setEmail] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [mensagemErro, setMensagemErro] = useState<string | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);
  const montadoRef = useRef(true);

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

          <View style={estilos.formulario}>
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
              value={email}
              onChangeText={aoAlterarEmail}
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
                {
                  borderRadius: tema.raio.pequeno,
                  borderColor: tema.cor.textoSuave,
                  backgroundColor: tema.cor.superficie,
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
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  tela: {
    flex: 1,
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
    borderWidth: 1,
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
