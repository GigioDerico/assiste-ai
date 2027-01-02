import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type TextStyle,
} from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { ouvirTecladoReprise } from '../dados/tecladoReprise';
import {
  DURACAO_CENA_REPRISE_MS,
  formatarTempoReprise,
  NOME_REPRISE,
  rotuloPeriodoReprise,
  type DadosReprise,
  type DestaqueSerieReprise,
  type IdCenaReprise,
  type PeriodoReprise,
} from '../dominio/reprise';
import { useTema } from '../temas/ThemeProvider';
import type { Tema } from '../temas/tokens';
import { useReduzirMovimento } from '../temas/useReduzirMovimento';
import { useResponsivo } from '../temas/useResponsivo';
import { PicoteHorizontal } from './Picote';
import { PeliculaReprise } from './PeliculaReprise';
import { Poster } from './Poster';

export interface RepriseCenasProps {
  dados: DadosReprise;
  periodo: PeriodoReprise;
  aoFechar: () => void;
  /** Disponibilizado na Etapa 5 (Cartões) para abrir a prévia de compartilhamento. */
  aoCompartilhar?: (cenaAtual: IdCenaReprise) => void;
  /** Reabre a tela "Conferir as datas" para ajustar títulos em lote. */
  aoAjustarDatas?: () => void;
  carregandoAjusteDatas?: boolean;
  aoMudarCena?: (cena: IdCenaReprise, indice: number) => void;
  /** Pausa temporariamente o avanço automático (ex.: enquanto o modal de compartilhar está aberto). */
  pausadoExterno?: boolean;
}

type ChavePaleta = 'k1' | 'k2' | 'k3' | 'k4';

interface PaletaCena {
  fundo: string;
  texto: string;
  destaque: string;
  superficieBotao: string;
  textoBotao: string;
}

const PALETA_POR_CENA: Record<IdCenaReprise, ChavePaleta> = {
  abertura: 'k1',
  filmes: 'k2',
  series: 'k3',
  tempo: 'k4',
  meses: 'k3',
  generos: 'k2',
  top5: 'k4',
  melhor: 'k1',
  resumo: 'k4',
};

const MESES_POR_EXTENSO = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const;

function resolverPaleta(tema: Tema, cena: IdCenaReprise): PaletaCena {
  const tipo = PALETA_POR_CENA[cena];
  switch (tipo) {
    case 'k1':
      return {
        fundo: tema.cor.texto,
        texto: tema.cor.fundo,
        destaque: tema.cor.fundo,
        superficieBotao: tema.cor.fundo,
        textoBotao: tema.cor.texto,
      };
    case 'k2':
      return {
        fundo: tema.cor.destaque,
        texto: tema.cor.sobreDestaque,
        destaque: tema.cor.sobreDestaque,
        superficieBotao: tema.cor.sobreDestaque,
        textoBotao: tema.cor.destaque,
      };
    case 'k3':
      return {
        fundo: tema.cor.fundo,
        texto: tema.cor.texto,
        destaque: tema.cor.destaqueTexto,
        superficieBotao: tema.cor.texto,
        textoBotao: tema.cor.fundo,
      };
    case 'k4':
      return {
        fundo: tema.cor.cartao,
        texto: tema.cor.texto,
        destaque: tema.cor.destaqueTexto,
        superficieBotao: tema.cor.texto,
        textoBotao: tema.cor.cartao,
      };
  }
}

function formatarDiaMesExtenso(dataIso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dataIso.trim());
  if (!match) return dataIso;
  const mes = Number.parseInt(match[2], 10);
  const dia = Number.parseInt(match[3], 10);
  const nomeMes = MESES_POR_EXTENSO[mes - 1];
  if (!nomeMes) return dataIso;
  return `${dia} de ${nomeMes}`;
}

function formatarListaTemporadas(serie: DestaqueSerieReprise): string {
  const temps = serie.temporadas;
  if (temps.length === 0) {
    return 'Série inteira';
  }
  if (temps.length === 1) {
    return `Temporada ${temps[0]}`;
  }
  if (temps.length === 2) {
    return `Temporadas ${temps[0]} e ${temps[1]}`;
  }
  let sequencial = true;
  for (let i = 1; i < temps.length; i += 1) {
    if (temps[i] !== temps[i - 1] + 1) {
      sequencial = false;
      break;
    }
  }
  if (sequencial) {
    return `Temporadas ${temps[0]} a ${temps[temps.length - 1]}`;
  }
  return `Temporadas ${temps.slice(0, -1).join(', ')} e ${temps[temps.length - 1]}`;
}

function fraseTempoDeTela(dados: DadosReprise): string {
  const horas = dados.tempo.horas;
  if (dados.tipo === 'ano') {
    const dias = Math.max(1, Math.round(dados.tempo.minutos / (60 * 24)));
    return dias === 1
      ? 'Um dia inteiro seguido de filmes e séries.'
      : `Cerca de ${dias} dias seguidos de filmes e séries.`;
  }
  if (horas >= 48) {
    const dias = Math.round(horas / 24);
    return `${dias} dias inteiros no sofá, sem levantar.`;
  }
  if (horas >= 24) {
    return 'Mais de um dia inteiro no sofá.';
  }
  return 'Horas bem aproveitadas na frente da tela.';
}

function montarTextoAcessivelCena(
  cena: IdCenaReprise,
  dados: DadosReprise,
  periodo: PeriodoReprise,
): string {
  const rotulo = rotuloPeriodoReprise(periodo);
  switch (cena) {
    case 'abertura':
      return `${NOME_REPRISE} ${rotulo.de}. O que você viu, quanto tempo passou vendo e o que mais valeu a pena.`;
    case 'filmes':
      return `Você viu ${dados.filmes} ${dados.filmes === 1 ? 'filme' : 'filmes'}.`;
    case 'series':
      return `Você acompanhou ${dados.series} ${dados.series === 1 ? 'série' : 'séries'}.`;
    case 'tempo':
      return `Seu tempo de tela: ${formatarTempoReprise(dados.tempo)}. ${fraseTempoDeTela(dados)}`;
    case 'meses': {
      const pico = dados.meses.find((m) => m.destaque);
      return pico
        ? `O seu mês de cinema foi ${pico.nome}, com ${pico.total} títulos.`
        : 'Distribuição dos seus títulos ao longo do ano.';
    }
    case 'generos': {
      const top = dados.generos[0];
      return top
        ? `O gênero que mais passou na sua tela foi ${top.nome}.`
        : 'Os gêneros que mais passaram na sua tela.';
    }
    case 'top5':
      return `Seus ${dados.top5.length} melhores ${rotulo.doPeriodo}.`;
    case 'melhor':
      return dados.melhor
        ? `O melhor ${rotulo.doPeriodo}: ${dados.melhor.title}, nota ${dados.melhor.score}.`
        : `O melhor ${rotulo.doPeriodo}.`;
    case 'resumo':
      return `E foi assim. Seu ingresso ${rotulo.doPeriodo} está pronto.`;
  }
}

function BarraSegmento({
  estado,
  pausada,
  duracaoRestante,
  reduzirMovimento,
  cor,
  chaveAnimacao,
}: {
  estado: 'passada' | 'atual' | 'futura';
  pausada: boolean;
  duracaoRestante: number;
  reduzirMovimento: boolean;
  cor: string;
  chaveAnimacao: string;
}) {
  const [progresso] = useState(() => new Animated.Value(0));

  useEffect(() => {
    progresso.stopAnimation();

    if (estado === 'passada') {
      progresso.setValue(1);
      return;
    }
    if (estado === 'futura') {
      progresso.setValue(0);
      return;
    }
    if (reduzirMovimento) {
      progresso.setValue(1);
      return;
    }

    const fracaoInicial = Math.max(
      0,
      Math.min(1, 1 - duracaoRestante / DURACAO_CENA_REPRISE_MS),
    );
    progresso.setValue(fracaoInicial);

    if (pausada || duracaoRestante <= 0) {
      return;
    }

    const animacao = Animated.timing(progresso, {
      toValue: 1,
      duration: duracaoRestante,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    animacao.start();

    return () => {
      animacao.stop();
    };
  }, [chaveAnimacao, duracaoRestante, estado, pausada, progresso, reduzirMovimento]);

  const larguraAnimada = progresso.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={estilos.barraSegmento}>
      <View style={[estilos.barraFundo, { backgroundColor: cor }]} />
      <Animated.View
        style={[estilos.barraPreenchida, { backgroundColor: cor, width: larguraAnimada }]}
      />
    </View>
  );
}

function RoloAbertura({
  numero,
  cor,
  animar,
  estiloTitulo,
}: {
  numero: string;
  cor: string;
  animar: boolean;
  estiloTitulo: TextStyle;
}) {
  const [rotacao] = useState(() => new Animated.Value(0));

  useEffect(() => {
    rotacao.stopAnimation();
    if (!animar) {
      rotacao.setValue(0);
      return;
    }
    rotacao.setValue(0);
    const loop = Animated.loop(
      Animated.timing(rotacao, {
        toValue: 1,
        duration: DURACAO_CENA_REPRISE_MS,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [animar, rotacao]);

  const giro = rotacao.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={estilos.roloContainer}>
      <Animated.View
        style={[estilos.roloSvg, animar ? { transform: [{ rotate: giro }] } : null]}
      >
        <Svg width={240} height={240} viewBox="0 0 300 300" fill="none">
          <Path
            d="M150 0V300M0 150H300"
            stroke={cor}
            strokeWidth={2}
            strokeOpacity={0.35}
          />
          <Circle cx={150} cy={150} r={136} stroke={cor} strokeWidth={5} />
          <Circle
            cx={150}
            cy={150}
            r={114}
            stroke={cor}
            strokeWidth={2}
            strokeOpacity={0.7}
          />
          <Path d="M150 14L150 36" stroke={cor} strokeWidth={5} strokeLinecap="round" />
        </Svg>
      </Animated.View>
      <Text
        style={[
          estiloTitulo,
          estilos.roloNumero,
          {
            color: cor,
            fontSize: numero.length > 2 ? 64 : 92,
          },
        ]}
      >
        {numero}
      </Text>
    </View>
  );
}

/** Player completo das cenas da Reprise (6 no mês, 9 no ano), com avanço automático e pausa. */
export function RepriseCenas({
  dados,
  periodo,
  aoFechar,
  aoCompartilhar,
  aoAjustarDatas,
  carregandoAjusteDatas = false,
  aoMudarCena,
  pausadoExterno = false,
}: RepriseCenasProps) {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();
  const janela = useWindowDimensions();
  const reduzirMovimento = useReduzirMovimento();

  const cenas = dados.cenas;
  const totalCenas = cenas.length;
  const [indice, setIndice] = useState(0);
  const [pausadaManual, setPausadaManual] = useState<boolean | null>(null);
  const [restanteMs, setRestanteMs] = useState(DURACAO_CENA_REPRISE_MS);
  const inicioContagemRef = useRef<number>(0);
  const [entradaAnim] = useState(() => new Animated.Value(reduzirMovimento ? 1 : 0));

  const indiceSeguro = Math.max(0, Math.min(Math.max(0, totalCenas - 1), indice));
  const cenaAtual: IdCenaReprise = cenas[indiceSeguro] ?? 'resumo';
  const ehUltima = indiceSeguro >= totalCenas - 1;
  const pausada = pausadoExterno || (pausadaManual ?? reduzirMovimento);
  const rotulo = useMemo(() => rotuloPeriodoReprise(periodo), [periodo]);
  const paleta = useMemo(() => resolverPaleta(tema, cenaAtual), [cenaAtual, tema]);

  const irParaCena = useCallback(
    (proximoIndice: number) => {
      const limitado = Math.max(0, Math.min(Math.max(0, totalCenas - 1), proximoIndice));
      setIndice(limitado);
      setRestanteMs(DURACAO_CENA_REPRISE_MS);
      setPausadaManual(null);
      inicioContagemRef.current = Date.now();
    },
    [totalCenas],
  );

  const avancar = useCallback(() => {
    if (indiceSeguro < totalCenas - 1) {
      irParaCena(indiceSeguro + 1);
    }
  }, [indiceSeguro, irParaCena, totalCenas]);

  const voltar = useCallback(() => {
    if (indiceSeguro > 0) {
      irParaCena(indiceSeguro - 1);
    }
  }, [indiceSeguro, irParaCena]);

  const alternarPausa = useCallback(() => {
    if (ehUltima) return;
    if (pausada) {
      inicioContagemRef.current = Date.now();
      setPausadaManual(false);
    } else {
      const decorrido = Date.now() - inicioContagemRef.current;
      setRestanteMs((atual) => Math.max(300, atual - decorrido));
      setPausadaManual(true);
    }
  }, [ehUltima, pausada]);

  // Notifica mudança de cena
  useEffect(() => {
    if (aoMudarCena && cenas[indiceSeguro]) {
      aoMudarCena(cenas[indiceSeguro], indiceSeguro);
    }
  }, [aoMudarCena, cenas, indiceSeguro]);

  // Avanço automático de 7 segundos (exceto na última cena ou quando pausada)
  useEffect(() => {
    if (pausada || ehUltima || totalCenas === 0) {
      return;
    }
    inicioContagemRef.current = Date.now();
    const espera = setTimeout(() => {
      irParaCena(indiceSeguro + 1);
    }, restanteMs);

    return () => {
      clearTimeout(espera);
    };
  }, [ehUltima, indiceSeguro, irParaCena, pausada, restanteMs, totalCenas]);

  // Animação suave de entrada da cena (desligada com menos movimento)
  useEffect(() => {
    if (reduzirMovimento) {
      entradaAnim.setValue(1);
      return;
    }
    entradaAnim.setValue(0);
    const anim = Animated.timing(entradaAnim, {
      toValue: 1,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [entradaAnim, indiceSeguro, reduzirMovimento]);

  // Atalhos de teclado na web (isolado em tecladoReprise.web.ts)
  useEffect(() => {
    return ouvirTecladoReprise({
      aoAvancar: avancar,
      aoVoltar: voltar,
      aoFechar,
      aoAlternarPausa: alternarPausa,
    });
  }, [alternarPausa, aoFechar, avancar, voltar]);

  const estiloTitulo: TextStyle = useMemo(
    () => ({
      fontFamily: tema.fonte.titulo,
      fontWeight: tema.fonte.tituloPeso,
      textTransform: tema.fonte.tituloTransform,
      letterSpacing: tema.fonte.tituloEspacamento,
    }),
    [tema],
  );

  const anuncioAcessivel = useMemo(() => {
    const corpo = montarTextoAcessivelCena(cenaAtual, dados, periodo);
    return `Cena ${indiceSeguro + 1} de ${totalCenas}. ${corpo}`;
  }, [cenaAtual, dados, indiceSeguro, periodo, totalCenas]);

  const estiloAnimadoConteudo = reduzirMovimento
    ? null
    : {
        opacity: entradaAnim,
        transform: [
          {
            translateY: entradaAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [20, 0],
            }),
          },
        ],
      };

  const tempoFormatado = formatarTempoReprise(dados.tempo, 'detalhado');
  const tempoCompacto = formatarTempoReprise(dados.tempo, 'compacto');

  function renderizarConteudoCena() {
    switch (cenaAtual) {
      case 'abertura':
        return (
          <View style={estilos.cenaCentral}>
            <Text
              style={[
                estilos.sobrefala,
                { color: paleta.texto, fontFamily: tema.fonte.textoSemi },
              ]}
            >
              {`Sua ${NOME_REPRISE.toLowerCase()} está pronta`}
            </Text>
            <RoloAbertura
              numero={rotulo.numeroRolo}
              cor={paleta.texto}
              animar={!pausada && !reduzirMovimento}
              estiloTitulo={estiloTitulo}
            />
            <Text
              style={[estiloTitulo, estilos.tituloCenaGrande, { color: paleta.texto }]}
            >
              {`${NOME_REPRISE} ${rotulo.de}`}
            </Text>
            <Text
              style={[
                estilos.fraseApoio,
                { color: paleta.texto, fontFamily: tema.fonte.texto },
              ]}
            >
              {periodo.tipo === 'ano'
                ? `O seu ano em ${totalCenas} cenas: os números, os meses e os melhores.`
                : 'O que você viu, quanto tempo passou vendo e o que mais valeu a pena.'}
            </Text>
          </View>
        );

      case 'filmes': {
        const detalhePrimeiro = dados.primeiroFilme
          ? `O primeiro foi ${dados.primeiroFilme.title}, em ${formatarDiaMesExtenso(dados.primeiroFilme.watchedOn)}.`
          : '';
        return (
          <View style={estilos.cenaEspacada}>
            <View style={estilos.blocoTopoCena}>
              <Text
                style={[
                  estilos.fraseDestaque,
                  { color: paleta.texto, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                {periodo.tipo === 'ano'
                  ? `Em ${periodo.ano} você viu`
                  : `Em ${rotulo.curto.toLowerCase()} você viu`}
              </Text>
              <Text
                style={[estiloTitulo, estilos.numeroGigante, { color: paleta.destaque }]}
              >
                {dados.filmes}
              </Text>
              <Text
                style={[estiloTitulo, estilos.unidadeGrande, { color: paleta.texto }]}
              >
                {dados.filmes === 1 ? 'filme' : 'filmes'}
              </Text>
              {detalhePrimeiro ? (
                <Text
                  style={[
                    estilos.fraseApoio,
                    { color: paleta.texto, fontFamily: tema.fonte.texto },
                  ]}
                >
                  {detalhePrimeiro}
                </Text>
              ) : null}
            </View>

            {dados.capasFilmes.length > 0 ? (
              <View style={estilos.lequeCapas}>
                {dados.capasFilmes.slice(0, 5).map((filme, idx) => {
                  const rotacoes = ['-12deg', '-6deg', '0deg', '6deg', '12deg'];
                  const deslocamentos = [18, 6, 0, 6, 18];
                  return (
                    <View
                      key={`${filme.tmdbId}-${idx}`}
                      style={[
                        estilos.itemLeque,
                        {
                          transform: [
                            { rotate: rotacoes[idx] ?? '0deg' },
                            { translateY: deslocamentos[idx] ?? 0 },
                          ],
                          zIndex: idx === 2 ? 3 : 2 - Math.abs(2 - idx),
                        },
                      ]}
                    >
                      <Poster
                        caminho={filme.posterPath}
                        largura={78}
                        altura={117}
                        textoAlternativo={`Capa de ${filme.title}`}
                      />
                    </View>
                  );
                })}
              </View>
            ) : null}
          </View>
        );
      }

      case 'series': {
        const principais = dados.destaquesSeries.slice(0, 3);
        const restantes = Math.max(0, dados.series - principais.length);
        const subtituloTemporadas =
          dados.temporadas > 0
            ? `${dados.temporadas} ${dados.temporadas === 1 ? 'temporada inteira' : 'temporadas inteiras'} no período.`
            : 'Acompanhadas ao longo do período.';

        return (
          <View style={estilos.cenaTopo}>
            <Text
              style={[
                estilos.fraseDestaque,
                { color: paleta.texto, fontFamily: tema.fonte.textoSemi },
              ]}
            >
              {`E acompanhou ${dados.series} ${dados.series === 1 ? 'série' : 'séries'}`}
            </Text>
            <Text
              style={[
                estilos.fraseApoioEsquerda,
                { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
              ]}
            >
              {subtituloTemporadas}
            </Text>

            <View style={estilos.listaSeries}>
              {principais.map((serie) => (
                <View
                  key={serie.tmdbId}
                  style={[
                    estilos.ingressoSerie,
                    {
                      backgroundColor: tema.cor.superficie,
                      borderColor: tema.cor.borda,
                      borderRadius: tema.raio.pequeno,
                    },
                  ]}
                >
                  <Poster
                    caminho={serie.posterPath}
                    largura={56}
                    altura={84}
                    raio={0}
                    textoAlternativo={`Capa de ${serie.title}`}
                  />
                  <View style={estilos.ingressoSerieTexto}>
                    <Text
                      numberOfLines={2}
                      style={[
                        estilos.ingressoSerieTitulo,
                        { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
                      ]}
                    >
                      {serie.title}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        estilos.ingressoSerieSub,
                        { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                      ]}
                    >
                      {formatarListaTemporadas(serie)}
                    </Text>
                  </View>
                  <View
                    style={[
                      estilos.ingressoSerieCanhoto,
                      { borderLeftColor: tema.cor.borda },
                    ]}
                  >
                    <Text
                      style={[
                        estiloTitulo,
                        estilos.ingressoSerieNumero,
                        { color: tema.cor.destaqueTexto },
                      ]}
                    >
                      {serie.totalTemporadas > 0 ? serie.totalTemporadas : '1'}
                    </Text>
                    <Text
                      style={[
                        estilos.ingressoSerieRotulo,
                        { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                      ]}
                    >
                      {serie.totalTemporadas === 0
                        ? 'série'
                        : serie.totalTemporadas === 1
                          ? 'temporada'
                          : 'temporadas'}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            {restantes > 0 ? (
              <Text
                style={[
                  estilos.rodapeLista,
                  { color: tema.cor.textoSuave, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                {`E mais ${restantes} ${restantes === 1 ? 'série' : 'séries'}.`}
              </Text>
            ) : null}
          </View>
        );
      }

      case 'tempo':
        return (
          <View style={estilos.cenaEspacada}>
            <View style={estilos.blocoTopoCena}>
              <Text
                style={[
                  estilos.fraseDestaque,
                  { color: paleta.texto, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                Seu tempo de tela
              </Text>
              <Text
                style={[estiloTitulo, estilos.tempoGrande, { color: paleta.destaque }]}
              >
                {tempoFormatado}
              </Text>
              <Text
                style={[
                  estilos.fraseApoio,
                  { color: paleta.texto, fontFamily: tema.fonte.texto },
                ]}
              >
                {fraseTempoDeTela(dados)}
              </Text>
            </View>

            <View style={estilos.blocoPelicula}>
              <PeliculaReprise
                quadros={dados.tempo.quadrosPelicula}
                unidade={dados.tempo.unidadeQuadro}
                corFita={tema.cor.texto}
                corQuadro={tema.cor.fundo}
              />
              <Text
                style={[
                  estilos.legendaPelicula,
                  { color: tema.cor.textoSuave, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                {dados.tempo.unidadeQuadro === 'dia'
                  ? 'Cada quadro é 1 dia.'
                  : 'Cada quadro é 1 hora.'}
              </Text>
            </View>
          </View>
        );

      case 'meses': {
        const maximo = Math.max(1, ...dados.meses.map((m) => m.total));
        const pico = dados.meses.find((m) => m.destaque);
        return (
          <View style={estilos.cenaEspacada}>
            <View style={estilos.blocoTopoCenaEsquerda}>
              <Text
                style={[
                  estilos.fraseDestaque,
                  { color: paleta.texto, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                {pico
                  ? `O seu mês de cinema foi ${pico.nome}`
                  : 'Mês a mês ao longo do ano'}
              </Text>
              {pico ? (
                <Text
                  style={[
                    estilos.fraseApoioEsquerda,
                    { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                  ]}
                >
                  {`${pico.total} ${pico.total === 1 ? 'título registrado' : 'títulos registrados'} no mês.`}
                </Text>
              ) : null}
            </View>

            <View
              accessible
              accessibilityLabel={`Títulos por mês, de janeiro a dezembro: ${dados.meses
                .map((m) => `${m.nome} ${m.total}`)
                .join(', ')}`}
              style={estilos.blocoGrafico}
            >
              <View style={[estilos.barrasArea, { borderBottomColor: tema.cor.texto }]}>
                {dados.meses.map((m) => {
                  const altura =
                    m.total > 0 ? Math.max(8, Math.round((m.total / maximo) * 180)) : 2;
                  return (
                    <View key={m.mes} style={estilos.barraColuna}>
                      <Text
                        style={[
                          estilos.barraValor,
                          {
                            color: m.destaque
                              ? tema.cor.destaqueTexto
                              : tema.cor.textoSuave,
                            fontFamily: m.destaque
                              ? tema.fonte.textoNegrito
                              : tema.fonte.textoSemi,
                            fontSize: m.destaque ? 15 : 11,
                          },
                        ]}
                      >
                        {m.total > 0 ? m.total : ''}
                      </Text>
                      <View
                        style={[
                          estilos.barraPilar,
                          {
                            height: altura,
                            backgroundColor: m.destaque
                              ? tema.cor.destaque
                              : tema.cor.borda,
                          },
                        ]}
                      />
                    </View>
                  );
                })}
              </View>
              <View style={estilos.barrasRotulos}>
                {dados.meses.map((m) => (
                  <Text
                    key={m.mes}
                    style={[
                      estilos.barraSigla,
                      {
                        color: m.destaque ? tema.cor.destaqueTexto : tema.cor.textoSuave,
                        fontFamily: m.destaque
                          ? tema.fonte.textoNegrito
                          : tema.fonte.texto,
                      },
                    ]}
                  >
                    {m.sigla}
                  </Text>
                ))}
              </View>
            </View>
          </View>
        );
      }

      case 'generos': {
        const topGeneros = dados.generos.slice(0, 5);
        const tamanhos = [36, 30, 26, 22, 19];
        return (
          <View style={estilos.cenaTopo}>
            <Text
              style={[
                estilos.fraseDestaque,
                { color: paleta.texto, fontFamily: tema.fonte.textoSemi },
              ]}
            >
              {topGeneros[0]
                ? `O gênero que mais passou na sua tela foi ${topGeneros[0].nome}`
                : 'Os gêneros que mais passaram na sua tela'}
            </Text>

            <View style={estilos.listaGeneros}>
              {topGeneros.map((genero, idx) => (
                <View
                  key={genero.nome}
                  style={[estilos.linhaGenero, { borderTopColor: paleta.texto }]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      estiloTitulo,
                      estilos.nomeGenero,
                      {
                        color: paleta.texto,
                        fontSize: tamanhos[idx] ?? 18,
                      },
                    ]}
                  >
                    {genero.nome}
                  </Text>
                  <Text
                    style={[
                      estilos.totalGenero,
                      { color: paleta.texto, fontFamily: tema.fonte.textoNegrito },
                    ]}
                  >
                    {genero.total}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        );
      }

      case 'top5':
        return (
          <View style={estilos.cenaTopo}>
            <Text
              style={[
                estilos.fraseDestaque,
                { color: paleta.texto, fontFamily: tema.fonte.textoSemi },
              ]}
            >
              {`Seus ${dados.top5.length} melhores ${rotulo.doPeriodo}`}
            </Text>

            <View style={estilos.listaTop5}>
              {dados.top5.map((item, idx) => (
                <View key={item.id} style={estilos.linhaTop5}>
                  <Text
                    style={[
                      estiloTitulo,
                      estilos.ordemTop5,
                      { color: tema.cor.destaqueTexto },
                    ]}
                  >
                    {idx + 1}
                  </Text>
                  <Poster
                    caminho={item.posterPath}
                    largura={48}
                    altura={72}
                    textoAlternativo={`Capa de ${item.title}`}
                  />
                  <View style={estilos.textoTop5}>
                    <Text
                      numberOfLines={2}
                      style={[
                        estilos.tituloTop5,
                        { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
                      ]}
                    >
                      {item.title}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        estilos.subTop5,
                        { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                      ]}
                    >
                      {item.mediaType === 'movie'
                        ? 'Filme'
                        : item.seasonNumber !== null
                          ? `Temporada ${item.seasonNumber}`
                          : 'Série'}
                    </Text>
                  </View>
                  <View
                    style={[
                      estilos.seloNotaTop5,
                      {
                        backgroundColor: tema.cor.destaque,
                        borderRadius: tema.raio.pequeno,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        estiloTitulo,
                        estilos.textoNotaTop5,
                        { color: tema.cor.sobreDestaque },
                      ]}
                    >
                      {item.score}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        );

      case 'melhor': {
        const melhor = dados.melhor;
        if (!melhor) return null;
        const subtituloMelhor =
          melhor.mediaType === 'movie'
            ? melhor.year
              ? `Filme, ${melhor.year}`
              : 'Filme'
            : melhor.seasonNumber !== null
              ? `Série, temporada ${melhor.seasonNumber}`
              : 'Série';
        const temDetalhes =
          melhor.scoreStory !== null ||
          melhor.scoreActing !== null ||
          melhor.scoreAudiovisual !== null;

        return (
          <View style={estilos.cenaCentral}>
            <Text
              style={[
                estilos.sobrefala,
                { color: paleta.texto, fontFamily: tema.fonte.textoSemi },
              ]}
            >
              {`O melhor ${rotulo.doPeriodo}`}
            </Text>

            <View style={estilos.posterMelhorWrap}>
              <Poster
                caminho={melhor.posterPath}
                largura={176}
                altura={264}
                raio={10}
                textoAlternativo={`Capa de ${melhor.title}`}
              />
              <View
                style={[
                  estilos.carimboMelhor,
                  {
                    backgroundColor: tema.cor.cartao,
                    borderColor: tema.cor.destaqueTexto,
                  },
                ]}
              >
                <Text
                  style={[
                    estilos.carimboRotulo,
                    {
                      color: tema.cor.destaqueTexto,
                      fontFamily: tema.fonte.textoNegrito,
                    },
                  ]}
                >
                  NOTA
                </Text>
                <Text
                  style={[
                    estiloTitulo,
                    estilos.carimboValor,
                    { color: tema.cor.destaqueTexto },
                  ]}
                >
                  {melhor.score}
                </Text>
              </View>
            </View>

            <Text style={[estiloTitulo, estilos.tituloMelhor, { color: paleta.texto }]}>
              {melhor.title}
            </Text>
            <Text
              style={[
                estilos.metaMelhor,
                { color: paleta.texto, fontFamily: tema.fonte.texto },
              ]}
            >
              {`${subtituloMelhor} · ${formatarDiaMesExtenso(melhor.watchedOn)}`}
            </Text>

            {temDetalhes ? (
              <View style={estilos.detalhesMelhor}>
                {melhor.scoreStory !== null ? (
                  <View style={estilos.itemDetalheMelhor}>
                    <Text
                      style={[
                        estilos.labelDetalheMelhor,
                        { color: paleta.texto, fontFamily: tema.fonte.texto },
                      ]}
                    >
                      Enredo
                    </Text>
                    <Text
                      style={[
                        estilos.valorDetalheMelhor,
                        { color: paleta.texto, fontFamily: tema.fonte.textoNegrito },
                      ]}
                    >
                      {`${melhor.scoreStory} de 5`}
                    </Text>
                  </View>
                ) : null}
                {melhor.scoreActing !== null ? (
                  <View style={estilos.itemDetalheMelhor}>
                    <Text
                      style={[
                        estilos.labelDetalheMelhor,
                        { color: paleta.texto, fontFamily: tema.fonte.texto },
                      ]}
                    >
                      Atuação
                    </Text>
                    <Text
                      style={[
                        estilos.valorDetalheMelhor,
                        { color: paleta.texto, fontFamily: tema.fonte.textoNegrito },
                      ]}
                    >
                      {`${melhor.scoreActing} de 5`}
                    </Text>
                  </View>
                ) : null}
                {melhor.scoreAudiovisual !== null ? (
                  <View style={estilos.itemDetalheMelhor}>
                    <Text
                      style={[
                        estilos.labelDetalheMelhor,
                        { color: paleta.texto, fontFamily: tema.fonte.texto },
                      ]}
                    >
                      Imagem e som
                    </Text>
                    <Text
                      style={[
                        estilos.valorDetalheMelhor,
                        { color: paleta.texto, fontFamily: tema.fonte.textoNegrito },
                      ]}
                    >
                      {`${melhor.scoreAudiovisual} de 5`}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
        );
      }

      case 'resumo':
        return (
          <View style={estilos.cenaCentral}>
            <Text
              style={[
                estilos.sobrefala,
                { color: paleta.texto, fontFamily: tema.fonte.textoSemi },
              ]}
            >
              E foi assim
            </Text>
            <Text style={[estiloTitulo, estilos.tituloResumo, { color: paleta.texto }]}>
              {`${NOME_REPRISE} ${rotulo.de}`}
            </Text>

            <View
              style={[
                estilos.ingressoResumo,
                {
                  backgroundColor: tema.cor.superficie,
                  borderColor: tema.cor.borda,
                  borderRadius: tema.raio.cartao,
                },
              ]}
            >
              <View style={estilos.numerosResumo}>
                <View style={estilos.celulaNumeroResumo}>
                  <Text
                    style={[
                      estiloTitulo,
                      estilos.valorNumeroResumo,
                      { color: tema.cor.destaqueTexto },
                    ]}
                  >
                    {dados.filmes}
                  </Text>
                  <Text
                    style={[
                      estilos.rotuloNumeroResumo,
                      { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                    ]}
                  >
                    {dados.filmes === 1 ? 'filme' : 'filmes'}
                  </Text>
                </View>

                <View style={estilos.celulaNumeroResumo}>
                  <Text
                    style={[
                      estiloTitulo,
                      estilos.valorNumeroResumo,
                      { color: tema.cor.destaqueTexto },
                    ]}
                  >
                    {dados.series}
                  </Text>
                  <Text
                    style={[
                      estilos.rotuloNumeroResumo,
                      { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                    ]}
                  >
                    {dados.series === 1 ? 'série' : 'séries'}
                  </Text>
                </View>

                {dados.tempo.minutos > 0 ? (
                  <View style={estilos.celulaNumeroResumo}>
                    <Text
                      style={[
                        estiloTitulo,
                        estilos.valorNumeroResumo,
                        { color: tema.cor.destaqueTexto },
                      ]}
                    >
                      {dados.tempo.incompleto
                        ? `${dados.tempo.horas >= 1 ? `${dados.tempo.horas}h+` : `${dados.tempo.minutos}m+`}`
                        : tempoCompacto}
                    </Text>
                    <Text
                      style={[
                        estilos.rotuloNumeroResumo,
                        { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                      ]}
                    >
                      de tela
                    </Text>
                  </View>
                ) : null}
              </View>

              {dados.melhor ? (
                <>
                  <PicoteHorizontal corFundoCorte={paleta.fundo} tamanhoCorte={18} />
                  <View style={estilos.melhorResumo}>
                    <Poster
                      caminho={dados.melhor.posterPath}
                      largura={58}
                      altura={87}
                      textoAlternativo={`Capa de ${dados.melhor.title}`}
                    />
                    <View style={estilos.melhorResumoTexto}>
                      <Text
                        style={[
                          estilos.melhorResumoEtiqueta,
                          {
                            color: tema.cor.textoSuave,
                            fontFamily: tema.fonte.textoSemi,
                          },
                        ]}
                      >
                        {`O melhor ${rotulo.doPeriodo}`}
                      </Text>
                      <Text
                        numberOfLines={2}
                        style={[
                          estilos.melhorResumoTitulo,
                          { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
                        ]}
                      >
                        {dados.melhor.title}
                      </Text>
                    </View>
                    <View style={estilos.melhorResumoNota}>
                      <Text
                        style={[
                          estiloTitulo,
                          estilos.melhorResumoNotaValor,
                          { color: tema.cor.destaqueTexto },
                        ]}
                      >
                        {dados.melhor.score}
                      </Text>
                      <Text
                        style={[
                          estilos.melhorResumoNotaRotulo,
                          { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                        ]}
                      >
                        nota
                      </Text>
                    </View>
                  </View>
                </>
              ) : null}
            </View>
          </View>
        );
    }
  }

  const alturaPalcoDesktop = Math.min(820, Math.max(600, janela.height - 64));

  const palco = (
    <View
      testID="reprise-palco"
      style={[
        estilos.palco,
        { backgroundColor: paleta.fundo },
        ehDesktop && {
          width: 430,
          height: alturaPalcoDesktop,
          borderRadius: tema.raio.cartao,
          borderWidth: 1,
          borderColor: tema.cor.borda,
        },
      ]}
    >
      {/* Barras de progresso */}
      <View style={estilos.barrasTopo}>
        {cenas.map((idCena, idx) => {
          const estado =
            idx < indiceSeguro || (idx === indiceSeguro && ehUltima)
              ? 'passada'
              : idx === indiceSeguro
                ? 'atual'
                : 'futura';
          return (
            <BarraSegmento
              key={`${idCena}-${idx}`}
              estado={estado}
              pausada={pausada}
              duracaoRestante={restanteMs}
              reduzirMovimento={reduzirMovimento}
              cor={paleta.texto}
              chaveAnimacao={`${indiceSeguro}-${pausada ? 'p' : 'r'}-${restanteMs}`}
            />
          );
        })}
      </View>

      {/* Cabeçalho com contador, Pausar e Fechar */}
      <View style={estilos.cabecalho}>
        <Text
          accessibilityLiveRegion="polite"
          accessibilityLabel={anuncioAcessivel}
          testID="reprise-contador"
          style={[
            estilos.contador,
            { color: paleta.texto, fontFamily: tema.fonte.textoNegrito },
          ]}
        >
          {`${indiceSeguro + 1} de ${totalCenas}`}
        </Text>

        {!ehUltima ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={pausada ? 'Continuar' : 'Pausar'}
            onPress={alternarPausa}
            style={({ pressed }) => [estilos.botaoIcone, pressed && estilos.pressionado]}
          >
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              {pausada ? (
                <Path d="M7 5L19 12L7 19V5Z" fill={paleta.texto} />
              ) : (
                <>
                  <Rect x={6} y={5} width={4} height={14} rx={1} fill={paleta.texto} />
                  <Rect x={14} y={5} width={4} height={14} rx={1} fill={paleta.texto} />
                </>
              )}
            </Svg>
          </Pressable>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar"
          onPress={aoFechar}
          style={({ pressed }) => [estilos.botaoIcone, pressed && estilos.pressionado]}
        >
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
            <Path
              d="M6 6L18 18M18 6L6 18"
              stroke={paleta.texto}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
          </Svg>
        </Pressable>
      </View>

      {/* Zonas de toque esquerda (volta) / direita (avança) */}
      <View style={estilos.areaCena}>
        <ScrollView
          contentContainerStyle={estilos.conteudoScroll}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={[estilos.conteudoCena, estiloAnimadoConteudo]}>
            {renderizarConteudoCena()}
          </Animated.View>
        </ScrollView>

        <View style={estilos.zonasToque} pointerEvents="box-none">
          <Pressable
            testID="reprise-zona-voltar"
            accessibilityRole="button"
            accessibilityLabel="Cena anterior"
            onPress={voltar}
            style={estilos.zonaEsquerda}
          />
          <Pressable
            testID="reprise-zona-avancar"
            accessibilityRole="button"
            accessibilityLabel="Próxima cena"
            onPress={avancar}
            style={estilos.zonaDireita}
          />
        </View>
      </View>

      {/* Rodapé de ações */}
      <View style={estilos.rodape}>
        {ehUltima ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ver de novo"
              onPress={() => irParaCena(0)}
              style={({ pressed }) => [
                estilos.botaoRodape,
                {
                  borderColor: paleta.texto,
                  borderRadius: tema.raio.botao,
                  backgroundColor: 'transparent',
                },
                pressed && estilos.pressionado,
              ]}
            >
              <Text
                style={[
                  estilos.textoBotaoRodape,
                  { color: paleta.texto, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                Ver de novo
              </Text>
            </Pressable>

            {aoCompartilhar ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Compartilhar"
                onPress={() => aoCompartilhar(cenaAtual)}
                style={({ pressed }) => [
                  estilos.botaoRodape,
                  {
                    borderColor: paleta.superficieBotao,
                    borderRadius: tema.raio.botao,
                    backgroundColor: paleta.superficieBotao,
                  },
                  pressed && estilos.pressionado,
                ]}
              >
                <Text
                  style={[
                    estilos.textoBotaoRodape,
                    { color: paleta.textoBotao, fontFamily: tema.fonte.textoSemi },
                  ]}
                >
                  Compartilhar
                </Text>
              </Pressable>
            ) : null}

            {aoAjustarDatas ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Ajustar datas"
                disabled={carregandoAjusteDatas}
                onPress={aoAjustarDatas}
                style={({ pressed }) => [
                  estilos.botaoRodapeFantasma,
                  pressed && estilos.pressionado,
                  carregandoAjusteDatas && estilos.desabilitado,
                ]}
              >
                <Text
                  style={[
                    estilos.textoBotaoRodape,
                    { color: paleta.texto, fontFamily: tema.fonte.textoSemi },
                  ]}
                >
                  {carregandoAjusteDatas ? 'Abrindo...' : 'Ajustar datas'}
                </Text>
              </Pressable>
            ) : null}
          </>
        ) : aoCompartilhar ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Compartilhar esta cena"
            onPress={() => aoCompartilhar(cenaAtual)}
            style={({ pressed }) => [
              estilos.botaoRodape,
              {
                borderColor: paleta.texto,
                borderRadius: tema.raio.botao,
                backgroundColor: 'transparent',
              },
              pressed && estilos.pressionado,
            ]}
          >
            <Text
              style={[
                estilos.textoBotaoRodape,
                { color: paleta.texto, fontFamily: tema.fonte.textoSemi },
              ]}
            >
              Compartilhar
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  if (!ehDesktop) {
    return palco;
  }

  return (
    <View style={[estilos.containerDesktop, { backgroundColor: tema.cor.fundoPagina }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cena anterior"
        disabled={indiceSeguro === 0}
        onPress={voltar}
        style={({ pressed }) => [
          estilos.setaDesktop,
          {
            backgroundColor: tema.cor.superficie,
            borderColor: tema.cor.borda,
            opacity: indiceSeguro === 0 ? 0.35 : 1,
          },
          pressed && estilos.pressionado,
        ]}
      >
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
          <Path
            d="M15 6L9 12L15 18"
            stroke={tema.cor.texto}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </Pressable>

      {palco}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Próxima cena"
        disabled={ehUltima}
        onPress={avancar}
        style={({ pressed }) => [
          estilos.setaDesktop,
          {
            backgroundColor: tema.cor.superficie,
            borderColor: tema.cor.borda,
            opacity: ehUltima ? 0.35 : 1,
          },
          pressed && estilos.pressionado,
        ]}
      >
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
          <Path
            d="M9 6L15 12L9 18"
            stroke={tema.cor.texto}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create({
  containerDesktop: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
    padding: 24,
  },
  setaDesktop: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  palco: {
    flex: 1,
    overflow: 'hidden',
  },
  barrasTopo: {
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 16,
    paddingTop: 14,
    zIndex: 4,
  },
  barraSegmento: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    position: 'relative',
  },
  barraFundo: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    opacity: 0.3,
  },
  barraPreenchida: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 20,
    paddingRight: 8,
    paddingTop: 6,
    zIndex: 4,
  },
  contador: {
    flex: 1,
    fontSize: 14,
  },
  botaoIcone: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  areaCena: {
    flex: 1,
    position: 'relative',
  },
  conteudoScroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  conteudoCena: {
    flex: 1,
  },
  zonasToque: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    zIndex: 3,
  },
  zonaEsquerda: {
    width: '32%',
    height: '100%',
  },
  zonaDireita: {
    width: '68%',
    height: '100%',
  },
  rodape: {
    minHeight: 76,
    paddingHorizontal: 20,
    paddingBottom: 20,
    paddingTop: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    zIndex: 4,
  },
  botaoRodape: {
    minHeight: 44,
    paddingHorizontal: 20,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoRodapeFantasma: {
    minHeight: 44,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  desabilitado: {
    opacity: 0.6,
  },
  textoBotaoRodape: {
    fontSize: 15,
  },
  pressionado: {
    opacity: 0.78,
  },
  cenaCentral: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  cenaEspacada: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 16,
    paddingVertical: 8,
  },
  cenaTopo: {
    flex: 1,
    gap: 12,
    paddingTop: 8,
  },
  blocoTopoCena: {
    alignItems: 'center',
    gap: 8,
  },
  blocoTopoCenaEsquerda: {
    gap: 6,
  },
  sobrefala: {
    fontSize: 16,
    textAlign: 'center',
  },
  roloContainer: {
    width: 240,
    height: 240,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  roloSvg: {
    position: 'absolute',
  },
  roloNumero: {
    textAlign: 'center',
    includeFontPadding: false,
  },
  tituloCenaGrande: {
    fontSize: 34,
    lineHeight: 38,
    textAlign: 'center',
  },
  fraseDestaque: {
    fontSize: 22,
    lineHeight: 28,
  },
  fraseApoio: {
    fontSize: 16,
    lineHeight: 23,
    textAlign: 'center',
    maxWidth: 320,
  },
  fraseApoioEsquerda: {
    fontSize: 15,
    lineHeight: 22,
  },
  numeroGigante: {
    fontSize: 132,
    lineHeight: 136,
    textAlign: 'center',
  },
  unidadeGrande: {
    fontSize: 28,
    lineHeight: 32,
    textAlign: 'center',
  },
  lequeCapas: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginTop: 12,
    paddingBottom: 12,
    gap: -14,
  },
  itemLeque: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  listaSeries: {
    gap: 10,
    marginTop: 6,
  },
  ingressoSerie: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderWidth: 1,
    overflow: 'hidden',
  },
  ingressoSerieTexto: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    justifyContent: 'center',
    gap: 3,
  },
  ingressoSerieTitulo: {
    fontSize: 16,
    lineHeight: 20,
  },
  ingressoSerieSub: {
    fontSize: 13,
  },
  ingressoSerieCanhoto: {
    width: 76,
    borderLeftWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  ingressoSerieNumero: {
    fontSize: 28,
    lineHeight: 30,
  },
  ingressoSerieRotulo: {
    fontSize: 11,
  },
  rodapeLista: {
    fontSize: 14,
    marginTop: 4,
  },
  tempoGrande: {
    fontSize: 56,
    lineHeight: 62,
    textAlign: 'center',
  },
  blocoPelicula: {
    width: '100%',
    gap: 10,
    alignItems: 'center',
  },
  legendaPelicula: {
    fontSize: 14,
  },
  blocoGrafico: {
    width: '100%',
  },
  barrasArea: {
    height: 210,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    borderBottomWidth: 2,
    paddingBottom: 2,
  },
  barraColuna: {
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 4,
  },
  barraValor: {
    textAlign: 'center',
  },
  barraPilar: {
    width: '100%',
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  barrasRotulos: {
    flexDirection: 'row',
    gap: 4,
    paddingTop: 6,
  },
  barraSigla: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
  },
  listaGeneros: {
    marginTop: 8,
    gap: 12,
  },
  linhaGenero: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
    borderTopWidth: 1,
    paddingTop: 10,
  },
  nomeGenero: {
    flex: 1,
  },
  totalGenero: {
    fontSize: 17,
  },
  listaTop5: {
    gap: 10,
    marginTop: 4,
  },
  linhaTop5: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ordemTop5: {
    width: 28,
    fontSize: 28,
    textAlign: 'center',
  },
  textoTop5: {
    flex: 1,
    gap: 2,
  },
  tituloTop5: {
    fontSize: 16,
    lineHeight: 20,
  },
  subTop5: {
    fontSize: 13,
  },
  seloNotaTop5: {
    minWidth: 42,
    height: 42,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoNotaTop5: {
    fontSize: 20,
  },
  posterMelhorWrap: {
    position: 'relative',
    marginVertical: 8,
    transform: [{ rotate: '-2deg' }],
  },
  carimboMelhor: {
    position: 'absolute',
    right: -24,
    bottom: -14,
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-10deg' }],
  },
  carimboRotulo: {
    fontSize: 10,
    letterSpacing: 1,
  },
  carimboValor: {
    fontSize: 32,
    lineHeight: 34,
  },
  tituloMelhor: {
    fontSize: 28,
    lineHeight: 32,
    textAlign: 'center',
    marginTop: 8,
  },
  metaMelhor: {
    fontSize: 15,
    textAlign: 'center',
    opacity: 0.9,
  },
  detalhesMelhor: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 18,
    marginTop: 6,
  },
  itemDetalheMelhor: {
    alignItems: 'center',
    gap: 2,
  },
  labelDetalheMelhor: {
    fontSize: 13,
    opacity: 0.85,
  },
  valorDetalheMelhor: {
    fontSize: 15,
  },
  tituloResumo: {
    fontSize: 32,
    lineHeight: 36,
    textAlign: 'center',
  },
  ingressoResumo: {
    width: '100%',
    borderWidth: 1,
    overflow: 'hidden',
    marginTop: 6,
  },
  numerosResumo: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 16,
    paddingVertical: 18,
    gap: 10,
  },
  celulaNumeroResumo: {
    alignItems: 'center',
    gap: 2,
  },
  valorNumeroResumo: {
    fontSize: 34,
    lineHeight: 38,
  },
  rotuloNumeroResumo: {
    fontSize: 13,
  },
  melhorResumo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  melhorResumoTexto: {
    flex: 1,
    gap: 3,
  },
  melhorResumoEtiqueta: {
    fontSize: 12,
  },
  melhorResumoTitulo: {
    fontSize: 17,
    lineHeight: 21,
  },
  melhorResumoNota: {
    alignItems: 'center',
  },
  melhorResumoNotaValor: {
    fontSize: 32,
    lineHeight: 34,
  },
  melhorResumoNotaRotulo: {
    fontSize: 11,
  },
});
