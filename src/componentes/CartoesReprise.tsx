import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type TextStyle,
} from 'react-native';
import { Image } from 'expo-image';
import Svg, { Path, Rect } from 'react-native-svg';

import {
  baixarArquivoReprise,
  compartilharArquivoReprise,
  prepararImagemReprise,
  type AlturaCartaoReprise,
  type ImagemPreparadaReprise,
} from '../dados/compartilharImagem';
import {
  formatarTempoReprise,
  NOME_REPRISE,
  rotuloPeriodoReprise,
  type DadosReprise,
  type IdCenaReprise,
  type PeriodoReprise,
} from '../dominio/reprise';
import { useTema } from '../temas/ThemeProvider';
import { Botao } from './Botao';
import { Logo } from './Logo';
import { PeliculaReprise } from './PeliculaReprise';
import { PicoteHorizontal } from './Picote';

export type TipoCartaoReprise = 'resumo' | 'melhor' | 'tempo';
export type FormatoCartaoReprise = 'story' | 'feed';

export interface CartoesRepriseProps {
  visivel: boolean;
  dados: DadosReprise;
  periodo: PeriodoReprise;
  nomeUsuario: string | null;
  cenaInicial?: IdCenaReprise;
  aoFechar: () => void;
}

const ENDERECO_APP = 'assisteai.io';
const BASE_POSTER = 'https://image.tmdb.org/t/p/w780';
const LARGURA_BASE = 360;

/** Escolhe o cartão inicial a partir da cena em que a pessoa tocou em Compartilhar. */
export function cartaoInicialDaCena(
  cena: IdCenaReprise | undefined,
  dados: DadosReprise,
): TipoCartaoReprise {
  if ((cena === 'melhor' || cena === 'top5') && dados.melhor) {
    return 'melhor';
  }
  if (cena === 'tempo' && dados.tempo.minutos > 0) {
    return 'tempo';
  }
  return 'resumo';
}

function CapaCartao({
  posterPath,
  mostrarCapa,
  largura,
  altura,
  raio,
  textoAlternativo,
  aoCarregar,
}: {
  posterPath: string | null;
  mostrarCapa: boolean;
  largura: number;
  altura: number;
  raio: number;
  textoAlternativo: string;
  aoCarregar: () => void;
}) {
  const { tema } = useTema();

  if (mostrarCapa && posterPath) {
    return (
      <Image
        testID="cartao-reprise-poster"
        source={{ uri: `${BASE_POSTER}${posterPath}` }}
        contentFit="cover"
        accessibilityLabel={textoAlternativo}
        onLoad={aoCarregar}
        onError={aoCarregar}
        style={{
          width: largura,
          height: altura,
          borderRadius: raio,
          backgroundColor: tema.cor.rebaixada,
        }}
      />
    );
  }

  const iconeTamanho = Math.max(20, Math.round(largura * 0.42));

  return (
    <View
      testID="cartao-reprise-sem-capa"
      accessible
      accessibilityRole="image"
      accessibilityLabel={textoAlternativo}
      style={[
        estilos.semCapa,
        {
          width: largura,
          height: altura,
          borderRadius: raio,
          backgroundColor: tema.cor.cartao,
          borderColor: tema.cor.borda,
        },
      ]}
    >
      <Svg width={iconeTamanho} height={iconeTamanho} viewBox="0 0 24 24" fill="none">
        <Rect
          x={3}
          y={4}
          width={18}
          height={16}
          rx={2.5}
          stroke={tema.cor.destaqueTexto}
          strokeWidth={1.8}
        />
        <Path
          d="M7 4V20M17 4V20M3 9H7M17 9H21M3 15H7M17 15H21"
          stroke={tema.cor.destaqueTexto}
          strokeWidth={1.5}
        />
      </Svg>
    </View>
  );
}

function ChaveOpcao({
  rotulo,
  ligada,
  aoAlternar,
}: {
  rotulo: string;
  ligada: boolean;
  aoAlternar: () => void;
}) {
  const { tema } = useTema();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={rotulo}
      accessibilityState={{ checked: ligada }}
      onPress={aoAlternar}
      style={estilos.linhaChave}
    >
      <Text
        style={[
          estilos.rotuloChave,
          { color: tema.cor.texto, fontFamily: tema.fonte.textoMedio },
        ]}
      >
        {rotulo}
      </Text>
      <View
        style={[
          estilos.trilhoChave,
          { backgroundColor: ligada ? tema.cor.destaque : tema.cor.textoSuave },
        ]}
      >
        <View
          style={[
            estilos.pinoChave,
            {
              backgroundColor: tema.cor.superficie,
              transform: [{ translateX: ligada ? 20 : 0 }],
            },
          ]}
        />
      </View>
    </Pressable>
  );
}

/**
 * Modal de compartilhamento da Reprise:
 * 3 cartões (Resumo, O melhor, Tempo de tela) em Story (1080×1920) e Feed (1080×1350),
 * chaves de nome e capa, pré-preparo da imagem para `navigator.share` e botão Baixar de reserva.
 */
export function CartoesReprise({
  visivel,
  dados,
  periodo,
  nomeUsuario,
  cenaInicial,
  aoFechar,
}: CartoesRepriseProps) {
  const { tema } = useTema();
  const janela = useWindowDimensions();
  const cartaoRef = useRef<React.ComponentRef<typeof View>>(null);

  const opcoesCartao = useMemo<{ id: TipoCartaoReprise; rotulo: string }[]>(() => {
    const lista: { id: TipoCartaoReprise; rotulo: string }[] = [
      { id: 'resumo', rotulo: 'Resumo' },
    ];
    if (dados.melhor) {
      lista.push({ id: 'melhor', rotulo: 'O melhor' });
    }
    if (dados.tempo.minutos > 0) {
      lista.push({ id: 'tempo', rotulo: 'Tempo de tela' });
    }
    return lista;
  }, [dados.melhor, dados.tempo.minutos]);

  const [cartao, setCartao] = useState<TipoCartaoReprise>(() =>
    cartaoInicialDaCena(cenaInicial, dados),
  );
  const [formato, setFormato] = useState<FormatoCartaoReprise>('story');
  const [mostrarNome, setMostrarNome] = useState(Boolean(nomeUsuario?.trim()));
  const [mostrarCapa, setMostrarCapa] = useState(true);
  const [posterCarregadoChave, setPosterCarregadoChave] = useState<string | null>(null);
  const [preparadaComChave, setPreparadaComChave] = useState<{
    chave: string;
    imagem: ImagemPreparadaReprise;
  } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const rotulo = useMemo(() => rotuloPeriodoReprise(periodo), [periodo]);
  const nomeLimpo = nomeUsuario?.trim() || '';
  const nomeVisivel = mostrarNome && nomeLimpo.length > 0 ? nomeLimpo : '';

  const alturaExportacao: AlturaCartaoReprise = formato === 'story' ? 1920 : 1350;
  const proporcaoAltura = formato === 'story' ? 640 / 360 : 450 / 360;
  const larguraPrevia = Math.max(
    180,
    Math.min(260, janela.width - 72, Math.round(360 / proporcaoAltura)),
  );
  const alturaPrevia = Math.round(larguraPrevia * proporcaoAltura);
  const u = larguraPrevia / LARGURA_BASE;

  const precisaPoster =
    mostrarCapa &&
    (cartao === 'resumo' || cartao === 'melhor') &&
    Boolean(dados.melhor?.posterPath);
  const chavePoster = precisaPoster
    ? `${cartao}-${dados.melhor?.posterPath ?? ''}`
    : null;
  const posterPronto = !precisaPoster || posterCarregadoChave === chavePoster;

  const nomeArquivo = `reprise-${periodo.slug}-${cartao}-${formato}.png`;
  const chavePreparo = `${nomeArquivo}|${mostrarNome ? '1' : '0'}|${mostrarCapa ? '1' : '0'}`;
  const preparada =
    preparadaComChave?.chave === chavePreparo ? preparadaComChave.imagem : null;

  // Pré-prepara a imagem assim que a prévia e a capa estiverem prontas (antes do toque).
  useEffect(() => {
    if (!visivel || !posterPronto) {
      return;
    }

    let cancelado = false;
    const timer = setTimeout(() => {
      void prepararImagemReprise(cartaoRef, alturaExportacao, nomeArquivo)
        .then((imagem) => {
          if (!cancelado) {
            setPreparadaComChave({ chave: chavePreparo, imagem });
          }
        })
        .catch(() => undefined);
    }, 60);

    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [alturaExportacao, chavePreparo, nomeArquivo, posterPronto, visivel]);

  const estiloTitulo: TextStyle = useMemo(
    () => ({
      fontFamily: tema.fonte.titulo,
      fontWeight: tema.fonte.tituloPeso,
      textTransform: tema.fonte.tituloTransform,
      letterSpacing: tema.fonte.tituloEspacamento,
    }),
    [tema],
  );

  async function garantirImagem(): Promise<ImagemPreparadaReprise> {
    if (preparada) {
      return preparada;
    }
    const nova = await prepararImagemReprise(cartaoRef, alturaExportacao, nomeArquivo);
    setPreparadaComChave({ chave: chavePreparo, imagem: nova });
    return nova;
  }

  async function aoCompartilhar() {
    setErro(null);
    setAviso(null);
    setEnviando(true);
    try {
      const imagem = await garantirImagem();
      const resultado = await compartilharArquivoReprise(imagem);
      if (resultado === 'baixou') {
        setAviso('Imagem salva. Agora é só publicar onde quiser.');
      } else if (resultado === 'enviou') {
        setAviso('Pronto para publicar no app escolhido.');
      }
    } catch {
      setErro('Não foi possível compartilhar a imagem agora.');
    } finally {
      setEnviando(false);
    }
  }

  async function aoBaixar() {
    setErro(null);
    setAviso(null);
    setEnviando(true);
    try {
      const imagem = await garantirImagem();
      await baixarArquivoReprise(imagem);
      setAviso('Imagem salva. Agora é só publicar onde quiser.');
    } catch {
      setErro('Não foi possível baixar a imagem agora.');
    } finally {
      setEnviando(false);
    }
  }

  const melhor = dados.melhor;
  const subtituloMelhor = melhor
    ? melhor.mediaType === 'movie'
      ? melhor.year
        ? `Filme, ${melhor.year}`
        : 'Filme'
      : melhor.seasonNumber !== null
        ? `Série, temporada ${melhor.seasonNumber}`
        : 'Série'
    : '';

  const tempoCurto =
    dados.tempo.minutos > 0
      ? dados.tempo.incompleto
        ? dados.tempo.horas >= 1
          ? `${dados.tempo.horas}h+`
          : `${dados.tempo.minutos}m+`
        : formatarTempoReprise(dados.tempo, 'compacto')
      : '';
  const tempoCartaoTexto = formatarTempoReprise(dados.tempo, 'compacto');

  const periodoEm =
    periodo.tipo === 'ano' ? `em ${periodo.ano}` : `em ${rotulo.curto.toLowerCase()}`;

  function renderizarCartao() {
    const paddingVerticalTopo = formato === 'story' ? 68 * u : 18 * u;
    const paddingVerticalBase = formato === 'story' ? 84 * u : 18 * u;

    return (
      <View
        ref={cartaoRef}
        collapsable={false}
        testID="cartao-reprise-captura"
        style={[
          estilos.cartaoCapturado,
          {
            width: larguraPrevia,
            height: alturaPrevia,
            backgroundColor: tema.cor.destaque,
            paddingTop: paddingVerticalTopo,
            paddingBottom: paddingVerticalBase,
            paddingHorizontal: 22 * u,
            gap: (formato === 'story' ? 16 : 10) * u,
          },
        ]}
      >
        {/* Selo da marca */}
        <View
          style={[
            estilos.pilulaLogo,
            {
              backgroundColor: tema.cor.fundo,
              paddingHorizontal: 12 * u,
              paddingVertical: 5 * u,
            },
          ]}
        >
          <Logo tamanho="pequeno" />
        </View>

        {cartao === 'resumo' ? (
          <>
            {formato === 'story' ? (
              <View style={estilos.blocoCentro}>
                <Text
                  style={[
                    estiloTitulo,
                    estilos.textoCentro,
                    {
                      color: tema.cor.sobreDestaque,
                      fontSize: 30 * u,
                      lineHeight: 33 * u,
                    },
                  ]}
                >
                  {`${NOME_REPRISE} ${rotulo.de}`}
                </Text>
                {nomeVisivel ? (
                  <Text
                    style={[
                      estilos.textoCentro,
                      {
                        color: tema.cor.sobreDestaque,
                        fontFamily: tema.fonte.textoSemi,
                        fontSize: 16 * u,
                      },
                    ]}
                  >
                    {nomeVisivel}
                  </Text>
                ) : null}
              </View>
            ) : null}

            <View
              style={[
                estilos.ingressoCartao,
                {
                  backgroundColor: tema.cor.superficie,
                  borderRadius: 16 * u,
                },
              ]}
            >
              {formato === 'feed' ? (
                <View
                  style={[
                    estilos.faixaTopoFeed,
                    {
                      backgroundColor: tema.cor.cartao,
                      paddingHorizontal: 16 * u,
                      paddingVertical: 10 * u,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: tema.cor.texto,
                      fontFamily: tema.fonte.textoNegrito,
                      fontSize: 13 * u,
                    }}
                  >
                    {`${NOME_REPRISE} ${rotulo.de}`}
                  </Text>
                  {nomeVisivel ? (
                    <Text
                      style={{
                        color: tema.cor.texto,
                        fontFamily: tema.fonte.textoNegrito,
                        fontSize: 13 * u,
                      }}
                    >
                      {nomeVisivel}
                    </Text>
                  ) : null}
                </View>
              ) : null}

              <View
                style={[
                  estilos.linhaNumeros,
                  {
                    paddingHorizontal: 16 * u,
                    paddingVertical: (formato === 'story' ? 18 : 13) * u,
                  },
                ]}
              >
                <View style={estilos.celulaNumero}>
                  <Text
                    style={[
                      estiloTitulo,
                      {
                        color: tema.cor.destaqueTexto,
                        fontSize: 38 * u,
                        lineHeight: 40 * u,
                      },
                    ]}
                  >
                    {dados.filmes}
                  </Text>
                  <Text
                    style={{
                      color: tema.cor.textoSuave,
                      fontFamily: tema.fonte.texto,
                      fontSize: 13 * u,
                    }}
                  >
                    {dados.filmes === 1 ? 'filme' : 'filmes'}
                  </Text>
                </View>

                <View style={estilos.celulaNumero}>
                  <Text
                    style={[
                      estiloTitulo,
                      {
                        color: tema.cor.destaqueTexto,
                        fontSize: 38 * u,
                        lineHeight: 40 * u,
                      },
                    ]}
                  >
                    {dados.series}
                  </Text>
                  <Text
                    style={{
                      color: tema.cor.textoSuave,
                      fontFamily: tema.fonte.texto,
                      fontSize: 13 * u,
                    }}
                  >
                    {dados.series === 1 ? 'série' : 'séries'}
                  </Text>
                </View>

                {tempoCurto ? (
                  <View style={estilos.celulaNumero}>
                    <Text
                      style={[
                        estiloTitulo,
                        {
                          color: tema.cor.destaqueTexto,
                          fontSize: 38 * u,
                          lineHeight: 40 * u,
                        },
                      ]}
                    >
                      {tempoCurto}
                    </Text>
                    <Text
                      style={{
                        color: tema.cor.textoSuave,
                        fontFamily: tema.fonte.texto,
                        fontSize: 13 * u,
                      }}
                    >
                      de tela
                    </Text>
                  </View>
                ) : null}
              </View>

              {melhor ? (
                <>
                  <PicoteHorizontal
                    corFundoCorte={tema.cor.destaque}
                    tamanhoCorte={Math.max(12, Math.round(16 * u))}
                  />
                  <View
                    style={[
                      estilos.blocoMelhorResumo,
                      {
                        paddingHorizontal: 16 * u,
                        paddingVertical: (formato === 'story' ? 16 : 12) * u,
                        gap: 12 * u,
                      },
                    ]}
                  >
                    <CapaCartao
                      posterPath={melhor.posterPath}
                      mostrarCapa={mostrarCapa}
                      largura={Math.round(64 * u)}
                      altura={Math.round(96 * u)}
                      raio={Math.round(6 * u)}
                      textoAlternativo={`Capa de ${melhor.title}`}
                      aoCarregar={() => setPosterCarregadoChave(chavePoster)}
                    />
                    <View style={estilos.textoMelhorResumo}>
                      <Text
                        style={{
                          color: tema.cor.textoSuave,
                          fontFamily: tema.fonte.texto,
                          fontSize: 12 * u,
                        }}
                      >
                        {`O melhor ${rotulo.doPeriodo}`}
                      </Text>
                      <Text
                        numberOfLines={2}
                        style={[
                          estiloTitulo,
                          {
                            color: tema.cor.texto,
                            fontSize: 18 * u,
                            lineHeight: 21 * u,
                          },
                        ]}
                      >
                        {melhor.title}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={{
                          color: tema.cor.textoSuave,
                          fontFamily: tema.fonte.texto,
                          fontSize: 12 * u,
                        }}
                      >
                        {subtituloMelhor}
                      </Text>
                    </View>
                    <View style={estilos.celulaNumero}>
                      <Text
                        style={[
                          estiloTitulo,
                          {
                            color: tema.cor.destaqueTexto,
                            fontSize: 38 * u,
                            lineHeight: 40 * u,
                          },
                        ]}
                      >
                        {melhor.score}
                      </Text>
                      <Text
                        style={{
                          color: tema.cor.textoSuave,
                          fontFamily: tema.fonte.texto,
                          fontSize: 11 * u,
                        }}
                      >
                        nota
                      </Text>
                    </View>
                  </View>
                </>
              ) : null}
            </View>
          </>
        ) : cartao === 'melhor' && melhor ? (
          <>
            <Text
              style={[
                estilos.textoCentro,
                {
                  color: tema.cor.sobreDestaque,
                  fontFamily: tema.fonte.textoSemi,
                  fontSize: 17 * u,
                },
              ]}
            >
              {nomeVisivel
                ? `O melhor ${rotulo.doPeriodo} para ${nomeVisivel}`
                : `O melhor ${rotulo.doPeriodo}`}
            </Text>

            <View style={estilos.posterMelhorCartao}>
              <CapaCartao
                posterPath={melhor.posterPath}
                mostrarCapa={mostrarCapa}
                largura={Math.round((formato === 'story' ? 176 : 122) * u)}
                altura={Math.round((formato === 'story' ? 264 : 183) * u)}
                raio={Math.round(8 * u)}
                textoAlternativo={`Capa de ${melhor.title}`}
                aoCarregar={() => setPosterCarregadoChave(chavePoster)}
              />
              <View
                style={[
                  estilos.seloCircularCartao,
                  {
                    width: Math.round((formato === 'story' ? 78 : 58) * u),
                    height: Math.round((formato === 'story' ? 78 : 58) * u),
                    borderRadius: Math.round((formato === 'story' ? 39 : 29) * u),
                    backgroundColor: tema.cor.cartao,
                    borderColor: tema.cor.destaqueTexto,
                    right: -Math.round(22 * u),
                    bottom: -Math.round(12 * u),
                  },
                ]}
              >
                <Text
                  style={[
                    estiloTitulo,
                    {
                      color: tema.cor.destaqueTexto,
                      fontSize: (formato === 'story' ? 28 : 22) * u,
                      lineHeight: (formato === 'story' ? 30 : 24) * u,
                    },
                  ]}
                >
                  {melhor.score}
                </Text>
                <Text
                  style={{
                    color: tema.cor.destaqueTexto,
                    fontFamily: tema.fonte.textoNegrito,
                    fontSize: 9 * u,
                  }}
                >
                  NOTA
                </Text>
              </View>
            </View>

            <View style={estilos.blocoCentro}>
              <Text
                numberOfLines={2}
                style={[
                  estiloTitulo,
                  estilos.textoCentro,
                  {
                    color: tema.cor.sobreDestaque,
                    fontSize: (formato === 'story' ? 26 : 22) * u,
                    lineHeight: (formato === 'story' ? 29 : 25) * u,
                  },
                ]}
              >
                {melhor.title}
              </Text>
              <Text
                style={[
                  estilos.textoCentro,
                  {
                    color: tema.cor.sobreDestaque,
                    fontFamily: tema.fonte.texto,
                    fontSize: 15 * u,
                  },
                ]}
              >
                {`${subtituloMelhor} · nota ${melhor.score}`}
              </Text>
            </View>
          </>
        ) : (
          <>
            <Text
              style={[
                estilos.textoCentro,
                {
                  color: tema.cor.sobreDestaque,
                  fontFamily: tema.fonte.textoSemi,
                  fontSize: 17 * u,
                },
              ]}
            >
              {nomeVisivel
                ? `O tempo de tela de ${nomeVisivel} ${periodoEm}`
                : `Tempo de tela ${periodoEm}`}
            </Text>

            <Text
              style={[
                estiloTitulo,
                estilos.textoCentro,
                {
                  color: tema.cor.sobreDestaque,
                  fontSize: (formato === 'story' ? 76 : 62) * u,
                  lineHeight: (formato === 'story' ? 80 : 66) * u,
                },
              ]}
            >
              {tempoCartaoTexto}
            </Text>

            <View style={estilos.peliculaWrapCartao}>
              <PeliculaReprise
                quadros={dados.tempo.quadrosPelicula}
                unidade={dados.tempo.unidadeQuadro}
                corFita={tema.cor.sobreDestaque}
                corQuadro={tema.cor.destaque}
                compacto
              />
            </View>

            <Text
              style={[
                estilos.textoCentro,
                {
                  color: tema.cor.sobreDestaque,
                  fontFamily: tema.fonte.texto,
                  fontSize: 15 * u,
                },
              ]}
            >
              {dados.tempo.unidadeQuadro === 'dia'
                ? 'Cada quadro é 1 dia.'
                : 'Cada quadro é 1 hora.'}
            </Text>
          </>
        )}

        <Text
          style={{
            color: tema.cor.sobreDestaque,
            fontFamily: tema.fonte.textoNegrito,
            fontSize: 15 * u,
          }}
        >
          {ENDERECO_APP}
        </Text>
      </View>
    );
  }

  return (
    <Modal visible={visivel} animationType="slide" onRequestClose={aoFechar}>
      <View style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}>
        <View style={[estilos.cabecalho, { borderBottomColor: tema.cor.borda }]}>
          <Text style={[estiloTitulo, estilos.tituloModal, { color: tema.cor.texto }]}>
            Compartilhar
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar para a reprise"
            onPress={aoFechar}
            style={({ pressed }) => [estilos.botaoFechar, pressed && estilos.pressionado]}
          >
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path
                d="M6 6L18 18M18 6L6 18"
                stroke={tema.cor.texto}
                strokeWidth={2.2}
                strokeLinecap="round"
              />
            </Svg>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={estilos.corpo}
          showsVerticalScrollIndicator={false}
        >
          {/* Prévia do cartão */}
          <View
            style={[
              estilos.caixaPrevia,
              {
                backgroundColor: tema.cor.fundoPagina,
                borderRadius: tema.raio.cartao,
              },
            ]}
          >
            {renderizarCartao()}
          </View>

          {/* Seletor de cartão */}
          <View style={estilos.blocoControle}>
            <Text
              style={[
                estilos.tituloControle,
                { color: tema.cor.textoSuave, fontFamily: tema.fonte.textoSemi },
              ]}
            >
              Cartão
            </Text>
            <View style={estilos.chips}>
              {opcoesCartao.map((opcao) => {
                const ativo = cartao === opcao.id;
                return (
                  <Pressable
                    key={opcao.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: ativo }}
                    onPress={() => {
                      setCartao(opcao.id);
                      setAviso(null);
                      setErro(null);
                    }}
                    style={[
                      estilos.chip,
                      {
                        borderRadius: tema.raio.botao,
                        backgroundColor: ativo
                          ? tema.cor.destaqueSuave
                          : tema.cor.superficie,
                        borderColor: ativo ? tema.cor.destaqueTexto : tema.cor.borda,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        estilos.textoChip,
                        {
                          color: ativo ? tema.cor.sobreDestaqueSuave : tema.cor.texto,
                          fontFamily: tema.fonte.textoSemi,
                        },
                      ]}
                    >
                      {opcao.rotulo}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Seletor de formato (Story / Feed) */}
          <View style={estilos.blocoControle}>
            <Text
              style={[
                estilos.tituloControle,
                { color: tema.cor.textoSuave, fontFamily: tema.fonte.textoSemi },
              ]}
            >
              Formato
            </Text>
            <View style={estilos.chips}>
              {(
                [
                  { id: 'story', rotulo: 'Story (9:16)' },
                  { id: 'feed', rotulo: 'Feed (4:5)' },
                ] as const
              ).map((opcao) => {
                const ativo = formato === opcao.id;
                return (
                  <Pressable
                    key={opcao.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: ativo }}
                    onPress={() => {
                      setFormato(opcao.id);
                      setAviso(null);
                      setErro(null);
                    }}
                    style={[
                      estilos.chip,
                      {
                        borderRadius: tema.raio.botao,
                        backgroundColor: ativo
                          ? tema.cor.destaqueSuave
                          : tema.cor.superficie,
                        borderColor: ativo ? tema.cor.destaqueTexto : tema.cor.borda,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        estilos.textoChip,
                        {
                          color: ativo ? tema.cor.sobreDestaqueSuave : tema.cor.texto,
                          fontFamily: tema.fonte.textoSemi,
                        },
                      ]}
                    >
                      {opcao.rotulo}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Chaves de privacidade */}
          <View
            style={[
              estilos.caixaChaves,
              {
                backgroundColor: tema.cor.superficie,
                borderColor: tema.cor.borda,
                borderRadius: tema.raio.cartao,
              },
            ]}
          >
            <ChaveOpcao
              rotulo="Mostrar meu nome"
              ligada={mostrarNome}
              aoAlternar={() => setMostrarNome((v) => !v)}
            />
            <View style={[estilos.divisor, { backgroundColor: tema.cor.borda }]} />
            <ChaveOpcao
              rotulo="Mostrar a capa"
              ligada={mostrarCapa}
              aoAlternar={() => setMostrarCapa((v) => !v)}
            />
          </View>

          {aviso ? (
            <Text
              accessibilityLiveRegion="polite"
              style={[
                estilos.mensagem,
                {
                  color: tema.cor.sobreDestaqueSuave,
                  backgroundColor: tema.cor.destaqueSuave,
                  borderRadius: tema.raio.pequeno,
                  fontFamily: tema.fonte.textoSemi,
                },
              ]}
            >
              {aviso}
            </Text>
          ) : null}

          {erro ? (
            <Text
              accessibilityRole="alert"
              style={[
                estilos.mensagem,
                {
                  color: tema.cor.destaqueTexto,
                  backgroundColor: tema.cor.cartao,
                  borderRadius: tema.raio.pequeno,
                  fontFamily: tema.fonte.textoSemi,
                },
              ]}
            >
              {erro}
            </Text>
          ) : null}
        </ScrollView>

        <View
          style={[
            estilos.rodape,
            {
              backgroundColor: tema.cor.superficie,
              borderTopColor: tema.cor.borda,
            },
          ]}
        >
          <Botao
            titulo="Compartilhar"
            desabilitado={!posterPronto}
            carregando={enviando}
            onPress={() => {
              void aoCompartilhar();
            }}
          />
          <Botao
            titulo="Baixar imagem"
            variante="secundario"
            desabilitado={!posterPronto || enviando}
            onPress={() => {
              void aoBaixar();
            }}
          />
        </View>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  tela: {
    flex: 1,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  tituloModal: {
    fontSize: 24,
  },
  botaoFechar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressionado: {
    opacity: 0.75,
  },
  corpo: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 16,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  caixaPrevia: {
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartaoCapturado: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: 10,
  },
  pilulaLogo: {
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blocoCentro: {
    alignItems: 'center',
    gap: 4,
  },
  textoCentro: {
    textAlign: 'center',
  },
  ingressoCartao: {
    width: '100%',
    overflow: 'hidden',
  },
  faixaTopoFeed: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  linhaNumeros: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: 8,
  },
  celulaNumero: {
    alignItems: 'center',
  },
  blocoMelhorResumo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  textoMelhorResumo: {
    flex: 1,
    gap: 2,
  },
  posterMelhorCartao: {
    position: 'relative',
    transform: [{ rotate: '-2deg' }],
    marginVertical: 4,
  },
  seloCircularCartao: {
    position: 'absolute',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-10deg' }],
  },
  peliculaWrapCartao: {
    width: '100%',
  },
  semCapa: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blocoControle: {
    gap: 8,
  },
  tituloControle: {
    fontSize: 13,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoChip: {
    fontSize: 14,
  },
  caixaChaves: {
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  linhaChave: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rotuloChave: {
    fontSize: 15,
    flex: 1,
  },
  trilhoChave: {
    width: 48,
    height: 28,
    borderRadius: 14,
    padding: 3,
    justifyContent: 'center',
  },
  pinoChave: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  divisor: {
    height: 1,
    width: '100%',
  },
  mensagem: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    textAlign: 'center',
  },
  rodape: {
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
});
