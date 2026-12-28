import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  AppState,
  Easing,
  Modal,
  Platform,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ColorValue,
} from 'react-native';
import { usePathname, useRouter } from 'expo-router';

import { useAtualizarPerfil, usePerfil } from '../dados/consultas/perfil';
import { useSession } from '../dados/sessao';
import {
  calcularRolagem,
  posicionarCartao,
  type Retangulo,
} from '../dominio/posicaoDoCartao';
import {
  duracaoMs,
  ETAPAS,
  partirNegrito,
  ROTEIRO,
  type IconeDaCapa,
  type ParteId,
} from '../dominio/roteiroDaApresentacao';
import { useTema } from '../temas/ThemeProvider';
import { useReduzirMovimento } from '../temas/useReduzirMovimento';
import { Botao } from './Botao';
import { IconeBookmark, IconeOlho, IconeProjecao, IconeSelo } from './Icones';
import { ApresentacaoContexto, type SecaoRegistrada } from './ParteDaApresentacao';
import { TituloFocavel } from './TituloFocavel';

const ULTIMA = ETAPAS.length - 1;
const INTERVALO_MEDIDA_MS = 250;
/** Conteúdo que ainda carrega empurra a seção: tenta de novo, mas não para sempre. */
const MAX_ROLAGENS = 4;
const INTERVALO_ROLAGEM_MS = 700;

const ICONES: Record<
  IconeDaCapa,
  { rotulo: string; Icone: React.ComponentType<{ cor: ColorValue; tamanho?: number }> }
> = {
  marcador: { rotulo: 'Marcador', Icone: IconeBookmark },
  olho: { rotulo: 'Olho', Icone: IconeOlho },
  selo: { rotulo: 'Selo', Icone: IconeSelo },
  projetor: { rotulo: 'Projetor', Icone: IconeProjecao },
};

type Secoes = Map<ParteId, Set<SecaoRegistrada>>;

/** O tempo só corre com o app na frente e sem leitor de tela lendo o cartão. */
function useTempoLiberado(): boolean {
  const [naFrente, setNaFrente] = useState(true);
  const [leitorDeTela, setLeitorDeTela] = useState(false);

  useEffect(() => {
    const inscricao = AppState.addEventListener('change', (estado) =>
      setNaFrente(estado === 'active'),
    );
    return () => inscricao.remove();
  }, []);

  useEffect(() => {
    // Na web a resposta é sempre "ligado", então não serve para decidir.
    if (Platform.OS === 'web') {
      return;
    }
    let cancelado = false;
    AccessibilityInfo.isScreenReaderEnabled()
      .then((ligado) => {
        if (!cancelado) {
          setLeitorDeTela(ligado);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelado = true;
    };
  }, []);

  return naFrente && !leitorDeTela;
}

/** Mede a seção da parte enquanto ela está aberta e a traz para a vista. */
function useAlvo(
  secoes: React.RefObject<Secoes>,
  parte: ParteId | null,
  alturaCartao: number,
  reduzirMovimento: boolean,
): Retangulo | null {
  const { width: largura, height: altura } = useWindowDimensions();
  const [medido, setMedido] = useState<{ parte: ParteId; alvo: Retangulo } | null>(null);

  useEffect(() => {
    if (!parte || alturaCartao === 0) {
      return;
    }
    let cancelado = false;
    let rolagens = 0;
    let ultimaRolagem = 0;

    function medir(daParte: ParteId) {
      const registradas = [...(secoes.current.get(daParte) ?? [])];
      const secao = registradas.sort((a, b) => a.ordem - b.ordem)[0];
      if (!secao) {
        setMedido(null);
        return;
      }
      secao.medir((novo) => {
        if (cancelado) {
          return;
        }
        setMedido((atual) =>
          atual?.parte === daParte &&
          atual.alvo.x === novo.x &&
          atual.alvo.y === novo.y &&
          atual.alvo.largura === novo.largura &&
          atual.alvo.altura === novo.altura
            ? atual
            : { parte: daParte, alvo: novo },
        );
        if (
          novo.largura === 0 ||
          rolagens >= MAX_ROLAGENS ||
          Date.now() - ultimaRolagem < INTERVALO_ROLAGEM_MS
        ) {
          return;
        }
        secao.lista?.medir((y, deslocamento) => {
          const destino = calcularRolagem({ largura, altura }, novo, alturaCartao, {
            y,
            deslocamento,
          });
          if (destino !== null && !cancelado) {
            rolagens += 1;
            ultimaRolagem = Date.now();
            secao.lista?.rolar(destino, !reduzirMovimento);
          }
        });
      });
    }

    medir(parte);
    const intervalo = setInterval(() => medir(parte), INTERVALO_MEDIDA_MS);
    return () => {
      cancelado = true;
      clearInterval(intervalo);
    };
  }, [altura, alturaCartao, largura, parte, reduzirMovimento, secoes]);

  return medido && medido.parte === parte ? medido.alvo : null;
}

/** Barra de tempo da parte; com movimento reduzido, mostra só em que parte está. */
function BarraDeTempo({
  indice,
  duracao,
  rodando,
  aoTerminar,
  reduzirMovimento,
}: {
  indice: number;
  duracao: number;
  rodando: boolean;
  aoTerminar: () => void;
  reduzirMovimento: boolean;
}) {
  const { tema } = useTema();
  const restanteRef = useRef(duracao);
  const aoTerminarRef = useRef(aoTerminar);
  const [progresso] = useState(() => new Animated.Value(0));

  useEffect(() => {
    aoTerminarRef.current = aoTerminar;
  }, [aoTerminar]);

  useEffect(() => {
    if (!rodando) {
      return;
    }
    const inicio = Date.now();
    const espera = setTimeout(() => aoTerminarRef.current(), restanteRef.current);
    return () => {
      clearTimeout(espera);
      restanteRef.current = Math.max(0, restanteRef.current - (Date.now() - inicio));
    };
  }, [rodando]);

  useEffect(() => {
    if (!rodando || reduzirMovimento) {
      return;
    }
    const animacao = Animated.timing(progresso, {
      toValue: 1,
      duration: restanteRef.current,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    animacao.start();
    return () => animacao.stop();
  }, [progresso, reduzirMovimento, rodando]);

  return (
    <View style={[estilos.barra, { backgroundColor: tema.cor.borda }]}>
      <Animated.View
        style={[
          estilos.barraCheia,
          {
            backgroundColor: tema.cor.destaqueTexto,
            width: reduzirMovimento
              ? `${((indice + 1) / ETAPAS.length) * 100}%`
              : progresso.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%'],
                }),
          },
        ]}
      />
    </View>
  );
}

function Camada({
  indice,
  secoes,
  irPara,
  fechar,
}: {
  indice: number;
  secoes: React.RefObject<Secoes>;
  irPara: (indice: number) => void;
  fechar: () => void;
}) {
  const { tema } = useTema();
  const janela = useWindowDimensions();
  const reduzirMovimento = useReduzirMovimento();
  const tempoLiberado = useTempoLiberado();
  const [pausada, setPausada] = useState(false);
  const [medida, setMedida] = useState({ indice: -1, altura: 0 });
  const etapa = ETAPAS[indice];
  // A altura do cartão anterior não vale para o texto novo.
  const alturaCartao = medida.indice === indice ? medida.altura : 0;
  const { destaque, cartao } = posicionarCartao(
    { largura: janela.width, altura: janela.height },
    useAlvo(secoes, etapa.parte, alturaCartao, reduzirMovimento),
    alturaCartao,
  );
  const ultima = indice === ULTIMA;
  const naParte = etapa.parte !== null;
  const texto = { color: tema.cor.texto, fontFamily: tema.fonte.texto };
  const contorno = Math.max(janela.width, janela.height);

  return (
    <View style={estilos.tela}>
      {destaque ? (
        // Uma moldura maior que a tela escurece tudo, menos o miolo arredondado.
        <View
          pointerEvents="none"
          style={[
            estilos.moldura,
            {
              left: destaque.x - contorno,
              top: destaque.y - contorno,
              width: destaque.largura + 2 * contorno,
              height: destaque.altura + 2 * contorno,
              borderWidth: contorno,
              borderRadius: contorno + tema.raio.pequeno,
            },
          ]}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, estilos.escuro]} />
      )}
      {destaque ? (
        <View
          testID="destaque-apresentacao"
          pointerEvents="none"
          style={[
            estilos.contorno,
            {
              left: destaque.x,
              top: destaque.y,
              width: destaque.largura,
              height: destaque.altura,
              borderColor: tema.cor.destaque,
              borderRadius: tema.raio.pequeno,
            },
          ]}
        />
      ) : null}

      <View
        key={indice}
        testID="cartao-apresentacao"
        onLayout={(evento) => {
          const { height } = evento.nativeEvent.layout;
          setMedida({ indice, altura: height });
        }}
        style={[
          estilos.cartao,
          ultima && estilos.cartaoFinal,
          {
            left: cartao.left,
            top: cartao.top,
            width: cartao.largura,
            // Só aparece já no lugar certo.
            opacity: alturaCartao > 0 ? 1 : 0,
            backgroundColor: tema.cor.superficie,
            borderColor: tema.cor.borda,
            borderRadius: tema.raio.cartao,
          },
        ]}
      >
        {ultima ? null : (
          <View style={estilos.topo}>
            <Text
              style={[
                estilos.menu,
                { color: tema.cor.textoSuave, fontFamily: tema.fonte.textoSemi },
              ]}
            >
              {naParte ? `${etapa.menu} · ${indice} de ${ROTEIRO.length}` : ''}
            </Text>
            <Botao titulo="Pular" variante="fantasma" onPress={fechar} />
          </View>
        )}
        <TituloFocavel chave={indice}>
          <Text
            style={{
              fontSize: naParte ? 21 : 26,
              color: tema.cor.texto,
              fontFamily: tema.fonte.titulo,
              fontWeight: tema.fonte.tituloPeso,
              textTransform: tema.fonte.tituloTransform,
              letterSpacing: tema.fonte.tituloEspacamento,
            }}
          >
            {etapa.titulo}
          </Text>
        </TituloFocavel>

        {etapa.itens ? (
          <View style={estilos.itens}>
            {etapa.itens.map((item) => {
              const { rotulo, Icone } = ICONES[item.icone];
              return (
                <View
                  key={item.icone}
                  accessible
                  accessibilityLabel={`${rotulo}: ${item.texto}`}
                  style={estilos.item}
                >
                  <View style={[estilos.icone, { borderColor: tema.cor.textoSuave }]}>
                    <Icone cor={tema.cor.texto} tamanho={18} />
                  </View>
                  <Text style={[estilos.texto, estilos.textoItem, texto]}>
                    {item.texto}
                  </Text>
                </View>
              );
            })}
          </View>
        ) : (
          <Text style={[estilos.texto, texto]}>
            {partirNegrito(etapa.texto).map((trecho) => (
              <Text
                key={trecho.texto}
                style={trecho.negrito && { fontFamily: tema.fonte.textoNegrito }}
              >
                {trecho.texto}
              </Text>
            ))}
          </Text>
        )}

        {ultima ? (
          <View style={estilos.fim}>
            <Botao titulo="Começar a usar" onPress={fechar} />
          </View>
        ) : (
          <>
            <BarraDeTempo
              indice={indice}
              duracao={duracaoMs(etapa.texto)}
              rodando={tempoLiberado && !pausada}
              aoTerminar={() => irPara(indice + 1)}
              reduzirMovimento={reduzirMovimento}
            />
            <View style={estilos.acoes}>
              <Botao
                titulo={pausada ? 'Continuar' : 'Pausar'}
                variante="fantasma"
                onPress={() => setPausada(!pausada)}
              />
              {indice > 0 ? (
                <Botao
                  titulo="Voltar"
                  variante="fantasma"
                  onPress={() => irPara(indice - 1)}
                />
              ) : null}
              <Botao
                titulo="Avançar"
                variante="fantasma"
                onPress={() => irPara(indice + 1)}
              />
            </View>
          </>
        )}
      </View>
    </View>
  );
}

/**
 * Apresentação que passa sozinha na primeira vez na Bilheteria. Fica no layout das abas
 * para continuar aberta quando troca de menu.
 */
export function ApresentacaoDoApp({ children }: { children: React.ReactNode }) {
  const { sessao } = useSession();
  const userId = sessao?.user?.id ?? null;
  const perfil = usePerfil();
  const { mutateAsync } = useAtualizarPerfil();
  const router = useRouter();
  const pathname = usePathname();
  const secoes = useRef<Secoes>(new Map());
  const [aberta, setAberta] = useState<{ userId: string; indice: number } | null>(null);
  // Se a gravação falhar, não reabre em cima de quem acabou de fechar.
  const [vistaPor, setVistaPor] = useState<string | null>(null);

  const primeiraVez =
    userId !== null &&
    vistaPor !== userId &&
    perfil.carregado &&
    !perfil.isError &&
    Boolean(perfil.onboardingFinishedAt) &&
    !perfil.appTourSeenAt &&
    pathname === '/';
  if (primeiraVez && aberta?.userId !== userId) {
    setAberta({ userId, indice: 0 });
  }
  const indice = aberta && aberta.userId === userId ? aberta.indice : null;

  const registrar = useCallback((parte: ParteId, secao: SecaoRegistrada) => {
    const registradas = secoes.current.get(parte) ?? new Set();
    registradas.add(secao);
    secoes.current.set(parte, registradas);
    return () => {
      registradas.delete(secao);
    };
  }, []);

  const rever = useCallback(() => {
    if (userId) {
      router.navigate('/');
      setAberta({ userId, indice: 0 });
    }
  }, [router, userId]);

  function marcarVista() {
    if (perfil.appTourSeenAt || vistaPor === userId) {
      return;
    }
    setVistaPor(userId);
    // Sem rede, ela só volta a aparecer na próxima entrada.
    mutateAsync({ appTourSeenAt: new Date().toISOString() }).catch(() => undefined);
  }

  function irPara(novo: number) {
    if (!userId) {
      return;
    }
    if (novo === ULTIMA) {
      marcarVista();
    }
    router.navigate(ETAPAS[novo].rota);
    setAberta({ userId, indice: novo });
  }

  function fechar() {
    marcarVista();
    setAberta(null);
    router.navigate('/');
  }

  const valor = useMemo(
    () => ({ aberta: indice !== null, rever, registrar }),
    [indice, registrar, rever],
  );

  return (
    <ApresentacaoContexto.Provider value={valor}>
      {children}
      {indice !== null ? (
        <Modal
          visible
          transparent
          animationType="none"
          statusBarTranslucent
          navigationBarTranslucent
          onRequestClose={fechar}
        >
          <Camada indice={indice} secoes={secoes} irPara={irPara} fechar={fechar} />
        </Modal>
      ) : null}
    </ApresentacaoContexto.Provider>
  );
}

const ESCURO = 'rgba(0, 0, 0, 0.68)';

const estilos = StyleSheet.create({
  tela: { flex: 1, overflow: 'hidden' },
  escuro: { backgroundColor: ESCURO },
  moldura: { position: 'absolute', borderColor: ESCURO },
  contorno: { position: 'absolute', borderWidth: 3 },
  cartao: {
    position: 'absolute',
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 8,
    gap: 10,
  },
  cartaoFinal: { paddingTop: 18 },
  // Os botões sem fundo têm recuo próprio: a margem alinha o texto deles à borda.
  topo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginRight: -14,
    marginBottom: -10,
  },
  fim: { paddingVertical: 10 },
  menu: { fontSize: 14 },
  texto: { fontSize: 16, lineHeight: 23 },
  itens: { gap: 8 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icone: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoItem: { flex: 1 },
  barra: { height: 5, borderRadius: 3, overflow: 'hidden', marginTop: 4 },
  barraCheia: { height: '100%' },
  acoes: { flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: -14 },
});
