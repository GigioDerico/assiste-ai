import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextStyle,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Botao } from '../src/componentes/Botao';
import { IconeOlho } from '../src/componentes/Icones';
import { Logo } from '../src/componentes/Logo';
import { PicoteHorizontal } from '../src/componentes/Picote';
import {
  aceitarConviteComSenha,
  buscarConvitePorToken,
  type ConvitePublico,
} from '../src/dados/consultas/cabine';
import { useSession } from '../src/dados/sessao';
import { useTema } from '../src/temas/ThemeProvider';
import { useResponsivo } from '../src/temas/useResponsivo';

type ModoSenha = 'convite' | 'nova';

function normalizarParametro(v: string | string[] | undefined): string {
  return Array.isArray(v) ? (v[0] ?? '') : (v ?? '');
}

function formatarDataValidade(iso: string | null): string {
  if (!iso) return 'breve';
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return iso;
  return data.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
}

/** Tela 9 / Web-Senha: criar senha via convite ou definir senha nova após Esqueci a senha. */
export default function SenhaScreen() {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();
  const router = useRouter();
  const { sessao, entrarComSenha, atualizarSenha } = useSession();
  const params = useLocalSearchParams<{ convite?: string; modo?: string }>();

  const tokenConvite = normalizarParametro(params.convite).trim();
  const modoParam = normalizarParametro(params.modo).trim();
  const modo: ModoSenha = tokenConvite
    ? 'convite'
    : modoParam === 'nova'
      ? 'nova'
      : 'convite';

  const [carregandoConvite, setCarregandoConvite] = useState(Boolean(tokenConvite));
  const [convite, setConvite] = useState<ConvitePublico | null>(null);
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [concluido, setConcluido] = useState(false);

  const [tokenAnterior, setTokenAnterior] = useState(tokenConvite);
  if (tokenAnterior !== tokenConvite) {
    setTokenAnterior(tokenConvite);
    setCarregandoConvite(Boolean(tokenConvite));
  }

  useEffect(() => {
    let ativo = true;
    if (!tokenConvite) {
      return;
    }

    void buscarConvitePorToken(tokenConvite)
      .then((res) => {
        if (ativo) {
          setConvite(res);
        }
      })
      .catch(() => {
        if (ativo) {
          setConvite({
            valid: false,
            expired: true,
            email: null,
            name: null,
            role: 'critic',
            note: null,
            expiresAt: null,
            invitedByName: 'Diretor',
          });
        }
      })
      .finally(() => {
        if (ativo) {
          setCarregandoConvite(false);
        }
      });

    return () => {
      ativo = false;
    };
  }, [tokenConvite]);

  const estiloSemOutlineWeb =
    Platform.OS === 'web'
      ? ({ outlineWidth: 0, outlineStyle: 'none' } as unknown as TextStyle)
      : undefined;

  async function aoSalvar() {
    if (salvando) return;
    setErro(null);

    if (senha.length < 8) {
      setErro('Use pelo menos 8 caracteres.');
      return;
    }
    if (senha !== confirmacao) {
      setErro('As duas senhas precisam ser iguais.');
      return;
    }

    setSalvando(true);
    try {
      if (modo === 'convite') {
        const res = await aceitarConviteComSenha({
          token: tokenConvite,
          password: senha,
        });
        await entrarComSenha(res.email, senha);
        setConcluido(true);
      } else {
        const res = await atualizarSenha(senha);
        if (!res.ok) {
          setErro(res.mensagem);
          return;
        }
        setConcluido(true);
      }
    } catch {
      setErro(
        'Não foi possível salvar sua senha agora. Confira se o convite ainda está válido.',
      );
    } finally {
      setSalvando(false);
    }
  }

  const conviteVencido =
    modo === 'convite' &&
    !carregandoConvite &&
    (!convite || !convite.valid || convite.expired);

  const emailExibicao =
    modo === 'convite'
      ? (convite?.email ?? '')
      : (sessao?.user?.email ?? 'voce@email.com');

  const nomeConvite = convite?.name?.trim() || emailExibicao.split('@')[0] || 'você';
  const papelRotulo = convite?.role === 'director' ? 'Diretor' : 'Crítico';
  const rotuloCanhoto = modo === 'convite' ? 'CONVITE' : 'SENHA NOVA';

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={estilos.tela}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            estilos.scroll,
            { paddingHorizontal: ehDesktop ? 32 : 20 },
          ]}
        >
          <View style={estilos.topoLogo}>
            <Logo tamanho="medio" comTexto />
          </View>

          <View
            style={[
              estilos.ingressoCard,
              {
                backgroundColor: tema.cor.superficie,
                borderColor: tema.cor.borda,
                borderRadius: tema.raio.cartao,
                shadowColor: tema.extras.sombraCor,
              },
            ]}
          >
            <View style={[estilos.faixaTopo, { backgroundColor: tema.cor.destaque }]}>
              <Text
                style={[
                  estilos.faixaTexto,
                  { color: tema.cor.sobreDestaque, fontFamily: tema.fonte.textoNegrito },
                ]}
              >
                {rotuloCanhoto}
              </Text>
              <Text
                style={[
                  estilos.faixaTexto,
                  { color: tema.cor.sobreDestaque, fontFamily: tema.fonte.textoNegrito },
                ]}
              >
                ADMITE 1
              </Text>
            </View>

            <PicoteHorizontal tamanhoCorte={16} />

            <View style={estilos.corpo}>
              {carregandoConvite ? (
                <View style={estilos.estadoCentro}>
                  <ActivityIndicator size="large" color={tema.cor.destaque} />
                  <Text
                    style={[
                      estilos.subtitulo,
                      { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                    ]}
                  >
                    Verificando convite...
                  </Text>
                </View>
              ) : conviteVencido ? (
                <View style={estilos.bloco}>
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
                    Este convite venceu
                  </Text>
                  <Text
                    style={[
                      estilos.subtitulo,
                      { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                    ]}
                  >
                    {convite?.email
                      ? `O convite para ${convite.email} valia até ${formatarDataValidade(convite.expiresAt)}. Peça a ${convite.invitedByName} um convite novo e ele chega no mesmo e-mail.`
                      : 'Este link de convite não é mais válido. Peça ao Diretor um convite novo.'}
                  </Text>
                  <Botao
                    titulo="Ir para Entrar"
                    variante="secundario"
                    onPress={() => router.replace('/entrar')}
                  />
                </View>
              ) : concluido ? (
                <View style={estilos.bloco}>
                  <View style={[estilos.seloSucesso, { borderColor: tema.cor.destaque }]}>
                    <IconeOlho cor={tema.cor.destaqueTexto} tamanho={22} />
                  </View>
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
                    {modo === 'convite'
                      ? 'Pronto, sua conta está criada'
                      : 'Senha nova salva'}
                  </Text>
                  <Text
                    style={[
                      estilos.subtitulo,
                      { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                    ]}
                  >
                    {modo === 'convite'
                      ? `Daqui em diante você entra com ${emailExibicao} e a senha que acabou de criar.`
                      : 'Você já está dentro. Nos outros aparelhos, entre com a senha nova.'}
                  </Text>
                  <Botao
                    titulo="Abrir o app"
                    variante="primario"
                    onPress={() => router.replace('/')}
                  />
                </View>
              ) : (
                <View style={estilos.bloco}>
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
                    {modo === 'convite'
                      ? `Oi, ${nomeConvite}! Crie sua senha`
                      : 'Crie uma senha nova'}
                  </Text>

                  <Text
                    style={[
                      estilos.subtitulo,
                      { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                    ]}
                  >
                    {modo === 'convite'
                      ? `${convite?.invitedByName ?? 'Diretor'} te convidou para o Assiste Aí como ${papelRotulo}. Escolha uma senha para entrar sempre com este e-mail.`
                      : 'Depois de salvar, a senha antiga deixa de valer e você já entra com a nova.'}
                  </Text>

                  <View style={estilos.campo}>
                    <Text
                      style={[
                        estilos.rotulo,
                        { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                      ]}
                    >
                      E-mail
                    </Text>
                    <TextInput
                      value={emailExibicao}
                      editable={false}
                      accessibilityLabel="E-mail"
                      style={[
                        estilos.input,
                        estiloSemOutlineWeb,
                        {
                          backgroundColor: tema.cor.rebaixada,
                          borderColor: tema.cor.borda,
                          borderRadius: tema.raio.pequeno,
                          color: tema.cor.textoSuave,
                          fontFamily: tema.fonte.texto,
                        },
                      ]}
                    />
                  </View>

                  <View style={estilos.campo}>
                    <Text
                      style={[
                        estilos.rotulo,
                        { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                      ]}
                    >
                      {modo === 'convite' ? 'Crie uma senha' : 'Senha nova'}
                    </Text>
                    <TextInput
                      value={senha}
                      onChangeText={setSenha}
                      secureTextEntry
                      autoCapitalize="none"
                      autoComplete="new-password"
                      placeholder="Pelo menos 8 caracteres"
                      placeholderTextColor={tema.cor.textoSuave}
                      accessibilityLabel={
                        modo === 'convite' ? 'Crie uma senha' : 'Senha nova'
                      }
                      style={[
                        estilos.input,
                        estiloSemOutlineWeb,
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

                  <View style={estilos.campo}>
                    <Text
                      style={[
                        estilos.rotulo,
                        { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                      ]}
                    >
                      Repita a senha
                    </Text>
                    <TextInput
                      value={confirmacao}
                      onChangeText={setConfirmacao}
                      secureTextEntry
                      autoCapitalize="none"
                      autoComplete="new-password"
                      accessibilityLabel="Repita a senha"
                      style={[
                        estilos.input,
                        estiloSemOutlineWeb,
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

                  <Text
                    style={[
                      estilos.dica,
                      { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                    ]}
                  >
                    Use pelo menos 8 caracteres. Uma frase curta que só você conhece
                    funciona bem.
                  </Text>

                  {erro ? (
                    <Text
                      accessibilityRole="alert"
                      style={[
                        estilos.erro,
                        {
                          color: tema.cor.destaqueTexto,
                          fontFamily: tema.fonte.textoSemi,
                        },
                      ]}
                    >
                      {erro}
                    </Text>
                  ) : null}

                  <Botao
                    titulo={
                      modo === 'convite' ? 'Criar senha e entrar' : 'Salvar senha nova'
                    }
                    variante="primario"
                    carregando={salvando}
                    onPress={() => {
                      void aoSalvar();
                    }}
                  />
                </View>
              )}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 32,
    gap: 24,
  },
  topoLogo: {
    alignItems: 'center',
  },
  ingressoCard: {
    width: '100%',
    maxWidth: 440,
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 3,
  },
  faixaTopo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingVertical: 14,
  },
  faixaTexto: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.6,
  },
  corpo: {
    padding: 26,
  },
  estadoCentro: {
    paddingVertical: 24,
    alignItems: 'center',
    gap: 12,
  },
  bloco: {
    gap: 14,
  },
  seloSucesso: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-8deg' }],
  },
  titulo: {
    fontSize: 26,
    lineHeight: 31,
  },
  subtitulo: {
    fontSize: 15,
    lineHeight: 22,
  },
  campo: {
    gap: 6,
  },
  rotulo: {
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    minHeight: 50,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 16,
  },
  dica: {
    fontSize: 13,
    lineHeight: 19,
  },
  erro: {
    fontSize: 14,
    fontWeight: '600',
  },
});
