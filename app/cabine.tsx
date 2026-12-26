import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextStyle,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvatarUsuario } from '../src/componentes/AvatarUsuario';
import { Botao } from '../src/componentes/Botao';
import { CabineGrupos } from '../src/componentes/CabineGrupos';
import { CabinePedidos } from '../src/componentes/CabinePedidos';
import { Cartao } from '../src/componentes/Cartao';
import {
  IconeCadeiraDiretor,
  IconeEnvelope,
  IconeLapis,
  IconeVoltar,
} from '../src/componentes/Icones';
import { PicoteHorizontal, PicoteVertical } from '../src/componentes/Picote';
import { SeloDiretor } from '../src/componentes/SeloDiretor';
import { ShellWeb } from '../src/componentes/ShellWeb';
import { derivarNomeUsuario } from '../src/dados/avatar';
import {
  useCabineOverview,
  useCancelarConvite,
  useCriarConvite,
  useDispensarPedido,
  useLimparCacheTraducoes,
  useMarcarWhatsApp,
  useMudarTipoUsuario,
  useReenviarConvite,
  useTirarAcessoUsuario,
  type CanalConvite,
  type PapelUsuario,
  type PedidoAcesso,
  type ResultadoCriarConvite,
} from '../src/dados/consultas/cabine';
import { usePerfil } from '../src/dados/consultas/perfil';
import {
  useAtualizarStatusReporte,
  useReportesBeta,
  type StatusReporte,
} from '../src/dados/consultas/reportes';
import { formatarDataCurtaPtBr } from '../src/dominio/avaliacoes';
import { normalizarEmail, validarEmail } from '../src/dominio/autenticacao';
import { prepararLink, type LinkPreparado } from '../src/dados/abrirLink';
import {
  formatarTelefoneBr,
  montarLinkWhatsApp,
  normalizarTelefoneBr,
  telefoneParaCampo,
} from '../src/dominio/convites';
import { useTema } from '../src/temas/ThemeProvider';
import { useResponsivo } from '../src/temas/useResponsivo';

/** "hoje" dispensa o "em": evita "enviado em hoje". */
function rotuloEnvio(criadoEm: string): string {
  const data = formatarDataCurtaPtBr(criadoEm.slice(0, 10));
  return data === 'hoje' ? data : `em ${data}`;
}

/** Tela 8 / Web-Cabine: painel administrativo exclusivo do Diretor (pessoas, convites, APIs e cache). */
export default function CabineScreen() {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();
  const router = useRouter();
  const perfil = usePerfil();

  const overview = useCabineOverview(perfil.ehDiretor);
  const criarConvite = useCriarConvite();
  const marcarWhatsApp = useMarcarWhatsApp();
  const reenviarConvite = useReenviarConvite();
  const cancelarConvite = useCancelarConvite();
  const dispensarPedido = useDispensarPedido();
  const mudarTipo = useMudarTipoUsuario();
  const tirarAcesso = useTirarAcessoUsuario();
  const limparCache = useLimparCacheTraducoes();
  const reportesBeta = useReportesBeta(perfil.ehDiretor);
  const atualizarStatusReporte = useAtualizarStatusReporte();
  const [abaReportes, setAbaReportes] = useState<StatusReporte>('novo');
  const [reporteAbertoId, setReporteAbertoId] = useState<number | null>(null);

  const [modalAberto, setModalAberto] = useState(false);
  const [emailConvite, setEmailConvite] = useState('');
  const [nomeConvite, setNomeConvite] = useState('');
  const [papelConvite, setPapelConvite] = useState<PapelUsuario>('critic');
  const [recadoConvite, setRecadoConvite] = useState('');
  const [telefoneConvite, setTelefoneConvite] = useState('');
  const [canalConvite, setCanalConvite] = useState<CanalConvite>('email');
  const [whatsAppBloqueado, setWhatsAppBloqueado] = useState(false);
  const [erroModal, setErroModal] = useState<string | null>(null);
  const [conviteEnviado, setConviteEnviado] = useState<ResultadoCriarConvite | null>(
    null,
  );

  const [conviteAbertoId, setConviteAbertoId] = useState<string | null>(null);
  const [confirmandoRemoverId, setConfirmandoRemoverId] = useState<string | null>(null);
  const [erroAcao, setErroAcao] = useState<string | null>(null);
  const [feedbackAcao, setFeedbackAcao] = useState<string | null>(null);
  const [cacheLimpo, setCacheLimpo] = useState(false);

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

  const estiloSemOutlineWeb =
    Platform.OS === 'web'
      ? ({ outlineWidth: 0, outlineStyle: 'none' } as unknown as TextStyle)
      : undefined;

  function voltar() {
    if (typeof router.canGoBack === 'function' && router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/ajustes');
  }

  function abrirModalConvite(pedido?: PedidoAcesso) {
    setEmailConvite(pedido?.email ?? '');
    setNomeConvite(pedido?.name ?? '');
    setPapelConvite('critic');
    setRecadoConvite('');
    setTelefoneConvite(pedido?.phone ? telefoneParaCampo(pedido.phone) : '');
    setCanalConvite('email');
    setWhatsAppBloqueado(false);
    setErroModal(null);
    setConviteEnviado(null);
    setModalAberto(true);
  }

  async function aoEnviarConvite() {
    setErroModal(null);
    const emailLimpo = normalizarEmail(emailConvite);
    if (!validarEmail(emailLimpo)) {
      setErroModal('Digite um e-mail válido.');
      return;
    }

    const porWhatsApp = canalConvite === 'whatsapp';
    const telefone = porWhatsApp ? normalizarTelefoneBr(telefoneConvite) : null;
    if (porWhatsApp && !telefone) {
      setErroModal('Digite um número de WhatsApp com DDD.');
      return;
    }

    // Preparado aqui, ainda dentro do toque, por causa do bloqueio de pop-up.
    const link = porWhatsApp ? prepararLink() : null;

    try {
      const criado = await criarConvite.mutateAsync({
        email: emailLimpo,
        name: nomeConvite.trim() || undefined,
        role: papelConvite,
        note: recadoConvite.trim() || undefined,
        phone: telefone ?? undefined,
        channel: canalConvite,
      });
      setConviteEnviado(criado);
      if (link) {
        await abrirWhatsApp(criado, link);
      }
      setFeedbackAcao(
        `Convite criado para ${criado.email} como ${criado.role === 'director' ? 'Diretor' : 'Crítico'}.`,
      );
    } catch {
      link?.cancelar();
      setErroModal(
        'Não foi possível criar o convite agora (verifique se o e-mail já não está cadastrado).',
      );
    }
  }

  async function abrirWhatsApp(convite: ResultadoCriarConvite, link: LinkPreparado) {
    const abriu = await link.abrir(
      montarLinkWhatsApp({
        telefone: convite.phone,
        nome: convite.name?.trim() || convite.email.split('@')[0],
        link: convite.inviteUrl,
        validoAte: convite.expiresAt,
      }),
    );
    setWhatsAppBloqueado(!abriu);
    if (abriu) {
      // Só um registro: se falhar, a conversa já está aberta.
      marcarWhatsApp.mutateAsync(convite.id).catch(() => undefined);
    }
  }

  async function aoCancelarConvite(conviteId: string) {
    setErroAcao(null);
    try {
      await cancelarConvite.mutateAsync(conviteId);
      setFeedbackAcao('Convite cancelado.');
    } catch {
      setErroAcao('Não foi possível cancelar o convite agora.');
    }
  }

  async function aoDispensarPedido(pedido: PedidoAcesso) {
    setErroAcao(null);
    try {
      await dispensarPedido.mutateAsync(pedido.id);
      setFeedbackAcao(`Pedido de ${pedido.name} dispensado.`);
    } catch {
      setErroAcao('Não foi possível dispensar o pedido agora.');
    }
  }

  async function aoLimparCache() {
    setErroAcao(null);
    try {
      await limparCache.mutateAsync();
      setCacheLimpo(true);
    } catch {
      setErroAcao('Não foi possível limpar o cache de traduções agora.');
    }
  }

  if (!perfil.carregado) {
    return (
      <ShellWeb abaAtiva="cabine">
        <SafeAreaView
          edges={['top']}
          style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
        >
          <View style={estilos.estadoCentro}>
            <ActivityIndicator size="large" color={tema.cor.destaque} />
          </View>
        </SafeAreaView>
      </ShellWeb>
    );
  }

  if (!perfil.ehDiretor) {
    return (
      <ShellWeb abaAtiva="cabine">
        <SafeAreaView
          edges={['top']}
          style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
        >
          <View style={estilos.estadoCentro}>
            <Text style={[estilos.subtituloSecao, { fontSize: 22 }, estiloTituloSecao]}>
              Área restrita ao Diretor
            </Text>
            <Text
              style={[
                estilos.textoSuave,
                {
                  color: tema.cor.textoSuave,
                  fontFamily: tema.fonte.texto,
                  textAlign: 'center',
                },
              ]}
            >
              A Cabine de Projeção só fica disponível para usuários do tipo Diretor.
            </Text>
            <Botao titulo="Voltar" variante="secundario" onPress={voltar} />
          </View>
        </SafeAreaView>
      </ShellWeb>
    );
  }

  const dados = overview.data;
  const metricas = dados?.metricas ?? {
    pessoas: 0,
    convitesPendentes: 0,
    titulosComNota: 0,
    notasDadas: 0,
    comentarios: 0,
    itensListas: 0,
    traducoesEmCache: 0,
  };

  const cardsNumeros = ehDesktop
    ? [
        { valor: metricas.pessoas, rotulo: 'Pessoas no app' },
        { valor: metricas.convitesPendentes, rotulo: 'Convites esperando' },
        { valor: metricas.titulosComNota, rotulo: 'Títulos com nota' },
        { valor: metricas.notasDadas, rotulo: 'Notas dadas' },
        { valor: metricas.comentarios, rotulo: 'Comentários' },
        { valor: metricas.itensListas, rotulo: 'Itens nas listas' },
      ]
    : [
        { valor: metricas.pessoas, rotulo: 'Pessoas' },
        { valor: metricas.convitesPendentes, rotulo: 'Convites esperando' },
        { valor: metricas.titulosComNota, rotulo: 'Títulos com nota' },
        { valor: metricas.notasDadas, rotulo: 'Notas dadas' },
      ];

  return (
    <ShellWeb abaAtiva="cabine">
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
                paddingTop: ehDesktop ? 36 : 20,
                gap: ehDesktop ? 28 : 20,
              },
            ]}
          >
            {!ehDesktop ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Voltar para Ajustes"
                onPress={voltar}
                style={({ pressed }) => [
                  estilos.voltarMobile,
                  pressed && estilos.pressionado,
                ]}
              >
                <IconeVoltar cor={tema.cor.texto} tamanho={18} />
                <Text
                  style={[
                    estilos.voltarMobileTexto,
                    { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                  ]}
                >
                  Ajustes
                </Text>
              </Pressable>
            ) : null}

            <View style={estilos.cabecalho}>
              <View style={estilos.tituloLinha}>
                <Text
                  style={[
                    estilos.titulo,
                    { fontSize: ehDesktop ? 40 : 30 },
                    estiloTituloSecao,
                  ]}
                >
                  Cabine de Projeção
                </Text>
                {ehDesktop ? (
                  <View
                    style={[
                      estilos.tagCabecalho,
                      {
                        backgroundColor: tema.cor.destaque,
                        borderRadius: tema.raio.pequeno,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        estilos.tagCabecalhoTexto,
                        {
                          color: tema.cor.sobreDestaque,
                          fontFamily: tema.fonte.textoNegrito,
                        },
                      ]}
                    >
                      SÓ ADMIN
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text
                style={[
                  estilos.subtituloPagina,
                  { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                ]}
              >
                Quem pode entrar, os números do Assiste Aí e o uso das APIs. Esta área só
                aparece para o Diretor, o tipo de usuário que administra o app.
              </Text>
            </View>

            <View style={estilos.secao}>
              <Text
                style={[
                  estilos.subtituloSecao,
                  { fontSize: ehDesktop ? 22 : 18 },
                  estiloTituloSecao,
                ]}
              >
                Números do app
              </Text>

              {overview.isLoading ? (
                <ActivityIndicator size="small" color={tema.cor.destaque} />
              ) : (
                <View style={estilos.gradeNumeros}>
                  {cardsNumeros.map((item) => (
                    <View
                      key={item.rotulo}
                      style={[
                        estilos.cardNumero,
                        {
                          width: ehDesktop ? '31.5%' : '47.5%',
                          backgroundColor: tema.cor.cartao,
                          borderColor: tema.cor.borda,
                          borderRadius: tema.raio.pequeno,
                        },
                      ]}
                    >
                      <View style={estilos.cardNumeroTopo}>
                        <Text
                          style={[
                            estilos.valorNumero,
                            {
                              color: tema.cor.texto,
                              fontFamily: tema.fonte.titulo,
                              fontVariant: ['tabular-nums'],
                            },
                          ]}
                        >
                          {String(item.valor)}
                        </Text>
                      </View>
                      <PicoteHorizontal tamanhoCorte={12} />
                      <View style={estilos.cardNumeroBase}>
                        <Text
                          style={[
                            estilos.rotuloNumero,
                            {
                              color: tema.cor.textoSuave,
                              fontFamily: tema.fonte.textoSemi,
                            },
                          ]}
                        >
                          {item.rotulo}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>

            {dados ? (
              <CabinePedidos
                pedidos={dados.pedidos ?? []}
                aoConvidar={abrirModalConvite}
                aoDispensar={(pedido) => {
                  void aoDispensarPedido(pedido);
                }}
              />
            ) : null}

            <View style={estilos.secao}>
              <View style={estilos.cabecalhoPessoas}>
                <View style={estilos.cabecalhoPessoasTexto}>
                  <Text
                    style={[
                      estilos.subtituloSecao,
                      { fontSize: ehDesktop ? 22 : 18 },
                      estiloTituloSecao,
                    ]}
                  >
                    Pessoas e convites
                  </Text>
                  <Text
                    style={[
                      estilos.textoSuave,
                      { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                    ]}
                  >
                    Só entra quem foi convidado. O convite vale por 7 dias.
                  </Text>
                </View>

                <Botao
                  titulo="+ Convidar pessoa"
                  variante="primario"
                  onPress={() => abrirModalConvite()}
                />
              </View>

              {feedbackAcao ? (
                <Text
                  style={[
                    estilos.feedbackSucesso,
                    { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoSemi },
                  ]}
                >
                  {feedbackAcao}
                </Text>
              ) : null}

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

              <View style={estilos.listaPessoas}>
                {(dados?.pessoas ?? []).map((pessoa) => {
                  const nome = derivarNomeUsuario(pessoa.displayName, pessoa.email);
                  const confirmando = confirmandoRemoverId === pessoa.id;

                  return (
                    <View
                      key={pessoa.id}
                      style={[
                        estilos.cardPessoa,
                        {
                          backgroundColor: tema.cor.cartao,
                          borderColor: tema.cor.borda,
                          borderRadius: tema.raio.cartao,
                        },
                      ]}
                    >
                      <View style={estilos.pessoaLinhaPrincipal}>
                        <View style={estilos.pessoaAvatarCol}>
                          <AvatarUsuario
                            nome={nome}
                            avatarUrl={pessoa.avatarUrl}
                            tamanho={42}
                          />
                        </View>
                        <PicoteVertical tamanhoCorte={14} />
                        <View style={estilos.pessoaDados}>
                          <View style={estilos.pessoaNomeLinha}>
                            <Text
                              style={[
                                estilos.pessoaNome,
                                {
                                  color: tema.cor.texto,
                                  fontFamily: tema.fonte.textoNegrito,
                                },
                              ]}
                            >
                              {nome}
                            </Text>
                            {pessoa.role === 'director' ? (
                              <SeloDiretor compacto={!ehDesktop} />
                            ) : (
                              <Text
                                style={[
                                  estilos.papelCritico,
                                  {
                                    color: tema.cor.destaqueTexto,
                                    fontFamily: tema.fonte.textoSemi,
                                  },
                                ]}
                              >
                                Crítico
                              </Text>
                            )}
                          </View>
                          <Text
                            style={[
                              estilos.pessoaMeta,
                              {
                                color: tema.cor.textoSuave,
                                fontFamily: tema.fonte.texto,
                              },
                            ]}
                          >
                            {`${pessoa.email} · entrou em ${formatarDataCurtaPtBr(pessoa.createdAt.slice(0, 10))}`}
                          </Text>
                        </View>

                        {!pessoa.isSelf && ehDesktop ? (
                          <View style={estilos.pessoaAcoes}>
                            <Botao
                              titulo="Mudar tipo"
                              variante="secundario"
                              onPress={() => {
                                setErroAcao(null);
                                void mudarTipo.mutateAsync({
                                  userId: pessoa.id,
                                  role:
                                    pessoa.role === 'director' ? 'critic' : 'director',
                                });
                              }}
                            />
                            <Botao
                              titulo="Tirar acesso"
                              variante="fantasma"
                              onPress={() => setConfirmandoRemoverId(pessoa.id)}
                            />
                          </View>
                        ) : null}
                      </View>

                      {confirmando ? (
                        <View
                          style={[
                            estilos.confirmacaoLinha,
                            { borderTopColor: tema.cor.borda },
                          ]}
                        >
                          <Text
                            style={[
                              estilos.textoSuave,
                              { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                            ]}
                          >
                            {`Tirar acesso de ${nome}?`}
                          </Text>
                          <View style={estilos.confirmacaoBotoes}>
                            <Botao
                              titulo="Cancelar"
                              variante="fantasma"
                              onPress={() => setConfirmandoRemoverId(null)}
                            />
                            <Botao
                              titulo="Confirmar"
                              variante="primario"
                              onPress={async () => {
                                await tirarAcesso.mutateAsync(pessoa.id);
                                setConfirmandoRemoverId(null);
                              }}
                            />
                          </View>
                        </View>
                      ) : null}
                    </View>
                  );
                })}

                {(dados?.convites ?? []).map((convite) => {
                  const rotuloPapel = convite.role === 'director' ? 'Diretor' : 'Crítico';
                  const tituloConvite = convite.name?.trim()
                    ? `Convite esperando · ${convite.name}`
                    : 'Convite esperando';

                  return (
                    <View
                      key={convite.id}
                      style={[
                        estilos.cardPessoa,
                        {
                          backgroundColor: tema.cor.cartao,
                          borderColor: tema.cor.borda,
                          borderRadius: tema.raio.cartao,
                        },
                      ]}
                    >
                      <View style={estilos.pessoaLinhaPrincipal}>
                        <View style={estilos.pessoaAvatarCol}>
                          <View
                            style={[
                              estilos.avatarConvite,
                              {
                                backgroundColor: tema.cor.rebaixada,
                                borderColor: tema.cor.borda,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                estilos.avatarConviteTexto,
                                {
                                  color: tema.cor.textoSuave,
                                  fontFamily: tema.fonte.titulo,
                                },
                              ]}
                            >
                              {convite.name?.trim()?.charAt(0).toUpperCase() || '?'}
                            </Text>
                          </View>
                        </View>
                        <PicoteVertical tamanhoCorte={14} />
                        <View style={estilos.pessoaDados}>
                          <Pressable
                            disabled={ehDesktop}
                            accessibilityRole={ehDesktop ? undefined : 'button'}
                            accessibilityLabel={
                              ehDesktop
                                ? undefined
                                : `Abrir convite de ${convite.name?.trim() || convite.email}`
                            }
                            accessibilityState={{
                              expanded: conviteAbertoId === convite.id,
                            }}
                            onPress={() =>
                              setConviteAbertoId((atual) =>
                                atual === convite.id ? null : convite.id,
                              )
                            }
                            style={estilos.conviteToque}
                          >
                            <View style={estilos.pessoaNomeLinha}>
                              <Text
                                style={[
                                  estilos.pessoaNome,
                                  {
                                    color: tema.cor.texto,
                                    fontFamily: tema.fonte.textoNegrito,
                                  },
                                ]}
                              >
                                {tituloConvite}
                              </Text>
                              {convite.role === 'director' ? (
                                <SeloDiretor compacto={!ehDesktop} />
                              ) : (
                                <Text
                                  style={[
                                    estilos.papelCritico,
                                    {
                                      color: tema.cor.destaqueTexto,
                                      fontFamily: tema.fonte.textoSemi,
                                    },
                                  ]}
                                >
                                  {rotuloPapel}
                                </Text>
                              )}
                            </View>
                            <Text
                              style={[
                                estilos.pessoaMeta,
                                {
                                  color: tema.cor.textoSuave,
                                  fontFamily: tema.fonte.texto,
                                },
                              ]}
                            >
                              {`${convite.email} · enviado ${rotuloEnvio(convite.createdAt)}`}
                            </Text>
                            {!ehDesktop ? (
                              <Text
                                style={[
                                  estilos.papelCritico,
                                  {
                                    color: tema.cor.destaqueTexto,
                                    fontFamily: tema.fonte.textoSemi,
                                  },
                                ]}
                              >
                                {conviteAbertoId === convite.id ? 'Fechar ▴' : 'Opções ▾'}
                              </Text>
                            ) : null}
                          </Pressable>
                          {!ehDesktop && conviteAbertoId === convite.id ? (
                            <Botao
                              titulo="Cancelar envio"
                              variante="secundario"
                              onPress={() => {
                                void aoCancelarConvite(convite.id);
                              }}
                            />
                          ) : null}
                        </View>
                        {ehDesktop ? (
                          <View style={estilos.pessoaAcoes}>
                            <Botao
                              titulo="Reenviar"
                              variante="secundario"
                              onPress={async () => {
                                const res = await reenviarConvite.mutateAsync(convite.id);
                                setFeedbackAcao(
                                  `Convite renovado. Link: ${res.inviteUrl}`,
                                );
                              }}
                            />
                            <Botao
                              titulo="Cancelar"
                              variante="fantasma"
                              onPress={() => {
                                void aoCancelarConvite(convite.id);
                              }}
                            />
                          </View>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>

            {ehDesktop ? (
              <View style={estilos.secao}>
                <Text
                  style={[estilos.subtituloSecao, { fontSize: 22 }, estiloTituloSecao]}
                >
                  Tipos de usuário
                </Text>
                <View style={estilos.gradeTipos}>
                  <View
                    style={[
                      estilos.cardTipo,
                      {
                        backgroundColor: tema.cor.cartao,
                        borderColor: tema.cor.borda,
                        borderRadius: tema.raio.cartao,
                      },
                    ]}
                  >
                    <View
                      style={[estilos.faixaTipo, { backgroundColor: tema.cor.destaque }]}
                    >
                      <IconeCadeiraDiretor cor={tema.cor.sobreDestaque} tamanho={22} />
                    </View>
                    <PicoteVertical tamanhoCorte={14} />
                    <View style={estilos.corpoTipo}>
                      <Text
                        style={[
                          estilos.rotuloTipoEye,
                          {
                            color: tema.cor.textoSuave,
                            fontFamily: tema.fonte.textoNegrito,
                          },
                        ]}
                      >
                        QUEM CUIDA DO APP
                      </Text>
                      <Text
                        style={[
                          estilos.tituloTipo,
                          { color: tema.cor.texto, fontFamily: tema.fonte.titulo },
                        ]}
                      >
                        Diretor
                      </Text>
                      <Text
                        style={[
                          estilos.itemTipo,
                          { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                        ]}
                      >
                        • Tudo o que o Crítico faz
                      </Text>
                      <Text
                        style={[
                          estilos.itemTipo,
                          { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                        ]}
                      >
                        • Abre a Cabine de Projeção
                      </Text>
                      <Text
                        style={[
                          estilos.itemTipo,
                          { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                        ]}
                      >
                        • Convida pessoas e escolhe o tipo de cada uma
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[
                      estilos.cardTipo,
                      {
                        backgroundColor: tema.cor.cartao,
                        borderColor: tema.cor.borda,
                        borderRadius: tema.raio.cartao,
                      },
                    ]}
                  >
                    <View
                      style={[estilos.faixaTipo, { backgroundColor: tema.cor.destaque }]}
                    >
                      <IconeLapis cor={tema.cor.sobreDestaque} tamanho={22} />
                    </View>
                    <PicoteVertical tamanhoCorte={14} />
                    <View style={estilos.corpoTipo}>
                      <Text
                        style={[
                          estilos.rotuloTipoEye,
                          {
                            color: tema.cor.textoSuave,
                            fontFamily: tema.fonte.textoNegrito,
                          },
                        ]}
                      >
                        QUEM USA O APP
                      </Text>
                      <Text
                        style={[
                          estilos.tituloTipo,
                          { color: tema.cor.texto, fontFamily: tema.fonte.titulo },
                        ]}
                      >
                        Crítico
                      </Text>
                      <Text
                        style={[
                          estilos.itemTipo,
                          { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                        ]}
                      >
                        • Busca, dá notas e comenta
                      </Text>
                      <Text
                        style={[
                          estilos.itemTipo,
                          { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                        ]}
                      >
                        • Monta as listas Assistidos e Quero assistir
                      </Text>
                      <Text
                        style={[
                          estilos.itemTipo,
                          { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                        ]}
                      >
                        • Não vê a Cabine de Projeção
                      </Text>
                    </View>
                  </View>
                </View>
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
                APIs este mês
              </Text>

              <View
                style={ehDesktop ? estilos.gradeApisDesktop : estilos.listaApisMobile}
              >
                {[
                  {
                    nome: 'TMDB',
                    descricao: 'Busca, pôsteres, elenco e temporadas',
                    metrica: 'Chamadas ativas',
                    limite: 'sem custo',
                    progresso: '12%',
                    rodape: 'Respostas guardadas por 24 horas.',
                  },
                  {
                    nome: 'OMDb',
                    descricao: 'Notas do IMDb, Rotten Tomatoes e Metacritic',
                    metrica: 'Até 1.000/dia',
                    limite: 'plano grátis',
                    progresso: '18%',
                    rodape: 'O limite volta à meia-noite.',
                  },
                  {
                    nome: 'OpenRouter',
                    descricao: 'Tradução das resenhas',
                    metrica: `${metricas.traducoesEmCache} em cache`,
                    limite: 'uso sob demanda',
                    progresso: '8%',
                    rodape: `${metricas.traducoesEmCache} traduções reutilizáveis guardadas.`,
                  },
                ].map((api) => (
                  <View
                    key={api.nome}
                    style={[
                      estilos.cardApi,
                      ehDesktop && estilos.cardApiDesktop,
                      {
                        backgroundColor: tema.cor.cartao,
                        borderColor: tema.cor.borda,
                        borderRadius: tema.raio.cartao,
                      },
                    ]}
                  >
                    <View style={estilos.cardApiTopo}>
                      <View style={estilos.cardApiHeader}>
                        <Text
                          style={[
                            estilos.apiNome,
                            {
                              color: tema.cor.texto,
                              fontFamily: tema.fonte.textoNegrito,
                            },
                          ]}
                        >
                          {api.nome}
                        </Text>
                        <Text
                          style={[
                            estilos.apiStatus,
                            {
                              color: tema.cor.destaqueTexto,
                              fontFamily: tema.fonte.textoSemi,
                            },
                          ]}
                        >
                          ● Funcionando
                        </Text>
                      </View>
                      <Text
                        style={[
                          estilos.apiDesc,
                          { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                        ]}
                      >
                        {api.descricao}
                      </Text>
                    </View>

                    <PicoteHorizontal tamanhoCorte={18} />

                    <View style={estilos.cardApiBase}>
                      <View style={estilos.apiMetricasLinha}>
                        <Text
                          style={[
                            estilos.apiMetrica,
                            {
                              color: tema.cor.texto,
                              fontFamily: tema.fonte.textoNegrito,
                            },
                          ]}
                        >
                          {api.metrica}
                        </Text>
                        <Text
                          style={[
                            estilos.apiLimite,
                            { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                          ]}
                        >
                          {api.limite}
                        </Text>
                      </View>
                      <View
                        style={[
                          estilos.barraFundo,
                          { backgroundColor: tema.cor.rebaixada },
                        ]}
                      >
                        <View
                          style={[
                            estilos.barraPreenchimento,
                            {
                              width: api.progresso as `${number}%`,
                              backgroundColor: tema.cor.destaque,
                            },
                          ]}
                        />
                      </View>
                      <Text
                        style={[
                          estilos.apiRodape,
                          { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                        ]}
                      >
                        {api.rodape}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>

            <CabineGrupos />

            <View style={estilos.secao}>
              <Text
                style={[
                  estilos.subtituloSecao,
                  { fontSize: ehDesktop ? 22 : 18 },
                  estiloTituloSecao,
                ]}
              >
                Reportes do beta
              </Text>
              {(() => {
                const todos = reportesBeta.data ?? [];
                const abas: { id: StatusReporte; rotulo: string }[] = [
                  { id: 'novo', rotulo: 'Novo' },
                  { id: 'em_analise', rotulo: 'Em análise' },
                  { id: 'resolvido', rotulo: 'Resolvido' },
                ];
                const filtrados = todos.filter((r) => r.status === abaReportes);
                return (
                  <>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      {abas.map((aba) => {
                        const ativa = abaReportes === aba.id;
                        const total = todos.filter((r) => r.status === aba.id).length;
                        return (
                          <Pressable
                            key={aba.id}
                            accessibilityRole="tab"
                            accessibilityState={{ selected: ativa }}
                            onPress={() => setAbaReportes(aba.id)}
                            style={{
                              minHeight: 44,
                              paddingHorizontal: 16,
                              borderWidth: 1,
                              alignItems: 'center',
                              justifyContent: 'center',
                              borderRadius: tema.raio.botao,
                              backgroundColor: ativa
                                ? tema.cor.destaque
                                : tema.cor.superficie,
                              borderColor: ativa ? tema.cor.destaque : tema.cor.borda,
                            }}
                          >
                            <Text
                              style={{
                                color: ativa ? tema.cor.sobreDestaque : tema.cor.texto,
                                fontFamily: tema.fonte.textoSemi,
                                fontSize: 14,
                              }}
                            >
                              {`${aba.rotulo} (${total})`}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    {filtrados.length === 0 ? (
                      <Text
                        style={{
                          color: tema.cor.textoSuave,
                          fontFamily: tema.fonte.texto,
                          fontSize: 15,
                        }}
                      >
                        Nenhum reporte por aqui.
                      </Text>
                    ) : (
                      <View style={{ gap: 10 }}>
                        {filtrados.map((reporte) => {
                          const aberto = reporteAbertoId === reporte.id;
                          return (
                            <Cartao key={reporte.id} style={{ padding: 14, gap: 10 }}>
                              <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={`Reporte ${reporte.id}`}
                                onPress={() =>
                                  setReporteAbertoId(aberto ? null : reporte.id)
                                }
                                style={{
                                  flexDirection: 'row',
                                  justifyContent: 'space-between',
                                  gap: 10,
                                }}
                              >
                                <Text
                                  style={{
                                    color: tema.cor.texto,
                                    fontFamily: tema.fonte.textoNegrito,
                                    fontSize: 14,
                                    flex: 1,
                                  }}
                                >
                                  {`#${reporte.id} · ${reporte.screen}`}
                                </Text>
                                <Text
                                  style={{
                                    color: tema.cor.textoSuave,
                                    fontFamily: tema.fonte.texto,
                                    fontSize: 13,
                                  }}
                                >
                                  {formatarDataCurtaPtBr(reporte.createdAt.slice(0, 10))}
                                </Text>
                              </Pressable>
                              {aberto ? (
                                <View style={{ gap: 10 }}>
                                  <Text
                                    style={{
                                      color: tema.cor.texto,
                                      fontFamily: tema.fonte.texto,
                                      fontSize: 14,
                                      lineHeight: 20,
                                    }}
                                  >
                                    {reporte.description}
                                  </Text>
                                  <Text
                                    style={{
                                      color: tema.cor.textoSuave,
                                      fontFamily: tema.fonte.texto,
                                      fontSize: 12,
                                    }}
                                  >
                                    {JSON.stringify(reporte.deviceInfo)}
                                  </Text>
                                  <View
                                    style={{
                                      flexDirection: 'row',
                                      flexWrap: 'wrap',
                                      gap: 8,
                                    }}
                                  >
                                    {(
                                      [
                                        'novo',
                                        'em_analise',
                                        'resolvido',
                                      ] as StatusReporte[]
                                    ).map((status) => (
                                      <Botao
                                        key={status}
                                        titulo={
                                          status === 'novo'
                                            ? 'Marcar Novo'
                                            : status === 'em_analise'
                                              ? 'Marcar Em análise'
                                              : 'Marcar Resolvido'
                                        }
                                        variante="secundario"
                                        desabilitado={reporte.status === status}
                                        onPress={() => {
                                          void atualizarStatusReporte.mutateAsync({
                                            id: reporte.id,
                                            status,
                                          });
                                        }}
                                      />
                                    ))}
                                  </View>
                                </View>
                              ) : null}
                            </Cartao>
                          );
                        })}
                      </View>
                    )}
                  </>
                );
              })()}
            </View>

            <View style={estilos.secao}>
              <Text
                style={[
                  estilos.subtituloSecao,
                  { fontSize: ehDesktop ? 22 : 18 },
                  estiloTituloSecao,
                ]}
              >
                Cache de traduções
              </Text>
              <Cartao style={estilos.cardCache}>
                <View style={estilos.cacheNumeroBloco}>
                  <Text
                    style={[
                      estilos.cacheValor,
                      {
                        color: tema.cor.texto,
                        fontFamily: tema.fonte.titulo,
                        fontVariant: ['tabular-nums'],
                      },
                    ]}
                  >
                    {String(metricas.traducoesEmCache)}
                  </Text>
                  <Text
                    style={[
                      estilos.textoSuave,
                      { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                    ]}
                  >
                    resenhas e sinopses guardadas
                  </Text>
                </View>

                <Botao
                  titulo={cacheLimpo ? 'Cache limpo' : 'Limpar cache'}
                  variante="secundario"
                  carregando={limparCache.isPending}
                  onPress={() => {
                    void aoLimparCache();
                  }}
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
                {ehDesktop ? 'Próximas seções' : 'Em breve'}
              </Text>
              {ehDesktop ? (
                <View style={estilos.gradeEmBreveDesktop}>
                  {[
                    {
                      titulo: 'Erros recentes',
                      desc: 'Falhas nas chamadas das APIs e no login, com data e hora.',
                    },
                    {
                      titulo: 'Importações do IMDb',
                      desc: 'Quem importou, quantas notas entraram e o que deu errado.',
                    },
                    {
                      titulo: 'Cópia dos dados',
                      desc: 'Baixar todas as notas e listas num arquivo.',
                    },
                  ].map((item) => (
                    <View
                      key={item.titulo}
                      style={[
                        estilos.cardEmBreve,
                        { borderColor: tema.cor.borda, borderRadius: tema.raio.cartao },
                      ]}
                    >
                      <Text
                        style={[
                          estilos.emBreveTag,
                          {
                            color: tema.cor.textoSuave,
                            fontFamily: tema.fonte.textoNegrito,
                          },
                        ]}
                      >
                        EM BREVE
                      </Text>
                      <Text
                        style={[
                          estilos.emBreveTitulo,
                          { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
                        ]}
                      >
                        {item.titulo}
                      </Text>
                      <Text
                        style={[
                          estilos.textoSuave,
                          { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                        ]}
                      >
                        {item.desc}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : (
                <View
                  style={[
                    estilos.caixaEmBreve,
                    { borderColor: tema.cor.borda, borderRadius: tema.raio.pequeno },
                  ]}
                >
                  <Text
                    style={[
                      estilos.textoSuave,
                      { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                    ]}
                  >
                    Erros recentes, importações do IMDb e cópia dos dados.
                  </Text>
                </View>
              )}
            </View>
          </View>
        </ScrollView>

        <Modal
          visible={modalAberto}
          transparent
          animationType={ehDesktop ? 'fade' : 'slide'}
          onRequestClose={() => setModalAberto(false)}
        >
          <View
            style={[
              estilos.modalFundo,
              ehDesktop ? estilos.modalFundoDesktop : estilos.modalFundoMobile,
            ]}
          >
            <View
              style={[
                estilos.modalCard,
                ehDesktop ? estilos.modalCardDesktop : estilos.modalCardMobile,
                {
                  backgroundColor: tema.cor.superficie,
                  borderColor: tema.cor.borda,
                  borderRadius: ehDesktop ? tema.raio.cartao : 24,
                },
              ]}
            >
              <View style={[estilos.modalFaixa, { backgroundColor: tema.cor.destaque }]}>
                <View style={estilos.modalFaixaEsquerda}>
                  <IconeEnvelope cor={tema.cor.sobreDestaque} tamanho={18} />
                  <Text
                    style={[
                      estilos.modalFaixaTitulo,
                      {
                        color: tema.cor.sobreDestaque,
                        fontFamily: tema.fonte.textoNegrito,
                      },
                    ]}
                  >
                    Convidar pessoa
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Fechar"
                  onPress={() => setModalAberto(false)}
                  style={estilos.modalBotaoFechar}
                >
                  <Text style={{ color: tema.cor.sobreDestaque, fontSize: 20 }}>×</Text>
                </Pressable>
              </View>

              <PicoteHorizontal corFundoCorte={tema.cor.superficie} tamanhoCorte={14} />

              <ScrollView
                style={estilos.modalCorpoScroll}
                contentContainerStyle={estilos.modalCorpo}
              >
                {conviteEnviado ? (
                  <View style={estilos.blocoModal}>
                    <Text
                      style={[
                        estilos.subtituloSecao,
                        { fontSize: 22 },
                        estiloTituloSecao,
                      ]}
                    >
                      {conviteEnviado.emailSent ? 'Convite enviado' : 'Convite criado'}
                    </Text>
                    <Text
                      style={[
                        estilos.textoSuave,
                        { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                      ]}
                    >
                      {canalConvite === 'whatsapp'
                        ? `Convite criado para ${conviteEnviado.email}. ${whatsAppBloqueado ? 'Toque em Abrir WhatsApp' : 'Envie a mensagem no WhatsApp'} para a pessoa receber o link. Ele vale por 7 dias.`
                        : conviteEnviado.emailSent
                          ? `Mandamos o convite para ${conviteEnviado.email} como ${conviteEnviado.role === 'director' ? 'Diretor' : 'Crítico'}. Ele vale por 7 dias e aparece na lista como convite esperando.`
                          : `Convite criado para ${conviteEnviado.email}. O e-mail não saiu: copie o link abaixo e envie para a pessoa.`}
                    </Text>
                    <View
                      style={[
                        estilos.caixaLinkConvite,
                        {
                          backgroundColor: tema.cor.rebaixada,
                          borderColor: tema.cor.borda,
                          borderRadius: tema.raio.pequeno,
                        },
                      ]}
                    >
                      <Text
                        selectable
                        style={[
                          estilos.linkConviteTexto,
                          { color: tema.cor.texto, fontFamily: tema.fonte.texto },
                        ]}
                      >
                        {conviteEnviado.inviteUrl}
                      </Text>
                    </View>
                    {whatsAppBloqueado ? (
                      <Botao
                        titulo="Abrir WhatsApp"
                        variante="secundario"
                        onPress={() => {
                          void abrirWhatsApp(conviteEnviado, prepararLink());
                        }}
                      />
                    ) : null}
                    <Botao
                      titulo="Fechar"
                      variante="primario"
                      onPress={() => setModalAberto(false)}
                    />
                  </View>
                ) : (
                  <View style={estilos.blocoModal}>
                    <View style={estilos.campoModal}>
                      <Text
                        style={[
                          estilos.rotuloModal,
                          { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                        ]}
                      >
                        E-mail
                      </Text>
                      <TextInput
                        value={emailConvite}
                        onChangeText={setEmailConvite}
                        placeholder="nome@email.com"
                        placeholderTextColor={tema.cor.textoSuave}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        accessibilityLabel="E-mail"
                        style={[
                          estilos.inputModal,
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

                    <View style={estilos.campoModal}>
                      <Text
                        style={[
                          estilos.rotuloModal,
                          { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                        ]}
                      >
                        {ehDesktop
                          ? 'Nome (opcional, aparece no convite)'
                          : 'Nome (opcional)'}
                      </Text>
                      <TextInput
                        value={nomeConvite}
                        onChangeText={setNomeConvite}
                        placeholder="Como chamar essa pessoa"
                        placeholderTextColor={tema.cor.textoSuave}
                        accessibilityLabel="Nome opcional"
                        style={[
                          estilos.inputModal,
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

                    <View style={estilos.campoModal}>
                      <Text
                        style={[
                          estilos.rotuloModal,
                          { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                        ]}
                      >
                        Enviar por
                      </Text>
                      <View style={estilos.opcoesCanal}>
                        {(['email', 'whatsapp'] as const).map((canal) => {
                          const rotulo = canal === 'email' ? 'E-mail' : 'WhatsApp';
                          const marcado = canalConvite === canal;
                          return (
                            <Pressable
                              key={canal}
                              accessibilityRole="button"
                              accessibilityLabel={`Enviar por ${rotulo}`}
                              accessibilityState={{ selected: marcado }}
                              onPress={() => setCanalConvite(canal)}
                              style={[
                                estilos.opcaoCanal,
                                {
                                  backgroundColor: tema.cor.fundo,
                                  borderColor: marcado
                                    ? tema.cor.destaque
                                    : tema.cor.borda,
                                  borderWidth: marcado ? 2 : 1,
                                  borderRadius: tema.raio.pequeno,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  estilos.rotuloModal,
                                  {
                                    color: tema.cor.texto,
                                    fontFamily: tema.fonte.textoSemi,
                                  },
                                ]}
                              >
                                {rotulo}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>

                    {canalConvite === 'whatsapp' ? (
                      <View style={estilos.campoModal}>
                        <Text
                          style={[
                            estilos.rotuloModal,
                            { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                          ]}
                        >
                          WhatsApp
                        </Text>
                        <TextInput
                          value={telefoneConvite}
                          onChangeText={(texto) =>
                            setTelefoneConvite(formatarTelefoneBr(texto))
                          }
                          placeholder="(11)99999-8888"
                          keyboardType="phone-pad"
                          placeholderTextColor={tema.cor.textoSuave}
                          accessibilityLabel="WhatsApp"
                          style={[
                            estilos.inputModal,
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
                    ) : null}

                    <View style={estilos.campoModal}>
                      <Text
                        style={[
                          estilos.rotuloModal,
                          { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                        ]}
                      >
                        Tipo de usuário
                      </Text>
                      <View style={estilos.seletorPapel}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Crítico"
                          accessibilityState={{ selected: papelConvite === 'critic' }}
                          onPress={() => setPapelConvite('critic')}
                          style={[
                            estilos.opcaoPapel,
                            {
                              backgroundColor: tema.cor.cartao,
                              borderColor:
                                papelConvite === 'critic'
                                  ? tema.cor.destaqueTexto
                                  : tema.cor.borda,
                              borderWidth: papelConvite === 'critic' ? 2 : 1,
                              borderRadius: tema.raio.pequeno,
                            },
                          ]}
                        >
                          <View style={estilos.opcaoPapelTopo}>
                            <IconeLapis cor={tema.cor.destaqueTexto} tamanho={18} />
                            <Text
                              style={[
                                estilos.opcaoPapelTitulo,
                                {
                                  color: tema.cor.texto,
                                  fontFamily: tema.fonte.textoNegrito,
                                },
                              ]}
                            >
                              Crítico
                            </Text>
                          </View>
                          <Text
                            style={[
                              estilos.opcaoPapelDesc,
                              {
                                color: tema.cor.textoSuave,
                                fontFamily: tema.fonte.texto,
                              },
                            ]}
                          >
                            {ehDesktop ? 'Dá notas e monta listas' : 'Notas e listas'}
                          </Text>
                        </Pressable>

                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Diretor"
                          accessibilityState={{ selected: papelConvite === 'director' }}
                          onPress={() => setPapelConvite('director')}
                          style={[
                            estilos.opcaoPapel,
                            {
                              backgroundColor: tema.cor.cartao,
                              borderColor:
                                papelConvite === 'director'
                                  ? tema.cor.destaqueTexto
                                  : tema.cor.borda,
                              borderWidth: papelConvite === 'director' ? 2 : 1,
                              borderRadius: tema.raio.pequeno,
                            },
                          ]}
                        >
                          <View style={estilos.opcaoPapelTopo}>
                            <IconeCadeiraDiretor
                              cor={tema.cor.destaqueTexto}
                              tamanho={ehDesktop ? 18 : 14}
                            />
                            <Text
                              style={[
                                estilos.opcaoPapelTitulo,
                                {
                                  color: tema.cor.texto,
                                  fontFamily: tema.fonte.textoNegrito,
                                },
                              ]}
                            >
                              Diretor
                            </Text>
                          </View>
                          <Text
                            style={[
                              estilos.opcaoPapelDesc,
                              {
                                color: tema.cor.textoSuave,
                                fontFamily: tema.fonte.texto,
                              },
                            ]}
                          >
                            {ehDesktop
                              ? 'Também abre a Cabine e convida'
                              : 'Também a Cabine'}
                          </Text>
                        </Pressable>
                      </View>
                    </View>

                    {ehDesktop ? (
                      <View style={estilos.campoModal}>
                        <Text
                          style={[
                            estilos.rotuloModal,
                            { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                          ]}
                        >
                          Recado (opcional)
                        </Text>
                        <TextInput
                          value={recadoConvite}
                          onChangeText={setRecadoConvite}
                          placeholder="Ex.: Entra aí para a gente trocar dicas de série."
                          placeholderTextColor={tema.cor.textoSuave}
                          multiline
                          numberOfLines={3}
                          accessibilityLabel="Recado opcional"
                          style={[
                            estilos.textareaModal,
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
                    ) : null}

                    <Text
                      style={[
                        estilos.fraseConvite,
                        { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                      ]}
                    >
                      {canalConvite === 'whatsapp'
                        ? 'O WhatsApp abre com a mensagem pronta. A pessoa cria a senha dela pelo link.'
                        : 'A pessoa recebe o e-mail de convite e cria a senha dela pelo link.'}
                    </Text>

                    {erroModal ? (
                      <Text
                        accessibilityRole="alert"
                        style={[
                          estilos.feedbackErro,
                          {
                            color: tema.cor.destaqueTexto,
                            fontFamily: tema.fonte.textoSemi,
                          },
                        ]}
                      >
                        {erroModal}
                      </Text>
                    ) : null}

                    <View style={estilos.acoesModal}>
                      <View style={estilos.acaoModalFlex}>
                        <Botao
                          titulo="Cancelar"
                          variante="fantasma"
                          onPress={() => setModalAberto(false)}
                        />
                      </View>
                      <View style={estilos.acaoModalSalvar}>
                        <Botao
                          titulo="Enviar convite"
                          variante="primario"
                          carregando={criarConvite.isPending}
                          onPress={() => {
                            void aoEnviarConvite();
                          }}
                        />
                      </View>
                    </View>
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </ShellWeb>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  conteudoScroll: { paddingBottom: 56 },
  container: { width: '100%', maxWidth: 1160, alignSelf: 'center' },
  estadoCentro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
  },
  voltarMobile: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40 },
  voltarMobileTexto: { fontSize: 15, fontWeight: '600' },
  cabecalho: { gap: 8 },
  tituloLinha: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
  titulo: { fontSize: 30 },
  tagCabecalho: { paddingHorizontal: 10, paddingVertical: 4 },
  tagCabecalhoTexto: { fontSize: 12, fontWeight: '700', letterSpacing: 0.6 },
  subtituloPagina: { fontSize: 15, lineHeight: 22, maxWidth: 760 },
  secao: { gap: 14 },
  subtituloSecao: { fontSize: 18 },
  textoSuave: { fontSize: 14, lineHeight: 20 },
  gradeNumeros: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'stretch',
    gap: 14,
  },
  cardNumero: {
    borderWidth: 1,
    overflow: 'hidden',
    alignSelf: 'stretch',
    justifyContent: 'space-between',
  },
  cardNumeroTopo: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10 },
  valorNumero: { fontSize: 32, fontWeight: '700' },
  cardNumeroBase: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 12 },
  rotuloNumero: { fontSize: 13, fontWeight: '600' },
  cabecalhoPessoas: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  cabecalhoPessoasTexto: { flex: 1, minWidth: 220, gap: 4 },
  listaPessoas: { gap: 12 },
  cardPessoa: { borderWidth: 1, overflow: 'hidden' },
  pessoaLinhaPrincipal: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  // O respiro vertical fica nas colunas: na linha, ele soltava o picote das bordas.
  pessoaAvatarCol: { paddingRight: 4, paddingVertical: 10 },
  avatarConvite: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarConviteTexto: { fontSize: 18, fontWeight: '700' },
  pessoaDados: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 8,
    paddingVertical: 12,
    gap: 8,
  },
  conviteToque: { minHeight: 44, gap: 2 },
  pessoaNomeLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  pessoaNome: { fontSize: 15, fontWeight: '700' },
  papelCritico: { fontSize: 13, fontWeight: '600' },
  pessoaMeta: { fontSize: 13 },
  pessoaAcoes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  confirmacaoLinha: {
    borderTopWidth: 1,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  confirmacaoBotoes: { flexDirection: 'row', gap: 8 },
  gradeTipos: { flexDirection: 'row', alignItems: 'stretch', gap: 16 },
  cardTipo: {
    flex: 1,
    alignSelf: 'stretch',
    flexDirection: 'row',
    borderWidth: 1,
    overflow: 'hidden',
  },
  faixaTipo: { width: 58, alignItems: 'center', justifyContent: 'center', padding: 12 },
  corpoTipo: { flex: 1, padding: 16, gap: 4 },
  rotuloTipoEye: { fontSize: 11, fontWeight: '700', letterSpacing: 0.7 },
  tituloTipo: { fontSize: 22, marginBottom: 4 },
  itemTipo: { fontSize: 14, lineHeight: 20 },
  cardCache: {
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 14,
  },
  cacheNumeroBloco: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  cacheValor: { fontSize: 28, fontWeight: '700' },
  gradeApisDesktop: { flexDirection: 'row', alignItems: 'stretch', gap: 16 },
  listaApisMobile: { gap: 12 },
  cardApi: { borderWidth: 1, overflow: 'hidden', justifyContent: 'space-between' },
  cardApiDesktop: { flex: 1, minWidth: 0, alignSelf: 'stretch' },
  cardApiTopo: { paddingHorizontal: 18, paddingTop: 16, paddingBottom: 10, gap: 4 },
  cardApiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  apiNome: { fontSize: 16, fontWeight: '700' },
  apiStatus: { fontSize: 12, fontWeight: '600' },
  apiDesc: { fontSize: 13, lineHeight: 18 },
  cardApiBase: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 16, gap: 8 },
  apiMetricasLinha: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  apiMetrica: { fontSize: 15, fontWeight: '700' },
  apiLimite: { fontSize: 13 },
  barraFundo: { width: '100%', height: 6, borderRadius: 3, overflow: 'hidden' },
  barraPreenchimento: { height: '100%', borderRadius: 3 },
  apiRodape: { fontSize: 12, lineHeight: 17 },
  gradeEmBreveDesktop: { flexDirection: 'row', gap: 16 },
  cardEmBreve: {
    flex: 1,
    minWidth: 0,
    borderWidth: 2,
    borderStyle: 'dashed',
    padding: 16,
    gap: 4,
  },
  emBreveTag: { fontSize: 10, fontWeight: '700', letterSpacing: 0.8 },
  emBreveTitulo: { fontSize: 15, fontWeight: '700' },
  caixaEmBreve: { borderWidth: 2, borderStyle: 'dashed', padding: 16 },
  feedbackSucesso: { fontSize: 14, fontWeight: '600' },
  feedbackErro: { fontSize: 14, fontWeight: '600' },
  pressionado: { opacity: 0.82 },
  modalFundo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.48)' },
  modalFundoDesktop: { justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalFundoMobile: { justifyContent: 'flex-end' },
  modalCard: { width: '100%', borderWidth: 1, overflow: 'hidden', maxHeight: '90%' },
  modalCardDesktop: { maxWidth: 560 },
  modalCardMobile: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  modalFaixa: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  modalFaixaEsquerda: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  modalFaixaTitulo: { fontSize: 15, fontWeight: '700' },
  modalBotaoFechar: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCorpoScroll: { maxHeight: 540 },
  modalCorpo: { padding: 22 },
  blocoModal: { gap: 14 },
  opcoesCanal: {
    flexDirection: 'row',
    gap: 8,
  },
  opcaoCanal: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  campoModal: { gap: 6 },
  rotuloModal: { fontSize: 14, fontWeight: '600' },
  inputModal: { minHeight: 46, borderWidth: 1, paddingHorizontal: 14, fontSize: 15 },
  textareaModal: {
    minHeight: 86,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    textAlignVertical: 'top',
  },
  seletorPapel: { flexDirection: 'row', gap: 10 },
  opcaoPapel: { flex: 1, padding: 12, gap: 4 },
  opcaoPapelTopo: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  opcaoPapelTitulo: { fontSize: 15, fontWeight: '700' },
  opcaoPapelDesc: { fontSize: 12, lineHeight: 16 },
  fraseConvite: { fontSize: 13, lineHeight: 19 },
  caixaLinkConvite: { borderWidth: 1, padding: 12 },
  linkConviteTexto: { fontSize: 13 },
  acoesModal: { flexDirection: 'row', gap: 10, marginTop: 4 },
  // Largura do próprio rótulo: em 1/3 da linha, "Cancelar" quebrava no celular.
  acaoModalFlex: { flexShrink: 0 },
  acaoModalSalvar: { flex: 1 },
});
