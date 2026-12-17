import React, { type ComponentRef, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextStyle,
  View,
} from 'react-native';

import { Botao } from '../src/componentes/Botao';
import { Cartao } from '../src/componentes/Cartao';
import { IconeEnvelope } from '../src/componentes/Icones';
import { Logo } from '../src/componentes/Logo';
import { PicoteHorizontal } from '../src/componentes/Picote';
import { verificarConvitePorEmail } from '../src/dados/consultas/cabine';
import { useSession } from '../src/dados/sessao';
import { normalizarEmail, validarEmail } from '../src/dominio/autenticacao';
import { useTema } from '../src/temas/ThemeProvider';
import { useResponsivo } from '../src/temas/useResponsivo';

type EstadoEntrada = 'form' | 'magic' | 'sent' | 'miss' | 'forgot' | 'resetSent';

const MENSAGEM_EMAIL_INVALIDO = 'Digite um e-mail válido.';

const DESTAQUES_ENTRADA: ReadonlyArray<{ titulo: string; descricao: string }> = [
  {
    titulo: 'Busca única',
    descricao: 'Filmes, séries e pessoas num campo só.',
  },
  {
    titulo: 'Todas as notas',
    descricao: 'IMDb, Rotten Tomatoes, Metacritic, TMDB e a sua, lado a lado.',
  },
  {
    titulo: 'Suas listas',
    descricao: 'O que você assistiu e o que quer assistir.',
  },
];

/** Tela 1 · Entrar: login com e-mail e senha, Esqueci a senha e Link por e-mail (só por convite). */
export default function EntrarScreen() {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();
  const { entrarComSenha, enviarLinkAcesso, enviarLinkNovaSenha } = useSession();

  const [estado, setEstado] = useState<EstadoEntrada>('form');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [emailFocado, setEmailFocado] = useState(false);
  const [senhaFocada, setSenhaFocada] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [mensagemErro, setMensagemErro] = useState<string | null>(null);
  const montadoRef = useRef(true);
  const inputEmailRef = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
    };
  }, []);

  const estiloSemOutlineWeb =
    Platform.OS === 'web'
      ? ({ outlineWidth: 0, outlineStyle: 'none' } as unknown as TextStyle)
      : undefined;

  function irPara(novoEstado: EstadoEntrada) {
    setMensagemErro(null);
    setEstado(novoEstado);
  }

  async function aoEntrarComSenha() {
    if (enviando) return;
    const emailNormalizado = normalizarEmail(email);
    if (!validarEmail(emailNormalizado)) {
      setMensagemErro(MENSAGEM_EMAIL_INVALIDO);
      return;
    }
    if (!senha) {
      setMensagemErro('Digite sua senha.');
      return;
    }

    setMensagemErro(null);
    setEnviando(true);
    try {
      const resultado = await entrarComSenha(emailNormalizado, senha);
      if (!montadoRef.current) return;
      if (!resultado.ok) {
        setMensagemErro(resultado.mensagem);
      }
    } finally {
      if (montadoRef.current) setEnviando(false);
    }
  }

  async function aoEnviarLinkMagico() {
    if (enviando) return;
    const emailNormalizado = normalizarEmail(email);
    if (!validarEmail(emailNormalizado)) {
      setMensagemErro(MENSAGEM_EMAIL_INVALIDO);
      return;
    }

    setMensagemErro(null);
    setEnviando(true);
    try {
      try {
        const checagem = await verificarConvitePorEmail(emailNormalizado);
        if (!montadoRef.current) return;
        if (!checagem.allowed) {
          setEstado('miss');
          return;
        }
      } catch {
        // Se a checagem falhar por rede/offline, segue tentando o envio seguro.
      }

      const resultado = await enviarLinkAcesso(emailNormalizado);
      if (!montadoRef.current) return;
      if (resultado.ok) {
        setEstado('sent');
      } else {
        setMensagemErro(resultado.mensagem);
      }
    } finally {
      if (montadoRef.current) setEnviando(false);
    }
  }

  async function aoEnviarNovaSenha() {
    if (enviando) return;
    const emailNormalizado = normalizarEmail(email);
    if (!validarEmail(emailNormalizado)) {
      setMensagemErro(MENSAGEM_EMAIL_INVALIDO);
      return;
    }

    setMensagemErro(null);
    setEnviando(true);
    try {
      const resultado = await enviarLinkNovaSenha(emailNormalizado);
      if (!montadoRef.current) return;
      if (resultado.ok) {
        setEstado('resetSent');
      } else {
        setMensagemErro(resultado.mensagem);
      }
    } finally {
      if (montadoRef.current) setEnviando(false);
    }
  }

  const tituloFormulario =
    estado === 'form'
      ? 'Entrar'
      : estado === 'forgot' || estado === 'resetSent'
        ? 'Esqueci a senha'
        : 'Entrar com link';

  const campoEmail = (
    <TextInput
      ref={inputEmailRef}
      value={email}
      onChangeText={(texto) => {
        setEmail(texto);
        if (mensagemErro) setMensagemErro(null);
      }}
      onFocus={() => setEmailFocado(true)}
      onBlur={() => setEmailFocado(false)}
      placeholder="voce@email.com"
      placeholderTextColor={tema.cor.textoSuave}
      keyboardType="email-address"
      autoCapitalize="none"
      autoComplete="email"
      autoCorrect={false}
      editable={!enviando}
      accessibilityLabel="E-mail"
      style={[
        estilos.campoInput,
        estiloSemOutlineWeb,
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
  );

  const blocoErro = mensagemErro ? (
    <Text
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[
        estilos.mensagemErro,
        { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoSemi },
      ]}
    >
      {mensagemErro}
    </Text>
  ) : null;

  const formulario = (
    <View style={estilos.formulario}>
      {ehDesktop || estado !== 'form' ? (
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
          {tituloFormulario}
        </Text>
      ) : null}

      {estado === 'form' ? (
        <>
          <View style={estilos.grupoCampo}>
            <Text
              style={[
                estilos.rotulo,
                { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
              ]}
            >
              E-mail
            </Text>
            {campoEmail}
          </View>

          <View style={estilos.grupoCampo}>
            <View style={estilos.linhaRotuloSenha}>
              <Text
                style={[
                  estilos.rotulo,
                  { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                Senha
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Esqueci a senha"
                onPress={() => irPara('forgot')}
                style={({ pressed }) => [estilos.linkInline, pressed && estilos.pressionado]}
              >
                <Text
                  style={[
                    estilos.textoLinkInline,
                    { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoSemi },
                  ]}
                >
                  Esqueci a senha
                </Text>
              </Pressable>
            </View>
            <TextInput
              value={senha}
              onChangeText={(texto) => {
                setSenha(texto);
                if (mensagemErro) setMensagemErro(null);
              }}
              onFocus={() => setSenhaFocada(true)}
              onBlur={() => setSenhaFocada(false)}
              placeholder="Sua senha"
              placeholderTextColor={tema.cor.textoSuave}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="current-password"
              returnKeyType="go"
              onSubmitEditing={() => {
                void aoEntrarComSenha();
              }}
              editable={!enviando}
              accessibilityLabel="Senha"
              style={[
                estilos.campoInput,
                estiloSemOutlineWeb,
                {
                  borderRadius: tema.raio.pequeno,
                  borderColor: senhaFocada ? tema.cor.destaque : tema.cor.textoSuave,
                  borderWidth: senhaFocada ? 2 : 1,
                  backgroundColor: ehDesktop ? tema.cor.fundo : tema.cor.superficie,
                  color: tema.cor.texto,
                  fontFamily: tema.fonte.texto,
                },
              ]}
            />
          </View>

          {blocoErro}

          <Botao
            titulo="Entrar"
            variante="primario"
            carregando={enviando}
            onPress={() => {
              void aoEntrarComSenha();
            }}
          />

          <View style={estilos.separador}>
            <View style={[estilos.tracoSeparador, { borderTopColor: tema.cor.borda }]} />
            <Text
              style={[
                estilos.textoSeparador,
                { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
              ]}
            >
              ou
            </Text>
            <View style={[estilos.tracoSeparador, { borderTopColor: tema.cor.borda }]} />
          </View>

          <Botao
            titulo="Entrar com link por e-mail"
            variante="secundario"
            desabilitado={enviando}
            icone={<IconeEnvelope cor={tema.cor.destaqueTexto} tamanho={18} />}
            onPress={() => irPara('magic')}
          />

          <Text
            style={[
              estilos.rodape,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            O Assiste Aí funciona por convite. Recebeu um? Abra o e-mail do convite para
            criar sua senha.
          </Text>
        </>
      ) : null}

      {estado === 'magic' ? (
        <>
          <Text
            style={[
              estilos.descricao,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            Mandamos um link que entra sem senha. Ele vale por 1 hora e funciona uma vez
            só.
          </Text>
          <View style={estilos.grupoCampo}>
            <Text
              style={[
                estilos.rotulo,
                { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
              ]}
            >
              E-mail
            </Text>
            {campoEmail}
          </View>
          {blocoErro}
          <Botao
            titulo="Receber link de acesso"
            variante="primario"
            carregando={enviando}
            onPress={() => {
              void aoEnviarLinkMagico();
            }}
          />
          <Botao
            titulo="Voltar para e-mail e senha"
            variante="fantasma"
            onPress={() => irPara('form')}
          />
        </>
      ) : null}

      {estado === 'sent' ? (
        <>
          <Text
            style={[
              estilos.descricao,
              { color: tema.cor.texto, fontFamily: tema.fonte.texto },
            ]}
          >
            Link enviado. Abra seu e-mail neste aparelho e clique no link para entrar.
          </Text>
          <Botao
            titulo="Usar outro e-mail"
            variante="secundario"
            onPress={() => {
              setEmail('');
              irPara('magic');
            }}
          />
          <Botao
            titulo="Voltar para e-mail e senha"
            variante="fantasma"
            onPress={() => irPara('form')}
          />
        </>
      ) : null}

      {estado === 'miss' ? (
        <>
          <View
            accessibilityRole="alert"
            style={[
              estilos.cartaoSemConvite,
              {
                backgroundColor: tema.cor.cartao,
                borderColor: tema.cor.borda,
                borderRadius: tema.raio.cartao,
              },
            ]}
          >
            <View style={estilos.semConviteParte}>
              <Text
                style={[
                  estilos.eyebrowSemConvite,
                  { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoNegrito },
                ]}
              >
                SEM CONVITE
              </Text>
              <Text
                style={[
                  estilos.tituloSemConvite,
                  { color: tema.cor.texto, fontFamily: tema.fonte.titulo },
                ]}
              >
                Este e-mail ainda não tem convite
              </Text>
            </View>
            <PicoteHorizontal tamanhoCorte={14} corFundoCorte={ehDesktop ? tema.cor.superficie : tema.cor.fundo} />
            <View style={estilos.semConviteParte}>
              <Text
                style={[
                  estilos.textoSemConvite,
                  { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                ]}
              >
                O Assiste Aí é só para convidados. Peça um convite a quem já usa o app,
                ou confira se digitou o e-mail certo.
              </Text>
            </View>
          </View>
          <Botao
            titulo="Usar outro e-mail"
            variante="secundario"
            onPress={() => {
              setEmail('');
              irPara('magic');
            }}
          />
          <Botao
            titulo="Voltar para e-mail e senha"
            variante="fantasma"
            onPress={() => irPara('form')}
          />
        </>
      ) : null}

      {estado === 'forgot' ? (
        <>
          <Text
            style={[
              estilos.descricao,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            Digite seu e-mail e mandamos um link para você criar uma senha nova.
          </Text>
          <View style={estilos.grupoCampo}>
            <Text
              style={[
                estilos.rotulo,
                { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
              ]}
            >
              E-mail
            </Text>
            {campoEmail}
          </View>
          {blocoErro}
          <Botao
            titulo="Enviar link para nova senha"
            variante="primario"
            carregando={enviando}
            onPress={() => {
              void aoEnviarNovaSenha();
            }}
          />
          <Botao
            titulo="Voltar para e-mail e senha"
            variante="fantasma"
            onPress={() => irPara('form')}
          />
        </>
      ) : null}

      {estado === 'resetSent' ? (
        <>
          <Text
            style={[
              estilos.descricao,
              { color: tema.cor.texto, fontFamily: tema.fonte.texto },
            ]}
          >
            Link enviado. Abra seu e-mail e clique no link para criar a senha nova. Ele
            vale por 1 hora.
          </Text>
          <Botao
            titulo="Voltar para entrar"
            variante="secundario"
            onPress={() => irPara('form')}
          />
        </>
      ) : null}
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
                    { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                  ]}
                >
                  Suas notas de filmes e séries, num lugar só.
                </Text>

                <View style={estilos.listaDestaques}>
                  {DESTAQUES_ENTRADA.map((item) => (
                    <View key={item.titulo} style={estilos.destaqueTexto}>
                      <Text
                        style={[
                          estilos.destaqueTitulo,
                          { color: tema.cor.texto, fontFamily: tema.fonte.texto },
                        ]}
                      >
                        {item.titulo}
                      </Text>
                      <Text
                        style={[
                          estilos.destaqueDescricao,
                          { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                        ]}
                      >
                        {item.descricao}
                      </Text>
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
                { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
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
  destaqueTexto: {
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
    gap: 32,
  },
  cabecalho: {
    alignItems: 'flex-start',
    gap: 14,
  },
  subtitulo: {
    fontSize: 18,
    lineHeight: 26,
  },
  formulario: {
    gap: 14,
  },
  grupoCampo: {
    gap: 6,
  },
  linhaRotuloSenha: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rotulo: {
    fontSize: 15,
    fontWeight: '600',
  },
  linkInline: {
    minHeight: 32,
    justifyContent: 'center',
  },
  textoLinkInline: {
    fontSize: 14,
    fontWeight: '600',
  },
  campoInput: {
    minHeight: 52,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  descricao: {
    fontSize: 15,
    lineHeight: 22,
  },
  mensagemErro: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  separador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 2,
  },
  tracoSeparador: {
    flex: 1,
    borderTopWidth: 1,
  },
  textoSeparador: {
    fontSize: 13,
  },
  cartaoSemConvite: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  semConviteParte: {
    padding: 16,
    gap: 4,
  },
  eyebrowSemConvite: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  tituloSemConvite: {
    fontSize: 18,
    fontWeight: '700',
  },
  textoSemConvite: {
    fontSize: 14,
    lineHeight: 20,
  },
  rodape: {
    fontSize: 13,
    lineHeight: 20,
  },
  pressionado: {
    opacity: 0.78,
  },
});
