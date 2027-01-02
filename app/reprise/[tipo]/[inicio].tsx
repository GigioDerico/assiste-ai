import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Botao } from '../../../src/componentes/Botao';
import { CartoesReprise } from '../../../src/componentes/CartoesReprise';
import { ConferirDatasReprise } from '../../../src/componentes/ConferirDatasReprise';
import { RepriseCenas } from '../../../src/componentes/RepriseCenas';
import { usePerfil } from '../../../src/dados/consultas/perfil';
import {
  useAbrirReprise,
  useConferirDatasReprise,
  useListarLotesReprise,
  useMarcarRepriseVista,
  type DiaEmLoteResposta,
} from '../../../src/dados/consultas/reprise';
import { ErroFuncaoCliente } from '../../../src/dados/funcoes';
import {
  dataAberturaPeriodo,
  interpretarPeriodoReprise,
  MINIMO_TITULOS_REPRISE,
  NOME_REPRISE,
  NOME_REPRISE_MINUSCULO,
  periodoJaFechou,
  rotuloPeriodoReprise,
  type IdCenaReprise,
} from '../../../src/dominio/reprise';
import { formatarIsoParaBr } from '../../../src/dominio/avaliacoes';
import { useTema } from '../../../src/temas/ThemeProvider';

function primeiroValor(param: string | string[] | undefined): string {
  if (Array.isArray(param)) return param[0] ?? '';
  return param ?? '';
}

/** Tela cheia da Reprise (`/reprise/[tipo]/[inicio]`), fora das abas. */
export default function RepriseScreen() {
  const { tema } = useTema();
  const router = useRouter();
  const params = useLocalSearchParams<{
    tipo?: string | string[];
    inicio?: string | string[];
  }>();

  const tipoParam = primeiroValor(params.tipo);
  const inicioParam = primeiroValor(params.inicio);

  const periodo = useMemo(
    () => interpretarPeriodoReprise(tipoParam, inicioParam),
    [inicioParam, tipoParam],
  );
  const jaFechou = useMemo(() => (periodo ? periodoJaFechou(periodo) : false), [periodo]);

  const repriseQuery = useAbrirReprise(jaFechou ? periodo : null);
  const conferirDatas = useConferirDatasReprise();
  const listarLotes = useListarLotesReprise();
  const marcarVista = useMarcarRepriseVista();
  const perfil = usePerfil();
  const marcouVistaRef = useRef<string | null>(null);
  const [cenaCompartilhar, setCenaCompartilhar] = useState<IdCenaReprise | null>(null);
  const [lotesReabertos, setLotesReabertos] = useState<{
    dias: DiaEmLoteResposta[];
    totalBruto: number;
  } | null>(null);
  const [erroConferir, setErroConferir] = useState<string | null>(null);

  const resposta = repriseQuery.data;
  const precisaConferirInicial = Boolean(
    resposta && resposta.datasConferidasEm === null && resposta.diasEmLote.length > 0,
  );
  const mostrandoConferirDatas = precisaConferirInicial || lotesReabertos !== null;

  useEffect(() => {
    if (!periodo || !resposta || mostrandoConferirDatas) return;
    if (!resposta.dados.temMinimo || resposta.vistaEm) return;

    const chave = `${periodo.tipo}:${periodo.inicio}`;
    if (marcouVistaRef.current === chave) return;
    marcouVistaRef.current = chave;

    marcarVista.mutate({ tipo: periodo.tipo, inicio: periodo.inicio });
  }, [marcarVista, mostrandoConferirDatas, periodo, resposta]);

  const fechar = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }, [router]);

  function renderizarEstado(
    titulo: string,
    descricao: string,
    acaoExtra?: React.ReactNode,
  ) {
    return (
      <SafeAreaView
        edges={['top', 'bottom']}
        style={[estilos.container, { backgroundColor: tema.cor.fundo }]}
      >
        <View style={estilos.estadoCentral}>
          <Text
            style={[
              estilos.estadoTitulo,
              {
                color: tema.cor.texto,
                fontFamily: tema.fonte.titulo,
                fontWeight: tema.fonte.tituloPeso,
                textTransform: tema.fonte.tituloTransform,
                letterSpacing: tema.fonte.tituloEspacamento,
              },
            ]}
          >
            {titulo}
          </Text>
          <Text
            style={[
              estilos.estadoTexto,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            {descricao}
          </Text>
          <View style={estilos.estadoAcoes}>
            {acaoExtra}
            <Botao titulo="Voltar" variante="secundario" onPress={fechar} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (!periodo) {
    return renderizarEstado(
      `${NOME_REPRISE} não encontrada`,
      'O endereço deste período não é válido.',
    );
  }

  const rotulo = rotuloPeriodoReprise(periodo);

  if (!jaFechou) {
    const dataAbre = formatarIsoParaBr(dataAberturaPeriodo(periodo));
    return renderizarEstado(
      `${NOME_REPRISE} ${rotulo.de}`,
      `Este período ainda não fechou. A ${NOME_REPRISE_MINUSCULO} abre em ${dataAbre}.`,
    );
  }

  if (repriseQuery.isLoading) {
    return (
      <SafeAreaView
        edges={['top', 'bottom']}
        style={[estilos.container, { backgroundColor: tema.cor.fundo }]}
      >
        <View style={estilos.estadoCentral}>
          <ActivityIndicator size="large" color={tema.cor.destaque} />
          <Text
            style={[
              estilos.estadoTexto,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            {`Preparando sua ${NOME_REPRISE_MINUSCULO} ${rotulo.de}...`}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (repriseQuery.isError || !resposta) {
    const erro = repriseQuery.error;
    const codigo = erro instanceof ErroFuncaoCliente ? erro.codigo : null;
    const mensagem =
      codigo === 'period_not_closed'
        ? `Este período ainda não fechou. A ${NOME_REPRISE_MINUSCULO} abre em ${formatarIsoParaBr(dataAberturaPeriodo(periodo))}.`
        : `Não foi possível abrir sua ${NOME_REPRISE_MINUSCULO} agora.`;

    return renderizarEstado(
      `${NOME_REPRISE} ${rotulo.de}`,
      mensagem,
      codigo !== 'period_not_closed' ? (
        <Botao
          titulo="Tentar de novo"
          onPress={() => {
            void repriseQuery.refetch();
          }}
        />
      ) : undefined,
    );
  }

  const { dados } = resposta;
  const podeAjustarDatas = Boolean(dados.temDiasEmLote || resposta.fora.length > 0);

  async function abrirAjusteDatas() {
    if (!periodo) return;
    setErroConferir(null);
    try {
      const resLotes = await listarLotes.mutateAsync({
        tipo: periodo.tipo,
        inicio: periodo.inicio,
      });
      if (resLotes.diasEmLote.length > 0) {
        setLotesReabertos({
          dias: resLotes.diasEmLote,
          totalBruto: resLotes.totalRegistrosBruto ?? dados.totalRegistros,
        });
      }
    } catch {
      setErroConferir('Não foi possível abrir os títulos deste período agora.');
    }
  }

  if (mostrandoConferirDatas) {
    const dias = lotesReabertos ? lotesReabertos.dias : resposta.diasEmLote;
    const totalBruto = lotesReabertos ? lotesReabertos.totalBruto : dados.totalRegistros;

    return (
      <SafeAreaView
        edges={['top', 'bottom']}
        style={[estilos.container, { backgroundColor: tema.cor.fundo }]}
      >
        <ConferirDatasReprise
          periodo={periodo}
          totalRegistrosPeriodo={totalBruto}
          diasEmLote={dias}
          foraInicial={lotesReabertos ? resposta.fora : undefined}
          salvando={conferirDatas.isPending}
          erro={erroConferir}
          aoFechar={() => {
            if (lotesReabertos) {
              setLotesReabertos(null);
            } else {
              fechar();
            }
          }}
          aoConfirmar={(fora) => {
            setErroConferir(null);
            void conferirDatas
              .mutateAsync({
                tipo: periodo.tipo,
                inicio: periodo.inicio,
                fora,
              })
              .then(() => {
                setLotesReabertos(null);
              })
              .catch(() => {
                setErroConferir(
                  `Não foi possível salvar sua escolha agora. Tente novamente.`,
                );
              });
          }}
        />
      </SafeAreaView>
    );
  }

  if (!dados.temMinimo || dados.cenas.length === 0) {
    const minimo = MINIMO_TITULOS_REPRISE[periodo.tipo];
    const qtd = dados.totalRegistros;
    return renderizarEstado(
      `${NOME_REPRISE} ${rotulo.de}`,
      qtd === 0
        ? `Nenhum título registrado neste período. A ${NOME_REPRISE_MINUSCULO} abre a partir de ${minimo} títulos.`
        : `Você registrou ${qtd} ${qtd === 1 ? 'título' : 'títulos'} neste período. A ${NOME_REPRISE_MINUSCULO} abre com pelo menos ${minimo}.`,
      podeAjustarDatas ? (
        <Botao
          titulo="Ajustar datas"
          carregando={listarLotes.isPending}
          onPress={() => {
            void abrirAjusteDatas();
          }}
        />
      ) : undefined,
    );
  }

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[estilos.container, { backgroundColor: tema.cor.fundo }]}
    >
      <RepriseCenas
        dados={dados}
        periodo={periodo}
        aoFechar={fechar}
        pausadoExterno={cenaCompartilhar !== null}
        aoCompartilhar={(cenaAtual) => setCenaCompartilhar(cenaAtual)}
        aoAjustarDatas={
          podeAjustarDatas
            ? () => {
                void abrirAjusteDatas();
              }
            : undefined
        }
        carregandoAjusteDatas={listarLotes.isPending}
      />
      {cenaCompartilhar !== null ? (
        <CartoesReprise
          visivel
          dados={dados}
          periodo={periodo}
          nomeUsuario={perfil.displayName}
          cenaInicial={cenaCompartilhar}
          aoFechar={() => setCenaCompartilhar(null)}
        />
      ) : null}
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  container: {
    flex: 1,
  },
  estadoCentral: {
    flex: 1,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  estadoTitulo: {
    fontSize: 28,
    lineHeight: 34,
    textAlign: 'center',
  },
  estadoTexto: {
    fontSize: 16,
    lineHeight: 23,
    textAlign: 'center',
    maxWidth: 360,
  },
  estadoAcoes: {
    marginTop: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
  },
});
