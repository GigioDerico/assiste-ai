import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type TextStyle,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { DiaEmLoteResposta } from '../dados/consultas/reprise';
import {
  NOME_REPRISE_MINUSCULO,
  rotuloPeriodoReprise,
  type PeriodoReprise,
} from '../dominio/reprise';
import { useTema } from '../temas/ThemeProvider';
import { Botao } from './Botao';
import { Poster } from './Poster';

export interface ConferirDatasRepriseProps {
  periodo: PeriodoReprise;
  totalRegistrosPeriodo: number;
  diasEmLote: readonly DiaEmLoteResposta[];
  /** Seleção já salva ao reabrir "Ajustar datas". */
  foraInicial?: readonly string[];
  salvando: boolean;
  erro: string | null;
  aoConfirmar: (fora: string[]) => void;
  aoFechar: () => void;
}

type EscolhaDatas = 'fora' | 'todos' | 'escolher';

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

function formatarDiaExtenso(dataIso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dataIso);
  if (!match) return dataIso;
  const mes = Number.parseInt(match[2], 10);
  const dia = Number.parseInt(match[3], 10);
  const nomeMes = MESES_EXTENSO[mes - 1];
  if (!nomeMes) return dataIso;
  return `${dia} de ${nomeMes}`;
}

/**
 * Tela "Conferir as datas": aparece antes da 1ª cena quando há dia com 3+ títulos
 * marcados (e pode ser reaberta pelo botão "Ajustar datas"). Títulos deixados fora
 * continuam intactos nas Sessões vistas, com a nota.
 */
export function ConferirDatasReprise({
  periodo,
  totalRegistrosPeriodo,
  diasEmLote,
  foraInicial,
  salvando,
  erro,
  aoConfirmar,
  aoFechar,
}: ConferirDatasRepriseProps) {
  const { tema } = useTema();

  const diasOrdenados = useMemo(
    () => [...diasEmLote].sort((a, b) => a.data.localeCompare(b.data)),
    [diasEmLote],
  );
  const todosItensLote = useMemo(
    () =>
      diasOrdenados.flatMap((dia) =>
        dia.itens.map((item) => ({ ...item, data: dia.data })),
      ),
    [diasOrdenados],
  );
  const todosIdsLote = useMemo(
    () => diasOrdenados.flatMap((dia) => dia.ids),
    [diasOrdenados],
  );

  const [escolha, setEscolha] = useState<EscolhaDatas>(() => {
    if (!foraInicial || foraInicial.length === 0) {
      return 'fora';
    }
    const conjunto = new Set(foraInicial);
    const excluidosNoLote = todosIdsLote.filter((id) => conjunto.has(id)).length;
    if (excluidosNoLote > 0 && excluidosNoLote < todosIdsLote.length) {
      return 'escolher';
    }
    return 'fora';
  });

  // Na opção "Escolher um por um", parte dos IDs já excluídos (ou de todo o lote na 1ª vez).
  const [excluidosIndividuais, setExcluidosIndividuais] = useState<Set<string>>(() =>
    foraInicial && foraInicial.length > 0 ? new Set(foraInicial) : new Set(todosIdsLote),
  );

  const rotulo = useMemo(() => rotuloPeriodoReprise(periodo), [periodo]);
  const totalLote = todosIdsLote.length;
  const amostraCapas = todosItensLote.slice(0, 3);
  const restantesAmostra = Math.max(0, totalLote - amostraCapas.length);

  const periodoPergunta =
    periodo.tipo === 'ano' ? `em ${periodo.ano}` : `em ${rotulo.curto.toLowerCase()}`;

  const explicacaoLote =
    diasEmLote.length === 1
      ? `Em ${formatarDiaExtenso(diasEmLote[0].data)} você marcou ${diasEmLote[0].total} títulos de uma vez. Se eram títulos antigos, eles não precisam entrar na ${NOME_REPRISE_MINUSCULO} ${rotulo.doPeriodo}.`
      : `Você marcou ${totalLote} títulos concentrados em ${diasEmLote.length} dias. Se eram títulos antigos, eles não precisam entrar na ${NOME_REPRISE_MINUSCULO} ${rotulo.doPeriodo}.`;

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

  function alternarItemIndividual(id: string) {
    setExcluidosIndividuais((atual) => {
      const proximo = new Set(atual);
      if (proximo.has(id)) {
        proximo.delete(id);
      } else {
        proximo.add(id);
      }
      return proximo;
    });
  }

  function alternarDiaInteiro(idsDia: readonly string[], incluirDia: boolean) {
    setExcluidosIndividuais((atual) => {
      const proximo = new Set(atual);
      for (const id of idsDia) {
        if (incluirDia) {
          proximo.delete(id);
        } else {
          proximo.add(id);
        }
      }
      return proximo;
    });
  }

  function confirmar() {
    if (escolha === 'todos') {
      aoConfirmar([]);
      return;
    }
    if (escolha === 'fora') {
      aoConfirmar(todosIdsLote);
      return;
    }
    aoConfirmar([...excluidosIndividuais]);
  }

  const opcoes: {
    id: EscolhaDatas;
    titulo: string;
    detalhe: string;
  }[] = [
    {
      id: 'fora',
      titulo: `Deixar fora da ${NOME_REPRISE_MINUSCULO}`,
      detalhe: 'Eles continuam nas Sessões vistas, com a nota.',
    },
    {
      id: 'todos',
      titulo: 'Contar todos',
      detalhe: `A ${NOME_REPRISE_MINUSCULO} fica com ${totalRegistrosPeriodo} ${totalRegistrosPeriodo === 1 ? 'título' : 'títulos'}.`,
    },
    {
      id: 'escolher',
      titulo: 'Escolher um por um',
      detalhe: `Abre a lista dos ${totalLote}.`,
    },
  ];

  return (
    <View style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}>
      <View style={estilos.barraFechar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar"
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
        contentContainerStyle={estilos.conteudo}
        showsVerticalScrollIndicator={false}
      >
        <View style={estilos.cabecalho}>
          <Text style={[estiloTitulo, estilos.titulo]}>
            {`Você viu tudo isso ${periodoPergunta}?`}
          </Text>
          <Text
            style={[
              estilos.subtitulo,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            {explicacaoLote}
          </Text>
        </View>

        {amostraCapas.length > 0 ? (
          <View style={estilos.blocoAmostra}>
            <View style={estilos.gradeAmostra}>
              {amostraCapas.map((item) => (
                <View key={item.id} style={estilos.celulaAmostra}>
                  <Poster
                    caminho={item.posterPath}
                    largura={96}
                    altura={144}
                    preencher
                    textoAlternativo={`Capa de ${item.title}`}
                  />
                </View>
              ))}
            </View>
            {restantesAmostra > 0 ? (
              <Text
                style={[
                  estilos.textoMais,
                  { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                ]}
              >
                {`E mais ${restantesAmostra} ${restantesAmostra === 1 ? 'título' : 'títulos'} ${diasEmLote.length === 1 ? 'desse dia' : 'desses dias'}.`}
              </Text>
            ) : null}
          </View>
        ) : null}

        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="O que fazer com esses títulos"
          style={[
            estilos.grupoOpcoes,
            {
              backgroundColor: tema.cor.superficie,
              borderColor: tema.cor.borda,
              borderRadius: tema.raio.cartao,
            },
          ]}
        >
          {opcoes.map((opcao, idx) => {
            const selecionada = escolha === opcao.id;
            return (
              <Pressable
                key={opcao.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: selecionada }}
                onPress={() => setEscolha(opcao.id)}
                style={({ pressed }) => [
                  estilos.opcao,
                  idx < opcoes.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: tema.cor.borda,
                  },
                  pressed && estilos.pressionado,
                ]}
              >
                <View
                  style={[
                    estilos.radio,
                    {
                      borderColor: selecionada ? tema.cor.destaque : tema.cor.textoSuave,
                      borderWidth: selecionada ? 7 : 2,
                    },
                  ]}
                />
                <View style={estilos.opcaoTextos}>
                  <Text
                    style={[
                      estilos.opcaoTitulo,
                      { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                    ]}
                  >
                    {opcao.titulo}
                  </Text>
                  <Text
                    style={[
                      estilos.opcaoDetalhe,
                      { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                    ]}
                  >
                    {opcao.detalhe}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        {escolha === 'escolher' ? (
          <View
            testID="lista-escolher-datas"
            style={[
              estilos.listaIndividual,
              {
                backgroundColor: tema.cor.superficie,
                borderColor: tema.cor.borda,
                borderRadius: tema.raio.cartao,
              },
            ]}
          >
            <Text
              style={[
                estilos.ajudaLista,
                { color: tema.cor.textoSuave, fontFamily: tema.fonte.textoSemi },
              ]}
            >
              Marque os títulos que você realmente assistiu neste período:
            </Text>
            {diasOrdenados.map((dia, indiceDia) => {
              const todosIncluidosNoDia = dia.ids.every(
                (id) => !excluidosIndividuais.has(id),
              );
              const rotuloDia = formatarDiaExtenso(dia.data);
              return (
                <View key={dia.data}>
                  <View
                    style={[
                      estilos.cabecalhoDia,
                      indiceDia > 0 && {
                        borderTopWidth: 1,
                        borderTopColor: tema.cor.borda,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        estilos.tituloDia,
                        { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
                      ]}
                    >
                      {`${rotuloDia} (${dia.total})`}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={
                        todosIncluidosNoDia
                          ? `Tirar todos de ${rotuloDia}`
                          : `Incluir todos de ${rotuloDia}`
                      }
                      onPress={() => alternarDiaInteiro(dia.ids, !todosIncluidosNoDia)}
                      style={({ pressed }) => [
                        estilos.botaoDia,
                        pressed && estilos.pressionado,
                      ]}
                    >
                      <Text
                        style={[
                          estilos.textoBotaoDia,
                          {
                            color: tema.cor.destaqueTexto,
                            fontFamily: tema.fonte.textoSemi,
                          },
                        ]}
                      >
                        {todosIncluidosNoDia ? 'Tirar dia' : 'Incluir dia'}
                      </Text>
                    </Pressable>
                  </View>

                  {dia.itens.map((item) => {
                    const incluido = !excluidosIndividuais.has(item.id);
                    const subtitulo = [
                      item.mediaType === 'tv' && item.seasonNumber !== null
                        ? `T${item.seasonNumber}`
                        : item.mediaType === 'tv'
                          ? 'Série'
                          : 'Filme',
                      item.score !== null ? `nota ${item.score}` : null,
                      rotuloDia,
                    ]
                      .filter(Boolean)
                      .join(' · ');

                    return (
                      <Pressable
                        key={item.id}
                        accessibilityRole="checkbox"
                        accessibilityLabel={`${item.title}, ${subtitulo}`}
                        accessibilityState={{ checked: incluido }}
                        onPress={() => alternarItemIndividual(item.id)}
                        style={({ pressed }) => [
                          estilos.itemIndividual,
                          {
                            borderTopWidth: 1,
                            borderTopColor: tema.cor.borda,
                          },
                          pressed && estilos.pressionado,
                        ]}
                      >
                        <View
                          style={[
                            estilos.caixaCheck,
                            {
                              borderColor: incluido
                                ? tema.cor.destaque
                                : tema.cor.textoSuave,
                              backgroundColor: incluido
                                ? tema.cor.destaque
                                : 'transparent',
                            },
                          ]}
                        >
                          {incluido ? (
                            <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                              <Path
                                d="M5 12.5L9.5 17L19 7.5"
                                stroke={tema.cor.sobreDestaque}
                                strokeWidth={3}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </Svg>
                          ) : null}
                        </View>
                        <View style={estilos.itemIndividualTexto}>
                          <Text
                            numberOfLines={1}
                            style={[
                              estilos.itemIndividualTitulo,
                              {
                                color: tema.cor.texto,
                                fontFamily: tema.fonte.textoSemi,
                              },
                            ]}
                          >
                            {item.title}
                          </Text>
                          <Text
                            numberOfLines={1}
                            style={[
                              estilos.itemIndividualSub,
                              {
                                color: tema.cor.textoSuave,
                                fontFamily: tema.fonte.texto,
                              },
                            ]}
                          >
                            {subtitulo}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              );
            })}
          </View>
        ) : null}

        {erro ? (
          <Text
            accessibilityRole="alert"
            style={[
              estilos.erro,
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

        <Botao
          titulo={`Ver a ${NOME_REPRISE_MINUSCULO}`}
          carregando={salvando}
          desabilitado={salvando}
          onPress={confirmar}
        />
      </ScrollView>
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: {
    flex: 1,
  },
  barraFechar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  botaoFechar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressionado: {
    opacity: 0.78,
  },
  conteudo: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 20,
    maxWidth: 540,
    width: '100%',
    alignSelf: 'center',
  },
  cabecalho: {
    gap: 8,
  },
  titulo: {
    fontSize: 30,
    lineHeight: 34,
  },
  subtitulo: {
    fontSize: 16,
    lineHeight: 23,
  },
  blocoAmostra: {
    gap: 8,
  },
  gradeAmostra: {
    flexDirection: 'row',
    gap: 10,
  },
  celulaAmostra: {
    flex: 1,
  },
  textoMais: {
    fontSize: 14,
  },
  grupoOpcoes: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  opcao: {
    minHeight: 68,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  opcaoTextos: {
    flex: 1,
    gap: 2,
  },
  opcaoTitulo: {
    fontSize: 16,
    lineHeight: 21,
  },
  opcaoDetalhe: {
    fontSize: 14,
    lineHeight: 19,
  },
  listaIndividual: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  ajudaLista: {
    fontSize: 13,
    paddingVertical: 6,
  },
  cabecalhoDia: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    paddingBottom: 6,
    gap: 8,
  },
  tituloDia: {
    fontSize: 14,
  },
  botaoDia: {
    minHeight: 44,
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  textoBotaoDia: {
    fontSize: 13,
  },
  itemIndividual: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  caixaCheck: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemIndividualTexto: {
    flex: 1,
    gap: 2,
  },
  itemIndividualTitulo: {
    fontSize: 15,
  },
  itemIndividualSub: {
    fontSize: 13,
  },
  erro: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    textAlign: 'center',
  },
});
