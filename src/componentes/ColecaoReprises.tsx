import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type TextStyle } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { useColecaoReprises, type ItemColecaoReprise } from '../dados/consultas/reprise';
import {
  MINIMO_TITULOS_REPRISE,
  NOME_REPRISE,
  NOME_REPRISE_MINUSCULO,
  NOME_REPRISE_PLURAL,
  rotuloPeriodoReprise,
} from '../dominio/reprise';
import { useTema } from '../temas/ThemeProvider';
import { useResponsivo } from '../temas/useResponsivo';
import { PicoteHorizontal } from './Picote';

const MESES_EXTENSO = [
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

function formatarAberturaPorExtenso(dataIso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dataIso);
  if (!match) return dataIso;
  const mes = Number.parseInt(match[2], 10);
  const dia = Number.parseInt(match[3], 10);
  const nomeMes = MESES_EXTENSO[mes - 1];
  if (!nomeMes) return dataIso;
  return dia === 1 ? `1º de ${nomeMes}` : `${dia} de ${nomeMes}`;
}

function resumirContagem(filmes: number, series: number): string {
  const partes: string[] = [];
  if (filmes > 0) {
    partes.push(filmes === 1 ? '1 filme' : `${filmes} filmes`);
  }
  if (series > 0) {
    partes.push(series === 1 ? '1 série' : `${series} séries`);
  }
  return partes.join(', ');
}

function subtituloAno(item: ItemColecaoReprise): string {
  const contagem = resumirContagem(item.filmes, item.series);
  if (item.tempoTexto) {
    return `${item.totalCenas} cenas: ${contagem} e ${item.tempoTexto}.`;
  }
  return contagem
    ? `${item.totalCenas} cenas: ${contagem}.`
    : `${item.totalCenas} cenas com o seu ano.`;
}

export interface ColecaoReprisesProps {
  /** Quando verdadeiro, mostra uma faixa compacta com botão "Ver todas" que expande a grade. */
  recolhivel?: boolean;
  /** Estado inicial quando `recolhivel` está ligado. */
  abertoInicial?: boolean;
}

/** Seção "Suas reprises" exibida em Sessões vistas (Programação), com destaque e grade mensal. */
export function ColecaoReprises({
  recolhivel = false,
  abertoInicial = false,
}: ColecaoReprisesProps = {}) {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();
  const router = useRouter();
  const colecaoQuery = useColecaoReprises();
  const colecao = colecaoQuery.data;
  const [expandido, setExpandido] = useState(abertoInicial);

  const estiloTitulo: TextStyle = useMemo(
    () => ({
      color: tema.cor.texto,
      fontFamily: tema.fonte.titulo,
      fontWeight: tema.fonte.tituloPeso,
      textTransform: tema.fonte.tituloTransform,
      letterSpacing: tema.fonte.tituloEspacamento,
    }),
    [tema],
  );

  if (!colecao) {
    return null;
  }

  const anosDisponiveis = colecao.anos.filter((a) => a.estado === 'disponivel');
  const ultimoMesDisponivel =
    colecao.meses.find((m) => m.estado === 'disponivel') ?? null;
  const destaqueCompacto = ultimoMesDisponivel ?? anosDisponiveis[0] ?? null;
  const rotuloMesAtual = rotuloPeriodoReprise(colecao.mesAtual.periodo);
  const abreEm = formatarAberturaPorExtenso(colecao.mesAtual.dataAbertura);

  if (recolhivel && !expandido) {
    const rotuloDestaque = destaqueCompacto
      ? rotuloPeriodoReprise(destaqueCompacto.periodo)
      : null;
    const tituloDestaque =
      destaqueCompacto && rotuloDestaque
        ? destaqueCompacto.periodo.tipo === 'ano'
          ? `${NOME_REPRISE} ${rotuloDestaque.de}`
          : `Sua ${NOME_REPRISE_MINUSCULO} ${rotuloDestaque.de}`
        : `Suas ${NOME_REPRISE_PLURAL}`;
    const subtituloDestaque = destaqueCompacto
      ? resumirContagem(destaqueCompacto.filmes, destaqueCompacto.series) ||
        `${destaqueCompacto.totalCenas} cenas prontas.`
      : `${rotuloMesAtual.curto} abre em ${abreEm}.`;
    const rotaDestaque = destaqueCompacto
      ? `/reprise/${destaqueCompacto.periodo.tipo}/${destaqueCompacto.periodo.slug}`
      : null;

    return (
      <View
        testID="colecao-reprises-faixa"
        style={[
          estilos.faixaCompacta,
          {
            backgroundColor: tema.cor.cartao,
            borderColor: tema.cor.borda,
            borderRadius: tema.raio.cartao,
          },
        ]}
      >
        <View style={estilos.faixaCompactaTextos}>
          <Text
            style={[
              estilos.faixaCompactaEtiqueta,
              { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoNegrito },
            ]}
          >
            {NOME_REPRISE.toUpperCase()}
          </Text>
          <Text
            style={[estiloTitulo, estilos.faixaCompactaTitulo, { color: tema.cor.texto }]}
          >
            {tituloDestaque}
          </Text>
          <Text
            style={[
              estilos.faixaCompactaSub,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            {subtituloDestaque}
          </Text>
        </View>

        <View style={estilos.faixaCompactaAcoes}>
          {rotaDestaque ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Assistir ${tituloDestaque}`}
              onPress={() => router.push(rotaDestaque)}
              style={({ pressed }) => [
                estilos.botaoCompactoPrimario,
                {
                  backgroundColor: tema.cor.destaque,
                  borderRadius: tema.raio.botao,
                },
                pressed && estilos.pressionado,
              ]}
            >
              <Text
                style={[
                  estilos.textoBotaoCompacto,
                  { color: tema.cor.sobreDestaque, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                Assistir
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ver todas as reprises"
            onPress={() => setExpandido(true)}
            style={({ pressed }) => [
              estilos.botaoCompactoSecundario,
              {
                borderColor: tema.cor.borda,
                backgroundColor: tema.cor.superficie,
                borderRadius: tema.raio.botao,
              },
              pressed && estilos.pressionado,
            ]}
          >
            <Text
              style={[
                estilos.textoBotaoCompacto,
                { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
              ]}
            >
              Ver todas
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View testID="colecao-reprises" style={estilos.secao}>
      <View style={estilos.cabecalhoLinha}>
        <View style={estilos.cabecalho}>
          <Text
            style={[estilos.tituloSecao, { fontSize: ehDesktop ? 24 : 20 }, estiloTitulo]}
          >
            {`Suas ${NOME_REPRISE_PLURAL}`}
          </Text>
          <Text
            style={[
              estilos.subtituloSecao,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            Um ingresso por mês, e um do ano inteiro.
          </Text>
        </View>

        {recolhivel ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Recolher suas reprises"
            onPress={() => setExpandido(false)}
            style={({ pressed }) => [
              estilos.botaoRecolher,
              pressed && estilos.pressionado,
            ]}
          >
            <Text
              style={[
                estilos.textoBotaoCompacto,
                { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoSemi },
              ]}
            >
              Recolher
            </Text>
          </Pressable>
        ) : null}
      </View>

      {anosDisponiveis.map((anoItem) => {
        const rotulo = rotuloPeriodoReprise(anoItem.periodo);
        const tituloAno = `${NOME_REPRISE} ${rotulo.de}`;
        const rota = `/reprise/ano/${anoItem.periodo.slug}`;
        return (
          <View
            key={anoItem.periodo.inicio}
            style={[
              estilos.cartaoAno,
              {
                backgroundColor: tema.cor.destaque,
                borderRadius: tema.raio.cartao,
              },
            ]}
          >
            <View style={estilos.topoAno}>
              <View style={estilos.roloMini}>
                <Svg width={72} height={72} viewBox="0 0 84 84" fill="none">
                  <Path
                    d="M42 0V84M0 42H84"
                    stroke={tema.cor.sobreDestaque}
                    strokeWidth={1.5}
                    strokeOpacity={0.5}
                  />
                  <Circle
                    cx={42}
                    cy={42}
                    r={38}
                    stroke={tema.cor.sobreDestaque}
                    strokeWidth={3}
                  />
                  <Circle
                    cx={42}
                    cy={42}
                    r={31}
                    stroke={tema.cor.sobreDestaque}
                    strokeWidth={1.5}
                  />
                </Svg>
                <Text
                  style={[
                    estilos.roloNumero,
                    {
                      color: tema.cor.sobreDestaque,
                      fontFamily: tema.fonte.titulo,
                      fontWeight: tema.fonte.tituloPeso,
                    },
                  ]}
                >
                  {String(anoItem.periodo.ano).slice(-2)}
                </Text>
              </View>

              <View style={estilos.textosAno}>
                <Text
                  style={[
                    estilos.tituloAno,
                    {
                      color: tema.cor.sobreDestaque,
                      fontFamily: tema.fonte.titulo,
                      fontWeight: tema.fonte.tituloPeso,
                      textTransform: tema.fonte.tituloTransform,
                      letterSpacing: tema.fonte.tituloEspacamento,
                    },
                  ]}
                >
                  {tituloAno}
                </Text>
                <Text
                  style={[
                    estilos.subAno,
                    { color: tema.cor.sobreDestaque, fontFamily: tema.fonte.texto },
                  ]}
                >
                  {subtituloAno(anoItem)}
                </Text>
              </View>
            </View>

            <PicoteHorizontal corFundoCorte={tema.cor.fundo} tamanhoCorte={18} />

            <View style={estilos.rodapeAno}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Assistir ${tituloAno}`}
                onPress={() => router.push(rota)}
                style={({ pressed }) => [
                  estilos.botaoAssistirAno,
                  {
                    backgroundColor: tema.cor.sobreDestaque,
                    borderRadius: tema.raio.botao,
                  },
                  pressed && estilos.pressionado,
                ]}
              >
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
                  <Path d="M7 5L19 12L7 19V5Z" fill={tema.cor.destaque} />
                </Svg>
                <Text
                  style={[
                    estilos.textoBotaoAno,
                    { color: tema.cor.destaque, fontFamily: tema.fonte.textoNegrito },
                  ]}
                >
                  Assistir
                </Text>
              </Pressable>
            </View>
          </View>
        );
      })}

      {/* Grade de ingressos mensais */}
      <View style={estilos.gradeMeses}>
        {/* Mês atual, ainda aberto */}
        <View
          testID="reprise-mes-atual"
          style={[
            estilos.cartaoMes,
            estilos.cartaoMesApagado,
            {
              borderColor: tema.cor.borda,
              borderRadius: tema.raio.pequeno,
            },
          ]}
        >
          <View style={estilos.topoMes}>
            <View style={estilos.tituloMesCadeado}>
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
                <Rect
                  x={5}
                  y={11}
                  width={14}
                  height={9}
                  rx={2}
                  stroke={tema.cor.textoSuave}
                  strokeWidth={2}
                />
                <Path
                  d="M8 11V8a4 4 0 0 1 8 0v3"
                  stroke={tema.cor.textoSuave}
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              </Svg>
              <Text
                numberOfLines={1}
                style={[estiloTitulo, estilos.nomeMes, { color: tema.cor.textoSuave }]}
              >
                {rotuloMesAtual.curto}
              </Text>
            </View>
          </View>
          <Text
            style={[
              estilos.detalheMes,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            {`Abre em ${abreEm}`}
          </Text>
        </View>

        {colecao.meses.map((item) => {
          const rotulo = rotuloPeriodoReprise(item.periodo);
          const nomeExibido =
            item.periodo.ano === colecao.mesAtual.periodo.ano
              ? rotulo.curto
              : `${rotulo.curto} ${item.periodo.ano}`;

          if (item.estado === 'abaixo_minimo') {
            return (
              <View
                key={item.periodo.inicio}
                style={[
                  estilos.cartaoMes,
                  estilos.cartaoMesApagado,
                  {
                    borderColor: tema.cor.borda,
                    borderRadius: tema.raio.pequeno,
                  },
                ]}
              >
                <View style={estilos.topoMes}>
                  <Text
                    numberOfLines={1}
                    style={[
                      estiloTitulo,
                      estilos.nomeMes,
                      { color: tema.cor.textoSuave },
                    ]}
                  >
                    {nomeExibido}
                  </Text>
                </View>
                <Text
                  style={[
                    estilos.detalheMes,
                    { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                  ]}
                >
                  {`${item.totalRegistros} ${item.totalRegistros === 1 ? 'título' : 'títulos'}. Abre com ${MINIMO_TITULOS_REPRISE.mes}.`}
                </Text>
              </View>
            );
          }

          const rota = `/reprise/mes/${item.periodo.slug}`;
          const resumo = resumirContagem(item.filmes, item.series);
          return (
            <Pressable
              key={item.periodo.inicio}
              accessibilityRole="button"
              accessibilityLabel={`Abrir ${NOME_REPRISE} ${rotulo.de} de ${item.periodo.ano}: ${resumo}`}
              onPress={() => router.push(rota)}
              style={({ pressed }) => [
                estilos.cartaoMes,
                {
                  backgroundColor: tema.cor.cartao,
                  borderColor: tema.cor.borda,
                  borderRadius: tema.raio.pequeno,
                },
                pressed && estilos.pressionado,
              ]}
            >
              <View style={estilos.topoMes}>
                <Text
                  numberOfLines={1}
                  style={[estiloTitulo, estilos.nomeMes, { color: tema.cor.texto }]}
                >
                  {nomeExibido}
                </Text>
              </View>
              <PicoteHorizontal corFundoCorte={tema.cor.fundo} tamanhoCorte={12} />
              <Text
                numberOfLines={1}
                style={[
                  estilos.detalheMes,
                  { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                ]}
              >
                {resumo}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  secao: {
    gap: 14,
  },
  cabecalhoLinha: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  cabecalho: {
    flex: 1,
    gap: 4,
  },
  botaoRecolher: {
    minHeight: 44,
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  faixaCompacta: {
    borderWidth: 1,
    padding: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  faixaCompactaTextos: {
    flex: 1,
    minWidth: 180,
    gap: 2,
  },
  faixaCompactaEtiqueta: {
    fontSize: 11,
    letterSpacing: 1,
  },
  faixaCompactaTitulo: {
    fontSize: 20,
    lineHeight: 24,
  },
  faixaCompactaSub: {
    fontSize: 13,
    lineHeight: 18,
  },
  faixaCompactaAcoes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  botaoCompactoPrimario: {
    minHeight: 44,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoCompactoSecundario: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoBotaoCompacto: {
    fontSize: 14,
  },
  tituloSecao: {
    lineHeight: 28,
  },
  subtituloSecao: {
    fontSize: 14,
    lineHeight: 20,
  },
  cartaoAno: {
    overflow: 'hidden',
  },
  topoAno: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
  },
  roloMini: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  roloNumero: {
    position: 'absolute',
    fontSize: 26,
  },
  textosAno: {
    flex: 1,
    gap: 4,
  },
  tituloAno: {
    fontSize: 22,
    lineHeight: 26,
  },
  subAno: {
    fontSize: 14,
    lineHeight: 20,
    opacity: 0.92,
  },
  rodapeAno: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 16,
    flexDirection: 'row',
  },
  botaoAssistirAno: {
    minHeight: 44,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  textoBotaoAno: {
    fontSize: 15,
  },
  gradeMeses: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  cartaoMes: {
    flexGrow: 1,
    flexBasis: '46%',
    minHeight: 94,
    borderWidth: 1,
    overflow: 'hidden',
    justifyContent: 'space-between',
  },
  cartaoMesApagado: {
    borderStyle: 'dashed',
    backgroundColor: 'transparent',
  },
  topoMes: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 6,
  },
  tituloMesCadeado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nomeMes: {
    fontSize: 19,
    lineHeight: 22,
    flexShrink: 1,
  },
  detalheMes: {
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 12,
    fontSize: 13,
    lineHeight: 18,
  },
  pressionado: {
    opacity: 0.78,
  },
});
