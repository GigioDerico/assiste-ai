import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  type TextStyle,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { Botao } from '../../src/componentes/Botao';
import { CampoDataBr } from '../../src/componentes/CampoDataBr';
import { CarimboVisto } from '../../src/componentes/CarimboVisto';
import { CardPoster } from '../../src/componentes/CardPoster';
import { FolhaEpisodio } from '../../src/componentes/FolhaEpisodio';
import { CarrosselHorizontal } from '../../src/componentes/CarrosselHorizontal';
import { ChamadaReprise } from '../../src/componentes/ChamadaReprise';
import {
  FaixaEmCartaz,
  MOSTRAR_FAIXA_EM_CARTAZ,
} from '../../src/componentes/FaixaEmCartaz';
import { IconeOlho, IconeVoltar } from '../../src/componentes/Icones';
import { ModalClassificarRapido } from '../../src/componentes/ModalClassificarRapido';
import { PicoteVertical } from '../../src/componentes/Picote';
import { Poster } from '../../src/componentes/Poster';
import { useAcoesCardTitulo } from '../../src/dados/consultas/acoesCard';
import {
  buscarPaginaFeed,
  type CategoriaFeed,
  useBuscaComFiltros,
  useBuscaPorNomeSubmetida,
  useLancamentosSemana,
  useParaVoce,
  useVistosPorUltimo,
} from '../../src/dados/consultas/busca';
import { useQueroAssistir } from '../../src/dados/consultas/listas';
import {
  formatarSubtituloBusca,
  termoBuscaValido,
  type FiltroBusca,
  type ItemBusca,
} from '../../src/dominio/busca';
import {
  construirResumoFiltrosBusca,
  formatarRotuloGenerosSelecionados,
  formatarRotuloPeriodo,
  GENEROS_UNIFICADOS,
  obterGenerosSelecionados,
  PERIODOS_LANCAMENTO,
  type PeriodoLancamentoId,
  resolverIntervaloPeriodo,
} from '../../src/dominio/generos';
import { resolverEstadoTitulo } from '../../src/dominio/listas';
import { formatarNotaDecimal } from '../../src/dominio/notas';
import { estiloHoverCardWeb, estiloSombraWeb } from '../../src/temas/estiloWeb';
import {
  ParteDaApresentacao,
  RolagemDaApresentacao,
  useApresentacao,
} from '../../src/componentes/ParteDaApresentacao';
import { useTema } from '../../src/temas/ThemeProvider';
import { useResponsivo } from '../../src/temas/useResponsivo';

const FILTROS: readonly { id: FiltroBusca; rotulo: string }[] = [
  { id: 'all', rotulo: 'Tudo' },
  { id: 'movie', rotulo: 'Filmes' },
  { id: 'tv', rotulo: 'Séries' },
  { id: 'person', rotulo: 'Pessoas' },
];

const TAMANHO_LOTE_FEED = 10;

interface EstadoPaginacaoCategoria {
  extras: ItemBusca[];
  buffer: ItemBusca[];
  proximaPaginaTmdb: number;
  totalPaginas: number;
  carregando: boolean;
  esgotado: boolean;
}

type MapaPaginacaoFeed = Record<CategoriaFeed, EstadoPaginacaoCategoria>;

type BuscaAtiva =
  | { tipo: 'nome'; termo: string; page: number }
  | {
      tipo: 'filtros';
      filter: FiltroBusca;
      generosIds: string[];
      melhoresAvaliados: boolean;
      dateFrom: string | null;
      dateTo: string | null;
      rotuloPeriodo: string | null;
      page: number;
    };

function criarEstadoCategoriaInicial(): EstadoPaginacaoCategoria {
  return {
    extras: [],
    buffer: [],
    proximaPaginaTmdb: 1,
    totalPaginas: 1,
    carregando: false,
    esgotado: false,
  };
}

function criarEstadoFeedInicial(): MapaPaginacaoFeed {
  return {
    filmes: criarEstadoCategoriaInicial(),
    series: criarEstadoCategoriaInicial(),
    maisBemAvaliados: criarEstadoCategoriaInicial(),
    pessoas: criarEstadoCategoriaInicial(),
  };
}

function rotaParaItem(item: ItemBusca): string {
  switch (item.kind) {
    case 'movie':
      return `/titulo/filme/${item.id}`;
    case 'tv':
      return `/titulo/serie/${item.id}`;
    case 'person':
      return `/pessoa/${item.id}`;
  }
}

function textoAlternativoItem(item: ItemBusca): string {
  return item.kind === 'person' ? `Foto de ${item.title}` : `Capa de ${item.title}`;
}

function agruparEmLinhas<T>(itens: readonly T[], colunas: number): T[][] {
  const linhas: T[][] = [];
  for (let i = 0; i < itens.length; i += colunas) {
    linhas.push(itens.slice(i, i + colunas));
  }
  return linhas;
}

function deduplicarItens(
  existentes: readonly ItemBusca[],
  novos: readonly ItemBusca[],
): ItemBusca[] {
  const vistos = new Set(existentes.map((item) => `${item.kind}:${item.id}`));
  const resultado = [...existentes];

  for (const item of novos) {
    const chave = `${item.kind}:${item.id}`;
    if (!vistos.has(chave)) {
      vistos.add(chave);
      resultado.push(item);
    }
  }

  return resultado;
}

function IconeLupa({ cor }: { cor: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Circle cx={11} cy={11} r={7} stroke={cor} strokeWidth={2} />
      <Path d="m20 20-3.5-3.5" stroke={cor} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

function IconeLimpar({ cor, tamanho = 20 }: { cor: string; tamanho?: number }) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 6l12 12M18 6 6 18"
        stroke={cor}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function IconeMais({ cor }: { cor: string }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Path d="M12 5v14M5 12h14" stroke={cor} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}

function CartaoPessoaItem({
  item,
  ehDesktop,
  onPress,
}: {
  item: ItemBusca;
  ehDesktop: boolean;
  onPress: () => void;
}) {
  const { tema } = useTema();
  const [emHover, setEmHover] = useState(false);
  const subtitulo = formatarSubtituloBusca(item);
  const tamanhoFoto = ehDesktop ? 72 : 52;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        subtitulo ? `${item.title}. ${subtitulo}. Ver filmografia` : item.title
      }
      onPress={onPress}
      onHoverIn={() => setEmHover(true)}
      onHoverOut={() => setEmHover(false)}
      style={({ pressed }) => [
        ehDesktop ? estilos.pessoaPressionavelDesktop : estilos.pessoaPressionavelMobile,
        estilos.pessoaCartao,
        {
          backgroundColor: tema.cor.superficie,
          borderColor: emHover ? tema.cor.textoSuave : tema.cor.borda,
          borderRadius: tema.raio.cartao,
          shadowColor: tema.extras.sombraCor,
        },
        estiloHoverCardWeb(tema, emHover, -4),
        pressed && estilos.cartaoPressionado,
      ]}
    >
      <View style={estilos.pessoaFotoEnvoltorio}>
        <Poster
          caminho={item.posterOrProfilePath}
          largura={tamanhoFoto}
          altura={tamanhoFoto}
          circular
          textoAlternativo={textoAlternativoItem(item)}
        />
      </View>
      <PicoteVertical tamanhoCorte={14} />
      <View style={estilos.pessoaTexto}>
        <View style={estilos.pessoaTopo}>
          <Text
            numberOfLines={2}
            style={[
              estilos.itemTitulo,
              {
                color: tema.cor.texto,
                fontFamily: tema.fonte.textoNegrito,
              },
            ]}
          >
            {item.title}
          </Text>
          {subtitulo ? (
            <Text
              numberOfLines={2}
              style={[
                estilos.itemSubtitulo,
                {
                  color: tema.cor.textoSuave,
                  fontFamily: tema.fonte.texto,
                  fontVariant: ['tabular-nums'],
                },
              ]}
            >
              {subtitulo}
            </Text>
          ) : null}
        </View>
        <Text
          style={[
            estilos.itemAcao,
            {
              color: tema.cor.destaqueTexto,
              fontFamily: tema.fonte.textoSemi,
            },
          ]}
        >
          Ver filmografia
        </Text>
      </View>
    </Pressable>
  );
}

/** Tela 2 · Bilheteria (feed) e Modo Buscar (por nome ou com filtros). */
export default function BuscaScreen() {
  const { tema } = useTema();
  const { largura, ehDesktop, ehTelaLarga } = useResponsivo();
  const router = useRouter();

  // A apresentação mostra o feed; a busca aberta volta como estava no fim.
  const { aberta: apresentando } = useApresentacao();
  const [modoBusca, setModoBusca] = useState(false);
  const [termo, setTermo] = useState('');
  const [buscaFocada, setBuscaFocada] = useState(false);
  const [filtroTipo, setFiltroTipo] = useState<FiltroBusca>('all');
  const [generosSelecionados, setGenerosSelecionados] = useState<string[]>([]);
  const [melhoresAvaliados, setMelhoresAvaliados] = useState(false);
  const [periodoLancamento, setPeriodoLancamento] =
    useState<PeriodoLancamentoId>('qualquer');
  const [dataDeIso, setDataDeIso] = useState('');
  const [dataAteIso, setDataAteIso] = useState('');
  const [chaveResetDatas, setChaveResetDatas] = useState(0);
  const [modalGeneroAberto, setModalGeneroAberto] = useState(false);
  const [modalPeriodoAberto, setModalPeriodoAberto] = useState(false);
  const [buscaAtiva, setBuscaAtiva] = useState<BuscaAtiva | null>(null);

  const [resultadosAcumulados, setResultadosAcumulados] = useState<ItemBusca[]>([]);
  const [totalPaginasBusca, setTotalPaginasBusca] = useState(1);
  const [ultimaChaveAcumulada, setUltimaChaveAcumulada] = useState<string | null>(null);

  const [paginacaoFeed, setPaginacaoFeed] =
    useState<MapaPaginacaoFeed>(criarEstadoFeedInicial);

  const termoLimpo = termo.trim();
  const podeBuscarNome = termoBuscaValido(termoLimpo);

  const buscaNomeQuery = useBuscaPorNomeSubmetida(
    buscaAtiva?.tipo === 'nome' ? buscaAtiva.termo : null,
    buscaAtiva?.tipo === 'nome' ? buscaAtiva.page : 1,
  );

  const buscaFiltrosQuery = useBuscaComFiltros(
    buscaAtiva?.tipo === 'filtros'
      ? {
          filter: buscaAtiva.filter,
          generosIds: buscaAtiva.generosIds,
          melhoresAvaliados: buscaAtiva.melhoresAvaliados,
          dateFrom: buscaAtiva.dateFrom,
          dateTo: buscaAtiva.dateTo,
          page: buscaAtiva.page,
        }
      : null,
  );

  const consultaAtiva =
    buscaAtiva?.tipo === 'filtros' ? buscaFiltrosQuery : buscaNomeQuery;

  const lancamentosQuery = useLancamentosSemana('all');
  const vistosQuery = useVistosPorUltimo();
  const queroAssistir = useQueroAssistir();
  const acoesCard = useAcoesCardTitulo();
  const { estadoTitulos } = acoesCard;
  const sugestoes = useParaVoce(estadoTitulos.mapaEstados);
  // Sem os estados ainda, a faixa mostraria o que a pessoa já viu.
  const itensParaVoce = estadoTitulos.isLoading ? [] : sugestoes;

  const chaveBuscaAtiva = useMemo(() => {
    if (!buscaAtiva) return null;
    if (buscaAtiva.tipo === 'nome') {
      return `nome:${buscaAtiva.termo}:${buscaAtiva.page}`;
    }
    const generos = [...buscaAtiva.generosIds].sort().join(',');
    return `filtros:${buscaAtiva.filter}:${generos}:${buscaAtiva.melhoresAvaliados}:${buscaAtiva.dateFrom ?? ''}:${buscaAtiva.dateTo ?? ''}:${buscaAtiva.page}`;
  }, [buscaAtiva]);

  // Acumula resultados durante o render (padrão "ajustar estado ao mudar dados").
  const respostaAtiva = consultaAtiva.data;
  if (!buscaAtiva || !chaveBuscaAtiva) {
    if (ultimaChaveAcumulada !== null) {
      setUltimaChaveAcumulada(null);
    }
  } else if (respostaAtiva && ultimaChaveAcumulada !== chaveBuscaAtiva) {
    setUltimaChaveAcumulada(chaveBuscaAtiva);
    setTotalPaginasBusca(respostaAtiva.totalPages || 1);

    if (buscaAtiva.page === 1) {
      setResultadosAcumulados(respostaAtiva.results);
    } else {
      setResultadosAcumulados((anteriores) =>
        deduplicarItens(anteriores, respostaAtiva.results),
      );
    }
  }

  const colunas = ehTelaLarga ? 5 : ehDesktop ? 4 : largura > 480 ? 3 : 2;
  const gapGrade = ehDesktop ? 20 : 12;
  const larguraCarrossel = ehDesktop ? 156 : 120;

  const estiloTituloSecao = useMemo(
    () => [
      estilos.secaoTitulo,
      {
        fontSize: ehDesktop ? 22 : 18,
        color: tema.cor.texto,
        fontFamily: tema.fonte.titulo,
        fontWeight: tema.fonte.tituloPeso,
        textTransform: tema.fonte.tituloTransform,
        letterSpacing: tema.fonte.tituloEspacamento,
      },
    ],
    [ehDesktop, tema],
  );

  function submeterBuscaPorNome() {
    if (!podeBuscarNome) return;
    setUltimaChaveAcumulada(null);
    setResultadosAcumulados([]);
    setTotalPaginasBusca(1);
    setModoBusca(true);
    setBuscaAtiva({ tipo: 'nome', termo: termoLimpo, page: 1 });
  }

  function abrirModoFiltros() {
    setModoBusca(true);
  }

  function submeterBuscaComFiltros() {
    setUltimaChaveAcumulada(null);
    setResultadosAcumulados([]);
    setTotalPaginasBusca(1);
    setModoBusca(true);

    const intervalo =
      filtroTipo === 'person'
        ? { dateFrom: null, dateTo: null }
        : resolverIntervaloPeriodo(periodoLancamento, dataDeIso, dataAteIso);
    const rotuloPeriodo =
      filtroTipo === 'person'
        ? null
        : formatarRotuloPeriodo(periodoLancamento, dataDeIso, dataAteIso);

    setBuscaAtiva({
      tipo: 'filtros',
      filter: filtroTipo,
      generosIds: filtroTipo === 'person' ? [] : [...generosSelecionados],
      melhoresAvaliados: filtroTipo === 'person' ? false : melhoresAvaliados,
      dateFrom: intervalo.dateFrom,
      dateTo: intervalo.dateTo,
      rotuloPeriodo,
      page: 1,
    });
  }

  function limparPeriodo() {
    setPeriodoLancamento('qualquer');
    setDataDeIso('');
    setDataAteIso('');
    setChaveResetDatas((n) => n + 1);
  }

  function fecharResultadosBusca() {
    setUltimaChaveAcumulada(null);
    setBuscaAtiva(null);
    setResultadosAcumulados([]);
    setTotalPaginasBusca(1);
  }

  function voltarParaBilheteria() {
    fecharResultadosBusca();
    setTermo('');
    setModoBusca(false);
  }

  function carregarProximaPaginaBusca() {
    if (!buscaAtiva || consultaAtiva.isFetching) return;
    if (buscaAtiva.page >= totalPaginasBusca) return;
    setBuscaAtiva({ ...buscaAtiva, page: buscaAtiva.page + 1 });
  }

  function alternarGenero(id: string) {
    setGenerosSelecionados((atual) =>
      atual.includes(id) ? atual.filter((item) => item !== id) : [...atual, id],
    );
  }

  async function carregarMaisCategoria(categoria: CategoriaFeed) {
    const destaques = lancamentosQuery.data;
    if (!destaques) return;

    const estadoAtual = paginacaoFeed[categoria];
    if (estadoAtual.carregando || estadoAtual.esgotado) return;

    if (estadoAtual.buffer.length >= TAMANHO_LOTE_FEED) {
      const lote = estadoAtual.buffer.slice(0, TAMANHO_LOTE_FEED);
      const restanteBuffer = estadoAtual.buffer.slice(TAMANHO_LOTE_FEED);
      setPaginacaoFeed((prev) => ({
        ...prev,
        [categoria]: {
          ...prev[categoria],
          extras: [...prev[categoria].extras, ...lote],
          buffer: restanteBuffer,
          esgotado:
            restanteBuffer.length === 0 &&
            prev[categoria].proximaPaginaTmdb > prev[categoria].totalPaginas,
        },
      }));
      return;
    }

    setPaginacaoFeed((prev) => ({
      ...prev,
      [categoria]: { ...prev[categoria], carregando: true },
    }));

    try {
      const iniciais = destaques[categoria] ?? [];
      const chavesExistentes = new Set(
        [...iniciais, ...estadoAtual.extras, ...estadoAtual.buffer].map(
          (item) => `${item.kind}:${item.id}`,
        ),
      );

      let fila = [...estadoAtual.buffer];
      let pagina = estadoAtual.proximaPaginaTmdb;
      let totalPaginas = estadoAtual.totalPaginas;
      let tentativas = 0;

      while (fila.length < TAMANHO_LOTE_FEED && tentativas < 2) {
        const resposta = await buscarPaginaFeed(categoria, pagina);
        totalPaginas = resposta.totalPages || 1;

        for (const item of resposta.results) {
          const chave = `${item.kind}:${item.id}`;
          if (!chavesExistentes.has(chave)) {
            chavesExistentes.add(chave);
            fila.push(item);
          }
        }

        pagina += 1;
        tentativas += 1;

        if (pagina > totalPaginas) {
          break;
        }
      }

      const lote = fila.slice(0, TAMANHO_LOTE_FEED);
      const restanteBuffer = fila.slice(TAMANHO_LOTE_FEED);
      const esgotado = restanteBuffer.length === 0 && pagina > totalPaginas;

      setPaginacaoFeed((prev) => ({
        ...prev,
        [categoria]: {
          extras: [...prev[categoria].extras, ...lote],
          buffer: restanteBuffer,
          proximaPaginaTmdb: pagina,
          totalPaginas,
          carregando: false,
          esgotado,
        },
      }));
    } catch {
      setPaginacaoFeed((prev) => ({
        ...prev,
        [categoria]: { ...prev[categoria], carregando: false },
      }));
    }
  }

  function renderizarCartaoPessoa(item: ItemBusca, chavePrefixo = 'person') {
    return (
      <CartaoPessoaItem
        key={`${chavePrefixo}-${item.id}`}
        item={item}
        ehDesktop={ehDesktop}
        onPress={() => router.push(rotaParaItem(item))}
      />
    );
  }

  function renderizarGradePosteres(itens: ItemBusca[], chavePrefixo: string) {
    if (!ehDesktop && chavePrefixo === 'resultado') {
      return (
        <View style={estilos.listaResultadosMobile}>
          {itens.map((item) => {
            const subtitulo = formatarSubtituloBusca(item);
            const estadoUsuario = resolverEstadoTitulo(
              item.kind,
              item.id,
              estadoTitulos.mapaEstados,
            );
            const statusAssistido = Boolean(
              estadoUsuario && estadoUsuario !== 'Em Próximas atrações',
            );
            const temNotaTmdb =
              typeof item.tmdbVoteAverage === 'number' && item.tmdbVoteAverage > 0;
            const temNotaImdb =
              typeof item.imdbRating === 'number' && item.imdbRating > 0;
            const temNotaAssisteAi =
              typeof item.assisteAiRating === 'number' && item.assisteAiRating > 0;

            return (
              <Pressable
                key={`${chavePrefixo}-${item.kind}-${item.id}`}
                accessibilityRole="button"
                // O rótulo do botão substitui o dos filhos: o carimbo é dito aqui.
                accessibilityLabel={`${
                  subtitulo ? `${item.title}. ${subtitulo}. Abrir página` : item.title
                }${statusAssistido ? '. Visto' : ''}`}
                onPress={() => router.push(rotaParaItem(item))}
                style={({ pressed }) => [
                  estilos.ingressoResultadoMobile,
                  {
                    backgroundColor: tema.cor.cartao,
                    borderColor: tema.cor.borda,
                    borderRadius: tema.raio.cartao,
                    shadowColor: tema.extras.sombraCor,
                  },
                  pressed && estilos.cartaoPressionado,
                ]}
              >
                <View style={estilos.ingressoPosterMobile}>
                  {/* Do tamanho do pôster: a coluna cresce com o texto ao lado. */}
                  <View>
                    <Poster
                      caminho={item.posterOrProfilePath}
                      largura={52}
                      altura={78}
                      raio={8}
                      textoAlternativo={textoAlternativoItem(item)}
                    />
                    {statusAssistido ? (
                      <View style={estilos.carimboResultadoMobile} pointerEvents="none">
                        <CarimboVisto tamanho={36} />
                      </View>
                    ) : null}
                  </View>
                </View>

                <PicoteVertical tamanhoCorte={14} />

                <View style={estilos.ingressoCorpoMobile}>
                  <Text
                    numberOfLines={2}
                    style={[
                      estilos.gradeTitulo,
                      {
                        color: tema.cor.texto,
                        fontFamily: tema.fonte.textoNegrito,
                      },
                    ]}
                  >
                    {item.title}
                  </Text>
                  {subtitulo ? (
                    <Text
                      numberOfLines={1}
                      style={[
                        estilos.gradeSubtitulo,
                        {
                          color: tema.cor.textoSuave,
                          fontFamily: tema.fonte.texto,
                          fontVariant: ['tabular-nums'],
                        },
                      ]}
                    >
                      {subtitulo}
                    </Text>
                  ) : null}

                  {temNotaTmdb || temNotaImdb || temNotaAssisteAi ? (
                    <View style={estilos.notasMobileLinha}>
                      {temNotaTmdb ? (
                        <Text
                          style={[
                            estilos.notaCompactaMobile,
                            {
                              color: tema.cor.texto,
                              backgroundColor: tema.cor.superficie,
                              borderColor: tema.cor.borda,
                              fontFamily: tema.fonte.textoSemi,
                              fontVariant: ['tabular-nums'],
                            },
                          ]}
                        >
                          {`TMDB ${formatarNotaDecimal(item.tmdbVoteAverage ?? null)}`}
                        </Text>
                      ) : null}
                      {temNotaImdb ? (
                        <Text
                          style={[
                            estilos.notaCompactaMobile,
                            {
                              color: tema.cor.texto,
                              backgroundColor: tema.cor.superficie,
                              borderColor: tema.cor.borda,
                              fontFamily: tema.fonte.textoSemi,
                              fontVariant: ['tabular-nums'],
                            },
                          ]}
                        >
                          {`IMDb ${formatarNotaDecimal(item.imdbRating ?? null)}`}
                        </Text>
                      ) : null}
                      {temNotaAssisteAi ? (
                        <Text
                          style={[
                            estilos.notaCompactaMobile,
                            {
                              color: tema.cor.sobreDestaqueSuave,
                              backgroundColor: tema.cor.destaqueSuave,
                              borderColor: tema.cor.destaque,
                              fontFamily: tema.fonte.textoSemi,
                              fontVariant: ['tabular-nums'],
                            },
                          ]}
                        >
                          {`Assiste Aí ${formatarNotaDecimal(item.assisteAiRating ?? null)}`}
                        </Text>
                      ) : null}
                    </View>
                  ) : estadoUsuario ? (
                    <View style={estilos.linhaStatusResultado}>
                      {statusAssistido ? (
                        <IconeOlho cor={tema.cor.destaqueTexto} tamanho={14} />
                      ) : null}
                      <Text
                        numberOfLines={1}
                        style={[
                          estilos.gradeEstado,
                          {
                            color: tema.cor.destaqueTexto,
                            fontFamily: tema.fonte.textoSemi,
                            fontVariant: ['tabular-nums'],
                          },
                        ]}
                      >
                        {estadoUsuario}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      );
    }

    const linhas = agruparEmLinhas(itens, colunas);

    return (
      <View style={[estilos.grade, { gap: gapGrade }]}>
        {linhas.map((linha, indiceLinha) => {
          const espacosVazios = colunas - linha.length;

          return (
            <View
              key={`${chavePrefixo}-linha-${indiceLinha}`}
              style={[estilos.gradeLinha, { gap: gapGrade }]}
            >
              {linha.map((item) => {
                const subtitulo = formatarSubtituloBusca(item);
                const acoesItem =
                  item.kind === 'movie' || item.kind === 'tv'
                    ? acoesCard.construirAcoesCard({
                        mediaType: item.kind,
                        tmdbId: item.id,
                        title: item.title,
                        year: item.year,
                        posterPath: item.posterOrProfilePath,
                      })
                    : null;

                return (
                  <View
                    key={`${chavePrefixo}-${item.kind}-${item.id}`}
                    style={estilos.gradeItem}
                  >
                    <CardPoster
                      titulo={item.title}
                      subtitulo={subtitulo}
                      posterPath={item.posterOrProfilePath}
                      acoesCard={acoesItem}
                      notaTmdb={item.tmdbVoteAverage}
                      notaImdb={item.imdbRating}
                      notaAssisteAi={item.assisteAiRating}
                      accessibilityLabel={
                        subtitulo
                          ? `${item.title}. ${subtitulo}. Abrir página`
                          : item.title
                      }
                      onPress={() => router.push(rotaParaItem(item))}
                    />
                  </View>
                );
              })}

              {Array.from({ length: espacosVazios }, (_, indiceVazio) => (
                <View key={`vazio-${indiceVazio}`} style={estilos.gradeItem} />
              ))}
            </View>
          );
        })}
      </View>
    );
  }

  function renderizarCarrosselFeed(
    categoria: CategoriaFeed,
    tituloSecao: string,
    itensIniciais: ItemBusca[],
    chavePrefixo: string,
  ) {
    const estadoCat = paginacaoFeed[categoria];
    const itensCompletos = deduplicarItens(itensIniciais, estadoCat.extras);
    if (itensCompletos.length === 0) {
      return null;
    }

    const temMais =
      !estadoCat.esgotado &&
      (itensIniciais.length >= TAMANHO_LOTE_FEED || estadoCat.buffer.length > 0);

    if (categoria === 'pessoas') {
      return (
        <CarrosselHorizontal
          titulo={tituloSecao}
          estiloTitulo={estiloTituloSecao}
          gap={ehDesktop ? 16 : 12}
          onCarregarMais={() => {
            void carregarMaisCategoria('pessoas');
          }}
          carregandoMais={estadoCat.carregando}
          temMais={temMais}
          rotuloCarregarMais="Ver mais 10"
        >
          {itensCompletos.map((pessoa) => (
            <View key={`destaque-pessoa-${pessoa.id}`} style={estilos.destaquePessoaCard}>
              {renderizarCartaoPessoa(pessoa, 'destaque')}
            </View>
          ))}
        </CarrosselHorizontal>
      );
    }

    return (
      <ParteDaApresentacao parte="capa" ordem={2}>
        <CarrosselHorizontal
          titulo={tituloSecao}
          estiloTitulo={estiloTituloSecao}
          gap={ehDesktop ? 16 : 12}
          onCarregarMais={() => {
            void carregarMaisCategoria(categoria);
          }}
          carregandoMais={estadoCat.carregando}
          temMais={temMais}
          rotuloCarregarMais="Ver mais 10"
        >
          {itensCompletos.map((item) => {
            const tipoRotulo = item.kind === 'tv' ? 'Série' : 'Filme';
            const subtituloCurto = item.year
              ? `${tipoRotulo} · ${item.year}`
              : tipoRotulo;
            const acoesItem =
              item.kind === 'movie' || item.kind === 'tv'
                ? acoesCard.construirAcoesCard({
                    mediaType: item.kind,
                    tmdbId: item.id,
                    title: item.title,
                    year: item.year,
                    posterPath: item.posterOrProfilePath,
                  })
                : null;

            return (
              <View
                key={`${chavePrefixo}-${item.kind}-${item.id}`}
                style={{ width: larguraCarrossel, alignSelf: 'stretch' }}
              >
                <CardPoster
                  titulo={item.title}
                  subtitulo={subtituloCurto}
                  posterPath={item.posterOrProfilePath}
                  acoesCard={acoesItem}
                  notaTmdb={item.tmdbVoteAverage}
                  notaImdb={item.imdbRating}
                  notaAssisteAi={item.assisteAiRating}
                  accessibilityLabel={`${item.title}. ${subtituloCurto}. Abrir página`}
                  onPress={() => router.push(rotaParaItem(item))}
                />
              </View>
            );
          })}
        </CarrosselHorizontal>
      </ParteDaApresentacao>
    );
  }

  function renderizarLancamentosSemana() {
    if (lancamentosQuery.isLoading) {
      return (
        <View style={estilos.lancamentosCarregando}>
          <ActivityIndicator size="small" color={tema.cor.destaque} />
          <Text
            style={[
              estilos.mensagemSuave,
              {
                color: tema.cor.textoSuave,
                fontFamily: tema.fonte.texto,
              },
            ]}
          >
            Carregando destaques da semana...
          </Text>
        </View>
      );
    }

    const destaques = lancamentosQuery.data;
    if (!destaques) {
      return null;
    }

    return (
      <>
        {renderizarCarrosselFeed(
          'pessoas',
          'Pessoas em destaque',
          destaques.pessoas ?? [],
          'pessoas',
        )}
        {renderizarCarrosselFeed(
          'filmes',
          'Lançamentos de filmes',
          destaques.filmes,
          'filmes',
        )}
        {renderizarCarrosselFeed(
          'series',
          'Lançamentos de séries',
          destaques.series,
          'series',
        )}
        {renderizarCarrosselFeed(
          'maisBemAvaliados',
          'Mais bem avaliados da semana',
          destaques.maisBemAvaliados,
          'top-semana',
        )}
      </>
    );
  }

  function renderizarFeedBilheteria() {
    const itensVistos = vistosQuery.data ?? [];
    const itensProximasAtracoes: ItemBusca[] = queroAssistir.itens
      .slice(0, 3)
      .map((item) => ({
        kind: item.mediaType,
        id: item.tmdbId,
        title: item.title,
        year: item.year,
        posterOrProfilePath: item.posterPath,
        genresOrKnownFor: [],
      }));

    return (
      <RolagemDaApresentacao
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={estilos.listaConteudo}
      >
        <ChamadaReprise />
        {MOSTRAR_FAIXA_EM_CARTAZ ? <FaixaEmCartaz /> : null}
        {renderizarLancamentosSemana()}

        {vistosQuery.isLoading || vistosQuery.isError || itensVistos.length === 0 ? (
          <View style={estilos.blocoSecao}>
            <View style={estilos.cabecalhoVistos}>
              <Text style={estiloTituloSecao}>Vistos por último</Text>
            </View>

            {vistosQuery.isLoading ? (
              <View style={estilos.estadoCentral}>
                <ActivityIndicator size="small" color={tema.cor.destaque} />
                <Text
                  style={[
                    estilos.mensagemSuave,
                    {
                      color: tema.cor.textoSuave,
                      fontFamily: tema.fonte.texto,
                    },
                  ]}
                >
                  Carregando histórico...
                </Text>
              </View>
            ) : vistosQuery.isError ? (
              <View style={estilos.estadoCentral}>
                <Text
                  style={[
                    estilos.mensagemSuave,
                    {
                      color: tema.cor.textoSuave,
                      fontFamily: tema.fonte.texto,
                    },
                  ]}
                >
                  Não foi possível carregar os vistos por último.
                </Text>
                <Botao
                  titulo="Tentar novamente"
                  variante="secundario"
                  onPress={() => {
                    void vistosQuery.refetch();
                  }}
                />
              </View>
            ) : (
              <Text
                style={[
                  estilos.mensagemSuave,
                  {
                    color: tema.cor.textoSuave,
                    fontFamily: tema.fonte.texto,
                  },
                ]}
              >
                Os títulos que você abrir aparecerão aqui.
              </Text>
            )}
          </View>
        ) : (
          <ParteDaApresentacao parte="capa" ordem={1}>
            <CarrosselHorizontal
              titulo="Vistos por último"
              subtitulo="Os títulos que você abriu, do mais recente para o mais antigo. Guarda até 20."
              estiloTitulo={estiloTituloSecao}
              gap={ehDesktop ? 16 : 12}
            >
              {itensVistos.map((item) => {
                const tipoRotulo = item.kind === 'tv' ? 'Série' : 'Filme';
                const subtituloCurto = item.year
                  ? `${tipoRotulo} · ${item.year}`
                  : tipoRotulo;
                const acoesItem =
                  item.kind === 'movie' || item.kind === 'tv'
                    ? acoesCard.construirAcoesCard({
                        mediaType: item.kind,
                        tmdbId: item.id,
                        title: item.title,
                        year: item.year,
                        posterPath: item.posterOrProfilePath,
                      })
                    : null;

                return (
                  <View
                    key={`visto-${item.kind}-${item.id}`}
                    style={{ width: larguraCarrossel, alignSelf: 'stretch' }}
                  >
                    <CardPoster
                      titulo={item.title}
                      subtitulo={subtituloCurto}
                      posterPath={item.posterOrProfilePath}
                      acoesCard={acoesItem}
                      notaTmdb={item.tmdbVoteAverage}
                      notaImdb={item.imdbRating}
                      notaAssisteAi={item.assisteAiRating}
                      accessibilityLabel={`${item.title}. ${subtituloCurto}. Abrir página`}
                      onPress={() => router.push(rotaParaItem(item))}
                    />
                  </View>
                );
              })}
            </CarrosselHorizontal>
          </ParteDaApresentacao>
        )}

        {itensParaVoce.length > 0 ? (
          <ParteDaApresentacao parte="capa" ordem={0}>
            <CarrosselHorizontal
              titulo="Para você"
              subtitulo="Sugestões dos seus gêneros favoritos, sem o que você já viu ou quer ver."
              estiloTitulo={estiloTituloSecao}
              gap={ehDesktop ? 16 : 12}
            >
              {itensParaVoce.map((item) => {
                const tipoRotulo = item.kind === 'tv' ? 'Série' : 'Filme';
                const subtituloCurto = item.year
                  ? `${tipoRotulo} · ${item.year}`
                  : tipoRotulo;
                const acoesItem =
                  item.kind === 'movie' || item.kind === 'tv'
                    ? acoesCard.construirAcoesCard({
                        mediaType: item.kind,
                        tmdbId: item.id,
                        title: item.title,
                        year: item.year,
                        posterPath: item.posterOrProfilePath,
                      })
                    : null;

                return (
                  <View
                    key={`para-voce-${item.kind}-${item.id}`}
                    style={{ width: larguraCarrossel, alignSelf: 'stretch' }}
                  >
                    <CardPoster
                      titulo={item.title}
                      subtitulo={subtituloCurto}
                      posterPath={item.posterOrProfilePath}
                      acoesCard={acoesItem}
                      notaTmdb={item.tmdbVoteAverage}
                      notaImdb={item.imdbRating}
                      notaAssisteAi={item.assisteAiRating}
                      accessibilityLabel={`${item.title}. ${subtituloCurto}. Abrir página`}
                      onPress={() => router.push(rotaParaItem(item))}
                    />
                  </View>
                );
              })}
            </CarrosselHorizontal>
          </ParteDaApresentacao>
        ) : null}

        {itensProximasAtracoes.length > 0 ? (
          <View style={estilos.blocoSecao}>
            <View style={estilos.cabecalhoComLink}>
              <Text style={estiloTituloSecao}>Próximas atrações</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Ver a Programação"
                onPress={() => router.push('/listas')}
                style={({ pressed }) => [
                  estilos.linkDireita,
                  pressed && estilos.cartaoPressionado,
                ]}
              >
                <Text
                  style={[
                    estilos.textoLinkDireita,
                    { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoSemi },
                  ]}
                >
                  Ver a Programação
                </Text>
              </Pressable>
            </View>
            {renderizarGradePosteres(itensProximasAtracoes, 'proximas')}
          </View>
        ) : null}
      </RolagemDaApresentacao>
    );
  }

  function renderizarResultadosModoBusca() {
    if (!buscaAtiva) {
      return null;
    }

    const tituloResultado =
      buscaAtiva.tipo === 'filtros'
        ? construirResumoFiltrosBusca(
            buscaAtiva.filter,
            buscaAtiva.generosIds,
            buscaAtiva.melhoresAvaliados,
            buscaAtiva.rotuloPeriodo,
          )
        : `Resultados para “${buscaAtiva.termo}”`;

    const carregandoInicial =
      buscaAtiva.page === 1 &&
      (consultaAtiva.isLoading || consultaAtiva.isPending) &&
      resultadosAcumulados.length === 0;

    const pessoas = resultadosAcumulados.filter((item) => item.kind === 'person');
    const titulos = resultadosAcumulados.filter((item) => item.kind !== 'person');
    const temProximaPagina = buscaAtiva.page < totalPaginasBusca;

    return (
      <View style={[estilos.secaoResultadoBusca, { borderTopColor: tema.cor.borda }]}>
        <View style={estilos.cabecalhoResultadoBusca}>
          <View style={estilos.cabecalhoResultadoTextos}>
            <Text
              style={[
                estilos.labelResultado,
                { color: tema.cor.textoSuave, fontFamily: tema.fonte.textoSemi },
              ]}
            >
              RESULTADO DA BUSCA
            </Text>
            <Text style={estiloTituloSecao}>{tituloResultado}</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fechar busca"
            onPress={fecharResultadosBusca}
            style={({ pressed }) => [
              estilos.botaoFecharBusca,
              {
                backgroundColor: tema.cor.superficie,
                borderColor: tema.cor.borda,
                borderRadius: tema.raio.botao,
              },
              pressed && estilos.cartaoPressionado,
            ]}
          >
            <IconeLimpar cor={tema.cor.texto} tamanho={15} />
            <Text
              style={[
                estilos.textoBotaoFechar,
                { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
              ]}
            >
              Fechar busca
            </Text>
          </Pressable>
        </View>

        {carregandoInicial ? (
          <View style={estilos.estadoCentral}>
            <ActivityIndicator size="small" color={tema.cor.destaque} />
            <Text
              style={[
                estilos.mensagemSuave,
                { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
              ]}
            >
              Buscando...
            </Text>
          </View>
        ) : consultaAtiva.isError && resultadosAcumulados.length === 0 ? (
          <View style={estilos.estadoCentral}>
            <Text
              style={[
                estilos.mensagemErro,
                { color: tema.cor.texto, fontFamily: tema.fonte.texto },
              ]}
            >
              Não foi possível buscar agora
            </Text>
            <Botao
              titulo="Tentar novamente"
              onPress={() => {
                void consultaAtiva.refetch();
              }}
            />
          </View>
        ) : resultadosAcumulados.length === 0 ? (
          <View style={estilos.estadoCentral}>
            <Text
              style={[
                estilos.mensagemSuave,
                { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
              ]}
            >
              {buscaAtiva.tipo === 'filtros'
                ? 'Nenhum título com esses filtros. Tente outro gênero ou o tipo Tudo.'
                : 'Nenhum resultado encontrado'}
            </Text>
          </View>
        ) : (
          <View style={estilos.resultadosListaContainer}>
            {pessoas.length > 0 ? (
              <View style={estilos.blocoSecao}>
                <Text style={estiloTituloSecao}>Pessoas</Text>
                <View style={estilos.listaPessoas}>
                  {pessoas.map((pessoa) => renderizarCartaoPessoa(pessoa, 'resultado'))}
                </View>
              </View>
            ) : null}

            {titulos.length > 0 ? (
              <View style={estilos.blocoSecao}>
                {pessoas.length > 0 ? (
                  <Text style={estiloTituloSecao}>Filmes e séries</Text>
                ) : null}
                {renderizarGradePosteres(titulos, 'resultado')}
              </View>
            ) : null}

            {temProximaPagina ? (
              <View style={estilos.caixaCarregarMais}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Carregar mais resultados"
                  accessibilityState={{
                    disabled: consultaAtiva.isFetching,
                    busy: consultaAtiva.isFetching,
                  }}
                  disabled={consultaAtiva.isFetching}
                  onPress={carregarProximaPaginaBusca}
                  style={({ pressed }) => [
                    estilos.botaoCarregarMaisLista,
                    {
                      backgroundColor: tema.cor.superficie,
                      borderColor: tema.cor.borda,
                      borderRadius: tema.raio.botao,
                    },
                    pressed && !consultaAtiva.isFetching && estilos.cartaoPressionado,
                  ]}
                >
                  {consultaAtiva.isFetching ? (
                    <ActivityIndicator size="small" color={tema.cor.destaque} />
                  ) : (
                    <IconeMais cor={tema.cor.destaqueTexto} />
                  )}
                  <Text
                    style={[
                      estilos.textoBotaoCarregarMais,
                      { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                    ]}
                  >
                    {consultaAtiva.isFetching ? 'Carregando...' : 'Carregar mais'}
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        )}
      </View>
    );
  }

  function renderizarModoBusca() {
    const filtrosDesabilitados = filtroTipo === 'person';
    const rotuloGenero = formatarRotuloGenerosSelecionados(generosSelecionados);

    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={estilos.listaConteudo}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar para Bilheteria"
          onPress={voltarParaBilheteria}
          style={({ pressed }) => [
            estilos.botaoVoltarBilheteria,
            {
              backgroundColor: tema.cor.superficie,
              borderColor: tema.cor.borda,
              borderRadius: tema.raio.botao,
            },
            pressed && estilos.cartaoPressionado,
          ]}
        >
          <IconeVoltar cor={tema.cor.texto} />
          <Text
            style={[
              estilos.textoVoltarBilheteria,
              { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
            ]}
          >
            Bilheteria
          </Text>
        </Pressable>

        <View style={estilos.cabecalhoPagina}>
          <Text
            style={[
              estilos.titulo,
              {
                fontSize: ehDesktop ? 40 : 30,
                color: tema.cor.texto,
                fontFamily: tema.fonte.titulo,
                fontWeight: tema.fonte.tituloPeso,
                textTransform: tema.fonte.tituloTransform,
                letterSpacing: tema.fonte.tituloEspacamento,
              },
            ]}
          >
            Buscar
          </Text>
          <Text
            style={[
              estilos.subtituloPagina,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            Procure pelo nome ou monte uma busca com filtros.
          </Text>
        </View>

        <View style={estilos.linhaBuscaNome}>
          <View
            testID="campo-busca"
            style={[
              estilos.campoBusca,
              estilos.campoBuscaFlex,
              {
                minHeight: ehDesktop ? 56 : 50,
                backgroundColor: tema.cor.superficie,
                borderColor: buscaFocada ? tema.cor.destaque : tema.cor.borda,
                borderWidth: buscaFocada ? 2 : 1,
                borderRadius: tema.raio.botao,
                shadowColor: tema.extras.sombraCor,
              },
              estiloSombraWeb(tema.extras.sombraCss),
            ]}
          >
            <IconeLupa cor={buscaFocada ? tema.cor.destaqueTexto : tema.cor.texto} />
            <TextInput
              value={termo}
              onChangeText={setTermo}
              onFocus={() => setBuscaFocada(true)}
              onBlur={() => setBuscaFocada(false)}
              onSubmitEditing={submeterBuscaPorNome}
              placeholder="Nome do filme, série ou pessoa"
              placeholderTextColor={tema.cor.textoSuave}
              accessibilityLabel="Buscar filmes, séries e pessoas"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              style={[
                estilos.entradaBusca,
                Platform.OS === 'web'
                  ? ({ outlineWidth: 0, outlineStyle: 'none' } as unknown as TextStyle)
                  : undefined,
                {
                  fontSize: ehDesktop ? 17 : 16,
                  color: tema.cor.texto,
                  fontFamily: tema.fonte.texto,
                },
              ]}
            />
            {termo.length > 0 ? (
              <Pressable
                testID="botao-limpar-busca"
                accessibilityRole="button"
                accessibilityLabel="Limpar busca"
                hitSlop={6}
                onPress={() => setTermo('')}
                style={({ pressed }) => [
                  estilos.botaoLimpar,
                  { backgroundColor: tema.cor.rebaixada },
                  pressed && estilos.cartaoPressionado,
                ]}
              >
                <IconeLimpar cor={tema.cor.texto} />
              </Pressable>
            ) : null}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Buscar por nome"
            accessibilityState={{ disabled: !podeBuscarNome }}
            disabled={!podeBuscarNome}
            onPress={submeterBuscaPorNome}
            style={({ pressed }) => [
              estilos.botaoBuscarPrimario,
              {
                minHeight: ehDesktop ? 56 : 50,
                backgroundColor: podeBuscarNome ? tema.cor.destaque : tema.cor.rebaixada,
                borderRadius: tema.raio.botao,
                opacity: podeBuscarNome ? 1 : 0.65,
              },
              pressed && podeBuscarNome && estilos.cartaoPressionado,
            ]}
          >
            <Text
              style={[
                estilos.textoBotaoBuscarPrimario,
                {
                  color: podeBuscarNome ? tema.cor.sobreDestaque : tema.cor.textoSuave,
                  fontFamily: tema.fonte.textoSemi,
                },
              ]}
            >
              Buscar
            </Text>
          </Pressable>
        </View>

        <View
          testID="cartao-busca-filtros"
          style={[
            estilos.cartaoFiltros,
            {
              backgroundColor: tema.cor.superficie,
              borderColor: tema.cor.borda,
              borderRadius: tema.raio.cartao,
              shadowColor: tema.extras.sombraCor,
            },
            estiloSombraWeb(tema.extras.sombraRepousoCss),
          ]}
        >
          <Text
            style={[
              estilos.tituloFiltros,
              { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
            ]}
          >
            Busca com filtros
          </Text>

          <View style={estilos.linhaControlesFiltros}>
            <View
              style={[
                estilos.segmentadoTipo,
                {
                  borderColor: tema.cor.borda,
                  backgroundColor: tema.cor.fundo,
                  borderRadius: tema.raio.botao,
                },
              ]}
            >
              {FILTROS.map((opcao) => {
                const ativo = filtroTipo === opcao.id;
                return (
                  <Pressable
                    key={opcao.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: ativo }}
                    onPress={() => setFiltroTipo(opcao.id)}
                    style={[
                      estilos.chipSegmentado,
                      {
                        borderRadius: tema.raio.botao,
                        backgroundColor: ativo ? tema.cor.destaqueSuave : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        estilos.chipSegmentadoTexto,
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

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Selecionar gênero: ${rotuloGenero}`}
              accessibilityState={{ disabled: filtrosDesabilitados }}
              disabled={filtrosDesabilitados}
              onPress={() => setModalGeneroAberto(true)}
              style={({ pressed }) => [
                estilos.botaoGeneroDropdown,
                {
                  backgroundColor: tema.cor.fundo,
                  borderColor: tema.cor.borda,
                  borderRadius: tema.raio.botao,
                  opacity: filtrosDesabilitados ? 0.45 : 1,
                },
                pressed && !filtrosDesabilitados && estilos.cartaoPressionado,
              ]}
            >
              <Text
                style={[
                  estilos.rotuloGeneroPrefixo,
                  { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                ]}
              >
                Gênero
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  estilos.rotuloGeneroValor,
                  { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
                ]}
              >
                {rotuloGenero}
              </Text>
              <Text style={{ color: tema.cor.textoSuave, fontSize: 12 }}>▾</Text>
            </Pressable>

            {(() => {
              const rotuloPeriodo = formatarRotuloPeriodo(
                periodoLancamento,
                dataDeIso,
                dataAteIso,
              );
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Selecionar período: ${rotuloPeriodo}`}
                  accessibilityState={{ disabled: filtrosDesabilitados }}
                  disabled={filtrosDesabilitados}
                  onPress={() => setModalPeriodoAberto(true)}
                  style={({ pressed }) => [
                    estilos.botaoGeneroDropdown,
                    {
                      backgroundColor: tema.cor.fundo,
                      borderColor: tema.cor.borda,
                      borderRadius: tema.raio.botao,
                      opacity: filtrosDesabilitados ? 0.45 : 1,
                    },
                    pressed && !filtrosDesabilitados && estilos.cartaoPressionado,
                  ]}
                >
                  <Text
                    style={[
                      estilos.rotuloGeneroPrefixo,
                      { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                    ]}
                  >
                    Período
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[
                      estilos.rotuloGeneroValor,
                      { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
                    ]}
                  >
                    {rotuloPeriodo}
                  </Text>
                  <Text style={{ color: tema.cor.textoSuave, fontSize: 12 }}>▾</Text>
                </Pressable>
              );
            })()}

            <View
              style={[
                estilos.grupoSwitchAvaliados,
                { opacity: filtrosDesabilitados ? 0.45 : 1 },
              ]}
            >
              <Switch
                accessibilityLabel="Melhores avaliados"
                disabled={filtrosDesabilitados}
                value={melhoresAvaliados}
                onValueChange={setMelhoresAvaliados}
                trackColor={{
                  false: tema.cor.rebaixada,
                  true: tema.cor.destaque,
                }}
                thumbColor={tema.cor.superficie}
              />
              <Text
                style={[
                  estilos.rotuloSwitch,
                  { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                Melhores avaliados
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Buscar com filtros"
              onPress={submeterBuscaComFiltros}
              style={({ pressed }) => [
                estilos.botaoBuscarFiltros,
                {
                  backgroundColor: tema.cor.destaque,
                  borderRadius: tema.raio.botao,
                },
                pressed && estilos.cartaoPressionado,
              ]}
            >
              <IconeLupa cor={tema.cor.sobreDestaque} />
              <Text
                style={[
                  estilos.textoBotaoBuscarPrimario,
                  { color: tema.cor.sobreDestaque, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                Buscar
              </Text>
            </Pressable>
          </View>

          {(() => {
            const tagsGeneros = filtrosDesabilitados
              ? []
              : obterGenerosSelecionados(generosSelecionados);
            const rotuloPeriodo = formatarRotuloPeriodo(
              periodoLancamento,
              dataDeIso,
              dataAteIso,
            );
            const intervaloPeriodo = resolverIntervaloPeriodo(
              periodoLancamento,
              dataDeIso,
              dataAteIso,
            );
            const temPeriodoAtivo =
              !filtrosDesabilitados &&
              periodoLancamento !== 'qualquer' &&
              (periodoLancamento !== 'personalizado' ||
                intervaloPeriodo.dateFrom !== null ||
                intervaloPeriodo.dateTo !== null);

            if (tagsGeneros.length === 0 && !temPeriodoAtivo) {
              return null;
            }

            return (
              <View style={estilos.linhaTagsFiltros}>
                {tagsGeneros.map((genero) => (
                  <Pressable
                    key={genero.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Remover gênero ${genero.nome}`}
                    onPress={() => alternarGenero(genero.id)}
                    style={({ pressed }) => [
                      estilos.tagFiltroSelecionado,
                      {
                        backgroundColor: tema.cor.destaqueSuave,
                        borderColor: tema.cor.destaque,
                        borderRadius: tema.raio.botao,
                      },
                      pressed && estilos.cartaoPressionado,
                    ]}
                  >
                    <Text
                      style={[
                        estilos.textoTagFiltro,
                        {
                          color: tema.cor.sobreDestaqueSuave,
                          fontFamily: tema.fonte.textoSemi,
                        },
                      ]}
                    >
                      {genero.nome}
                    </Text>
                    <IconeLimpar cor={tema.cor.sobreDestaqueSuave} tamanho={12} />
                  </Pressable>
                ))}

                {temPeriodoAtivo ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Remover período"
                    onPress={limparPeriodo}
                    style={({ pressed }) => [
                      estilos.tagFiltroSelecionado,
                      {
                        backgroundColor: tema.cor.destaqueSuave,
                        borderColor: tema.cor.destaque,
                        borderRadius: tema.raio.botao,
                      },
                      pressed && estilos.cartaoPressionado,
                    ]}
                  >
                    <Text
                      style={[
                        estilos.textoTagFiltro,
                        {
                          color: tema.cor.sobreDestaqueSuave,
                          fontFamily: tema.fonte.textoSemi,
                        },
                      ]}
                    >
                      {rotuloPeriodo}
                    </Text>
                    <IconeLimpar cor={tema.cor.sobreDestaqueSuave} tamanho={12} />
                  </Pressable>
                ) : null}
              </View>
            );
          })()}

          <Text
            style={[
              estilos.ajudaFiltros,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            Escolha o tipo, os gêneros (pode marcar mais de um), o período e se quer os
            melhores avaliados. Depois toque em Buscar.
          </Text>
        </View>

        {renderizarResultadosModoBusca()}
      </ScrollView>
    );
  }

  return (
    <SafeAreaView
      edges={['top']}
      style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
    >
      <View
        style={[
          estilos.container,
          {
            paddingHorizontal: ehDesktop ? 48 : 16,
            paddingTop: ehDesktop ? 32 : 18,
            gap: ehDesktop ? 22 : 16,
          },
        ]}
      >
        {modoBusca && !apresentando ? (
          renderizarModoBusca()
        ) : (
          <>
            <View style={estilos.cabecalhoPagina}>
              <Text
                style={[
                  estilos.titulo,
                  {
                    fontSize: ehDesktop ? 40 : 30,
                    color: tema.cor.texto,
                    fontFamily: tema.fonte.titulo,
                    fontWeight: tema.fonte.tituloPeso,
                    textTransform: tema.fonte.tituloTransform,
                    letterSpacing: tema.fonte.tituloEspacamento,
                  },
                ]}
              >
                Bilheteria
              </Text>
              <Text
                style={[
                  estilos.subtituloPagina,
                  { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                ]}
              >
                Busque filmes, séries e pessoas.
              </Text>
            </View>

            <ParteDaApresentacao parte="busca">
              <View style={estilos.linhaBuscaTopoFeed}>
                <View
                  testID="campo-busca"
                  style={[
                    estilos.campoBusca,
                    estilos.campoBuscaFlex,
                    {
                      minHeight: ehDesktop ? 56 : 50,
                      backgroundColor: tema.cor.superficie,
                      borderColor: buscaFocada ? tema.cor.destaque : tema.cor.textoSuave,
                      borderWidth: buscaFocada ? 2 : 1,
                      borderRadius: tema.raio.botao,
                      shadowColor: tema.extras.sombraCor,
                    },
                    estiloSombraWeb(tema.extras.sombraCss),
                  ]}
                >
                  <IconeLupa
                    cor={buscaFocada ? tema.cor.destaqueTexto : tema.cor.texto}
                  />
                  <TextInput
                    value={termo}
                    onChangeText={setTermo}
                    onFocus={() => setBuscaFocada(true)}
                    onBlur={() => setBuscaFocada(false)}
                    onSubmitEditing={submeterBuscaPorNome}
                    placeholder="Nome do filme, série ou pessoa"
                    placeholderTextColor={tema.cor.textoSuave}
                    accessibilityLabel="Buscar filmes, séries e pessoas"
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="search"
                    style={[
                      estilos.entradaBusca,
                      Platform.OS === 'web'
                        ? ({
                            outlineWidth: 0,
                            outlineStyle: 'none',
                          } as unknown as TextStyle)
                        : undefined,
                      {
                        fontSize: ehDesktop ? 17 : 16,
                        color: tema.cor.texto,
                        fontFamily: tema.fonte.texto,
                      },
                    ]}
                  />
                  {termo.length > 0 ? (
                    <Pressable
                      testID="botao-limpar-busca"
                      accessibilityRole="button"
                      accessibilityLabel="Limpar busca"
                      hitSlop={6}
                      onPress={() => setTermo('')}
                      style={({ pressed }) => [
                        estilos.botaoLimpar,
                        { backgroundColor: tema.cor.rebaixada },
                        pressed && estilos.cartaoPressionado,
                      ]}
                    >
                      <IconeLimpar cor={tema.cor.texto} />
                    </Pressable>
                  ) : null}
                </View>

                <View style={estilos.acoesBuscaFeed}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Buscar"
                    accessibilityState={{ disabled: !podeBuscarNome }}
                    disabled={!podeBuscarNome}
                    onPress={submeterBuscaPorNome}
                    style={({ pressed }) => [
                      estilos.botaoBuscarPrimario,
                      {
                        minHeight: ehDesktop ? 56 : 50,
                        backgroundColor: podeBuscarNome
                          ? tema.cor.destaque
                          : tema.cor.rebaixada,
                        borderRadius: tema.raio.botao,
                        opacity: podeBuscarNome ? 1 : 0.65,
                      },
                      pressed && podeBuscarNome && estilos.cartaoPressionado,
                    ]}
                  >
                    <Text
                      style={[
                        estilos.textoBotaoBuscarPrimario,
                        {
                          color: podeBuscarNome
                            ? tema.cor.sobreDestaque
                            : tema.cor.textoSuave,
                          fontFamily: tema.fonte.textoSemi,
                        },
                      ]}
                    >
                      Buscar
                    </Text>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Busca com filtros"
                    onPress={abrirModoFiltros}
                    style={({ pressed }) => [
                      estilos.botaoBuscaComFiltrosLink,
                      {
                        minHeight: ehDesktop ? 56 : 50,
                        backgroundColor: tema.cor.superficie,
                        borderColor: tema.cor.borda,
                        borderRadius: tema.raio.botao,
                      },
                      pressed && estilos.cartaoPressionado,
                    ]}
                  >
                    <Text
                      style={[
                        estilos.textoBuscaComFiltrosLink,
                        {
                          color: tema.cor.destaqueTexto,
                          fontFamily: tema.fonte.textoSemi,
                        },
                      ]}
                    >
                      Busca com filtros
                    </Text>
                  </Pressable>
                </View>
              </View>
            </ParteDaApresentacao>

            <View style={estilos.corpo}>{renderizarFeedBilheteria()}</View>
          </>
        )}
      </View>

      <Modal
        visible={modalGeneroAberto}
        transparent
        animationType="fade"
        onRequestClose={() => setModalGeneroAberto(false)}
      >
        <View style={estilos.modalFundo}>
          <View
            style={[
              estilos.modalCartao,
              {
                backgroundColor: tema.cor.superficie,
                borderColor: tema.cor.borda,
                borderRadius: tema.raio.cartao,
              },
            ]}
          >
            <View style={estilos.modalCabecalho}>
              <Text
                style={[
                  estilos.modalTitulo,
                  { color: tema.cor.texto, fontFamily: tema.fonte.titulo },
                ]}
              >
                Escolher gêneros
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Fechar gêneros"
                onPress={() => setModalGeneroAberto(false)}
                style={estilos.botaoFecharModal}
              >
                <IconeLimpar cor={tema.cor.texto} tamanho={18} />
              </Pressable>
            </View>

            <ScrollView style={estilos.modalListaGeneros}>
              <View style={estilos.gradeGenerosModal}>
                {GENEROS_UNIFICADOS.map((genero) => {
                  const marcado = generosSelecionados.includes(genero.id);
                  return (
                    <Pressable
                      key={genero.id}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: marcado }}
                      onPress={() => alternarGenero(genero.id)}
                      style={[
                        estilos.itemGeneroModal,
                        {
                          backgroundColor: marcado
                            ? tema.cor.destaqueSuave
                            : tema.cor.fundo,
                          borderColor: marcado ? tema.cor.destaque : tema.cor.borda,
                          borderRadius: tema.raio.pequeno,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          estilos.textoItemGenero,
                          {
                            color: marcado ? tema.cor.sobreDestaqueSuave : tema.cor.texto,
                            fontFamily: marcado
                              ? tema.fonte.textoNegrito
                              : tema.fonte.texto,
                          },
                        ]}
                      >
                        {marcado ? `✓ ${genero.nome}` : genero.nome}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>

            <View style={estilos.modalRodape}>
              <Botao
                titulo="Limpar"
                variante="secundario"
                onPress={() => setGenerosSelecionados([])}
              />
              <Botao titulo="Aplicar" onPress={() => setModalGeneroAberto(false)} />
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={modalPeriodoAberto}
        transparent
        animationType="fade"
        onRequestClose={() => setModalPeriodoAberto(false)}
      >
        <View style={estilos.modalFundo}>
          <View
            style={[
              estilos.modalCartao,
              {
                backgroundColor: tema.cor.superficie,
                borderColor: tema.cor.borda,
                borderRadius: tema.raio.cartao,
              },
            ]}
          >
            <View style={estilos.modalCabecalho}>
              <Text
                style={[
                  estilos.modalTitulo,
                  { color: tema.cor.texto, fontFamily: tema.fonte.titulo },
                ]}
              >
                Escolher período
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Fechar período"
                onPress={() => setModalPeriodoAberto(false)}
                style={estilos.botaoFecharModal}
              >
                <IconeLimpar cor={tema.cor.texto} tamanho={18} />
              </Pressable>
            </View>

            <ScrollView style={estilos.modalListaGeneros}>
              <View style={estilos.gradeGenerosModal}>
                {PERIODOS_LANCAMENTO.map((opcao) => {
                  const marcado = periodoLancamento === opcao.id;
                  return (
                    <Pressable
                      key={opcao.id}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: marcado }}
                      onPress={() => setPeriodoLancamento(opcao.id)}
                      style={[
                        estilos.itemGeneroModal,
                        {
                          backgroundColor: marcado
                            ? tema.cor.destaqueSuave
                            : tema.cor.fundo,
                          borderColor: marcado ? tema.cor.destaque : tema.cor.borda,
                          borderRadius: tema.raio.pequeno,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          estilos.textoItemGenero,
                          {
                            color: marcado ? tema.cor.sobreDestaqueSuave : tema.cor.texto,
                            fontFamily: marcado
                              ? tema.fonte.textoNegrito
                              : tema.fonte.texto,
                          },
                        ]}
                      >
                        {opcao.rotulo}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {periodoLancamento === 'personalizado' ? (
                <View style={estilos.camposDatasPersonalizadas}>
                  <View style={estilos.campoDataItem}>
                    <Text
                      style={[
                        estilos.rotuloDataCampo,
                        { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                      ]}
                    >
                      De
                    </Text>
                    <CampoDataBr
                      key={`de-${chaveResetDatas}`}
                      valorIso={dataDeIso}
                      aoMudarIso={setDataDeIso}
                      aoMudarTextoInvalido={(texto) => {
                        if (!texto.trim()) setDataDeIso('');
                      }}
                      accessibilityLabel="Data inicial (DD/MM/AAAA)"
                    />
                  </View>

                  <View style={estilos.campoDataItem}>
                    <Text
                      style={[
                        estilos.rotuloDataCampo,
                        { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                      ]}
                    >
                      Até
                    </Text>
                    <CampoDataBr
                      key={`ate-${chaveResetDatas}`}
                      valorIso={dataAteIso}
                      aoMudarIso={setDataAteIso}
                      aoMudarTextoInvalido={(texto) => {
                        if (!texto.trim()) setDataAteIso('');
                      }}
                      accessibilityLabel="Data final (DD/MM/AAAA)"
                    />
                  </View>
                </View>
              ) : null}
            </ScrollView>

            <View style={estilos.modalRodape}>
              <Botao titulo="Limpar" variante="secundario" onPress={limparPeriodo} />
              <Botao titulo="Aplicar" onPress={() => setModalPeriodoAberto(false)} />
            </View>
          </View>
        </View>
      </Modal>

      <FolhaEpisodio {...acoesCard.folhaEpisodio} />
      <ModalClassificarRapido
        item={acoesCard.itemClassificar}
        seloDado={
          acoesCard.itemClassificar
            ? acoesCard.meusSelos.temSelo(
                acoesCard.itemClassificar.mediaType,
                acoesCard.itemClassificar.tmdbId,
              )
            : false
        }
        aoFechar={acoesCard.fecharClassificar}
      />
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: {
    flex: 1,
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 1160,
    alignSelf: 'center',
  },
  titulo: {
    fontSize: 30,
  },
  cabecalhoPagina: {
    gap: 4,
  },
  subtituloPagina: {
    fontSize: 15,
  },
  linhaBuscaTopoFeed: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
  },
  acoesBuscaFeed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  linhaBuscaNome: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
  },
  campoBusca: {
    borderWidth: 1,
    paddingLeft: 18,
    paddingRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 3,
  },
  campoBuscaFlex: {
    flex: 1,
    minWidth: 240,
    maxWidth: 760,
  },
  entradaBusca: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    fontSize: 16,
  },
  botaoLimpar: {
    width: 40,
    height: 40,
    flexShrink: 0,
    zIndex: 2,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoBuscarPrimario: {
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoBotaoBuscarPrimario: {
    fontSize: 15,
    fontWeight: '700',
  },
  botaoBuscaComFiltrosLink: {
    paddingHorizontal: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoBuscaComFiltrosLink: {
    fontSize: 14,
    fontWeight: '600',
  },
  botaoVoltarBilheteria: {
    alignSelf: 'flex-start',
    minHeight: 44,
    paddingHorizontal: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  textoVoltarBilheteria: {
    fontSize: 14,
    fontWeight: '600',
  },
  cartaoFiltros: {
    borderWidth: 1,
    padding: 16,
    gap: 12,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 2,
  },
  tituloFiltros: {
    fontSize: 14,
    fontWeight: '700',
  },
  linhaControlesFiltros: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
  },
  segmentadoTipo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderWidth: 1,
    padding: 3,
    gap: 2,
  },
  chipSegmentado: {
    minHeight: 40,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSegmentadoTexto: {
    fontSize: 14,
    fontWeight: '600',
  },
  botaoGeneroDropdown: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: 240,
  },
  rotuloGeneroPrefixo: {
    fontSize: 13,
  },
  rotuloGeneroValor: {
    fontSize: 14,
    fontWeight: '700',
    flexShrink: 1,
  },
  grupoSwitchAvaliados: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
  },
  rotuloSwitch: {
    fontSize: 14,
    fontWeight: '600',
  },
  botaoBuscarFiltros: {
    minHeight: 44,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginLeft: 'auto',
  },
  ajudaFiltros: {
    fontSize: 12,
    lineHeight: 17,
  },
  linhaTagsFiltros: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  tagFiltroSelecionado: {
    minHeight: 32,
    paddingHorizontal: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  textoTagFiltro: {
    fontSize: 13,
    fontWeight: '600',
  },
  camposDatasPersonalizadas: {
    marginTop: 14,
    gap: 10,
  },
  campoDataItem: {
    gap: 4,
  },
  rotuloDataCampo: {
    fontSize: 13,
    fontWeight: '600',
  },
  secaoResultadoBusca: {
    borderTopWidth: 1,
    borderStyle: 'dashed',
    paddingTop: 20,
    gap: 18,
  },
  cabecalhoResultadoBusca: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  cabecalhoResultadoTextos: {
    flex: 1,
    minWidth: 200,
    gap: 4,
  },
  labelResultado: {
    fontSize: 11,
    letterSpacing: 1,
    fontWeight: '700',
  },
  botaoFecharBusca: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  textoBotaoFechar: {
    fontSize: 14,
    fontWeight: '600',
  },
  resultadosListaContainer: {
    gap: 22,
  },
  caixaCarregarMais: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  botaoCarregarMaisLista: {
    minHeight: 46,
    paddingHorizontal: 22,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  textoBotaoCarregarMais: {
    fontSize: 14,
    fontWeight: '600',
  },
  destaquePessoaCard: {
    width: 310,
    alignSelf: 'stretch',
  },
  corpo: {
    flex: 1,
  },
  listaConteudo: {
    gap: 24,
    paddingBottom: 48,
  },
  blocoSecao: {
    gap: 14,
  },
  cabecalhoComLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  linkDireita: {
    minHeight: 44,
    justifyContent: 'center',
  },
  textoLinkDireita: {
    fontSize: 15,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  lancamentosCarregando: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  secaoTitulo: {
    fontWeight: '600',
  },
  listaPessoas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'stretch',
    gap: 14,
  },
  pessoaPressionavelDesktop: {
    minWidth: 320,
    maxWidth: 480,
    flexGrow: 1,
    alignSelf: 'stretch',
    minHeight: 44,
  },
  pessoaPressionavelMobile: {
    width: '100%',
    flexGrow: 1,
    alignSelf: 'stretch',
    minHeight: 44,
  },
  pessoaCartao: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 0,
    flexDirection: 'row',
    alignItems: 'stretch',
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 2,
  },
  pessoaFotoEnvoltorio: {
    paddingRight: 2,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  pessoaTexto: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    justifyContent: 'space-between',
    paddingLeft: 6,
    paddingVertical: 10,
    gap: 6,
  },
  pessoaTopo: {
    gap: 3,
  },
  cabecalhoVistos: {
    gap: 4,
  },
  subtituloSecao: {
    fontSize: 14,
  },
  listaResultadosMobile: {
    gap: 12,
  },
  ingressoResultadoMobile: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 0,
    flexDirection: 'row',
    alignItems: 'stretch',
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 2,
  },
  ingressoPosterMobile: {
    paddingRight: 2,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  carimboResultadoMobile: {
    position: 'absolute',
    right: 0,
    bottom: 0,
  },
  ingressoCorpoMobile: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 6,
    paddingVertical: 10,
    justifyContent: 'center',
    gap: 4,
  },
  notasMobileLinha: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  notaCompactaMobile: {
    fontSize: 11,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    overflow: 'hidden',
  },
  linhaStatusResultado: {
    marginTop: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  grade: {
    width: '100%',
  },
  gradeLinha: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  gradeItem: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    minHeight: 44,
    gap: 8,
  },
  gradeTitulo: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  gradeSubtitulo: {
    fontSize: 13,
    lineHeight: 18,
  },
  gradeEstado: {
    fontSize: 13,
    lineHeight: 18,
  },
  cartaoPressionado: {
    opacity: 0.85,
  },
  itemTitulo: {
    fontSize: 16,
    fontWeight: '600',
  },
  itemSubtitulo: {
    fontSize: 14,
  },
  itemAcao: {
    fontSize: 13,
    fontWeight: '600',
  },
  estadoCentral: {
    paddingVertical: 24,
    alignItems: 'center',
    gap: 12,
  },
  mensagemSuave: {
    fontSize: 15,
    textAlign: 'center',
  },
  mensagemErro: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  modalFundo: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCartao: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '80%',
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  modalCabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalTitulo: {
    fontSize: 20,
    fontWeight: '700',
  },
  botaoFecharModal: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalListaGeneros: {
    maxHeight: 340,
  },
  gradeGenerosModal: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  itemGeneroModal: {
    minHeight: 42,
    paddingHorizontal: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoItemGenero: {
    fontSize: 14,
  },
  modalRodape: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
});
