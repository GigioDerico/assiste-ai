import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import type { ItemBusca, RespostaBuscaTmdb } from '../../../src/dominio/busca';
import {
  buscarPaginaFeed,
  type DestaquesSemana,
  useBuscaComFiltros,
  useBuscaPorNomeSubmetida,
  useParaVoce,
  useLancamentosSemana,
  useVistosPorUltimo,
} from '../../../src/dados/consultas/busca';
import {
  useEstadoTitulosUsuario,
  useQueroAssistir,
} from '../../../src/dados/consultas/listas';
import {
  APRESENTACAO_FECHADA,
  ApresentacaoContexto,
} from '../../../src/componentes/ParteDaApresentacao';
import { useRankingSelos } from '../../../src/dados/consultas/selos';
import { criarMapaEstadosUsuario } from '../../../src/dominio/listas';
import { type ItemRankingSelo } from '../../../src/dominio/selos';
import { ThemeProvider } from '../../../src/temas/ThemeProvider';
import { temaNeutro } from '../../../src/temas/neutro';
import * as responsivo from '../../../src/temas/useResponsivo';
import BuscaScreen from '../index';

const mockPush = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    SafeAreaView: ({ children, ...props }: { children: React.ReactNode }) => (
      <View {...props}>{children}</View>
    ),
  };
});

jest.mock('../../../src/dados/consultas/busca', () => ({
  buscarPaginaFeed: jest.fn(),
  useBuscaPorNomeSubmetida: jest.fn(),
  useBuscaComFiltros: jest.fn(),
  useLancamentosSemana: jest.fn(),
  useVistosPorUltimo: jest.fn(),
  useParaVoce: jest.fn(() => []),
}));

jest.mock('../../../src/dados/consultas/listas', () => ({
  useEstadoTitulosUsuario: jest.fn(),
  useQueroAssistir: jest.fn(),
}));

jest.mock('../../../src/dados/consultas/selos', () => ({
  useRankingSelos: jest.fn(),
}));

jest.mock('../../../src/dados/consultas/reprise', () => ({
  useChamadaRepriseBilheteria: jest.fn(() => ({ data: null })),
}));

jest.mock('../../../src/dados/consultas/acoesCard', () => {
  const {
    useEstadoTitulosUsuario: useEstados,
  } = require('../../../src/dados/consultas/listas');
  const { chaveTitulo } = require('../../../src/dominio/listas');
  return {
    useAcoesCardTitulo: () => {
      const estadoTitulos = useEstados();
      return {
        estadoTitulos,
        meusSelos: { temSelo: () => false, isLoading: false },
        itemClassificar: null,
        fecharClassificar: jest.fn(),
        construirAcoesCard: (item: { mediaType: 'movie' | 'tv'; tmdbId: number }) => {
          const estado = estadoTitulos.mapaEstados.get(
            chaveTitulo(item.mediaType, item.tmdbId),
          );
          const assistido = Boolean(estado?.assistido);
          return {
            mediaType: item.mediaType,
            naLista: !assistido && Boolean(estado?.naLista),
            assistido,
            seloDado: false,
            ocupado: false,
            onAlternarQueroAssistir: jest.fn(),
            onAlternarAssistido: jest.fn(),
            onAlternarSelo: jest.fn(),
          };
        },
      };
    },
  };
});

jest.mock('../../../src/componentes/ModalClassificarRapido', () => ({
  ModalClassificarRapido: () => null,
}));

const mockBuscarPaginaFeed = buscarPaginaFeed as jest.MockedFunction<
  typeof buscarPaginaFeed
>;
const mockUseBuscaPorNomeSubmetida = useBuscaPorNomeSubmetida as jest.MockedFunction<
  typeof useBuscaPorNomeSubmetida
>;
const mockUseBuscaComFiltros = useBuscaComFiltros as jest.MockedFunction<
  typeof useBuscaComFiltros
>;
const mockUseLancamentosSemana = useLancamentosSemana as jest.MockedFunction<
  typeof useLancamentosSemana
>;
const mockUseVistosPorUltimo = useVistosPorUltimo as jest.MockedFunction<
  typeof useVistosPorUltimo
>;
const mockUseEstadoTitulosUsuario = useEstadoTitulosUsuario as jest.MockedFunction<
  typeof useEstadoTitulosUsuario
>;
const mockUseQueroAssistir = useQueroAssistir as jest.MockedFunction<
  typeof useQueroAssistir
>;
const mockUseRankingSelos = useRankingSelos as jest.MockedFunction<
  typeof useRankingSelos
>;

function criarResultadoQuery<T>(sobreposicao: Record<string, unknown> = {}) {
  return {
    data: undefined as T | undefined,
    isLoading: false,
    isFetching: false,
    isPending: false,
    isError: false,
    error: null,
    refetch: jest.fn(),
    ...sobreposicao,
  } as unknown as ReturnType<typeof useBuscaPorNomeSubmetida>;
}

const ITENS_BUSCA: ItemBusca[] = [
  {
    kind: 'person',
    id: 2037,
    title: 'Cillian Murphy',
    year: null,
    posterOrProfilePath: '/cillian.jpg',
    genresOrKnownFor: ['Oppenheimer', 'Peaky Blinders'],
    knownForDepartment: 'Ator',
  },
  {
    kind: 'movie',
    id: 872585,
    title: 'Oppenheimer',
    year: 2023,
    posterOrProfilePath: '/oppenheimer.jpg',
    genresOrKnownFor: ['Drama', 'História'],
    tmdbVoteAverage: 8.1,
    imdbRating: 8.3,
  },
  {
    kind: 'tv',
    id: 60574,
    title: 'Peaky Blinders',
    year: 2013,
    posterOrProfilePath: '/peaky.jpg',
    genresOrKnownFor: ['Drama', 'Crime'],
    tmdbVoteAverage: 8.5,
  },
];

const ITENS_VISTOS: ItemBusca[] = [
  {
    kind: 'movie',
    id: 872585,
    title: 'Oppenheimer',
    year: 2023,
    posterOrProfilePath: '/oppenheimer.jpg',
    genresOrKnownFor: [],
    tmdbVoteAverage: 8.1,
    imdbRating: 8.3,
  },
  {
    kind: 'tv',
    id: 60574,
    title: 'Peaky Blinders',
    year: 2013,
    posterOrProfilePath: null,
    genresOrKnownFor: [],
  },
];

function gerarFilmes(inicio: number, quantidade: number): ItemBusca[] {
  return Array.from({ length: quantidade }, (_, indice) => ({
    kind: 'movie',
    id: inicio + indice,
    title: `Filme ${inicio + indice}`,
    year: 2026,
    posterOrProfilePath: null,
    genresOrKnownFor: ['Drama'],
    tmdbVoteAverage: 7.5,
  }));
}

async function renderizarBusca() {
  return render(
    <ThemeProvider>
      <BuscaScreen />
    </ThemeProvider>,
  );
}

describe('Tela 2 · Bilheteria e Buscar (app/(abas)/index.tsx)', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();

    mockBuscarPaginaFeed.mockResolvedValue({
      results: [],
      page: 1,
      totalPages: 1,
    });
    mockUseBuscaPorNomeSubmetida.mockReturnValue(
      criarResultadoQuery<RespostaBuscaTmdb>(),
    );
    mockUseBuscaComFiltros.mockReturnValue(criarResultadoQuery<RespostaBuscaTmdb>());
    mockUseLancamentosSemana.mockReturnValue(
      criarResultadoQuery<DestaquesSemana>({
        data: { filmes: [], series: [], maisBemAvaliados: [], pessoas: [] },
      }) as unknown as ReturnType<typeof useLancamentosSemana>,
    );
    mockUseVistosPorUltimo.mockReturnValue(
      criarResultadoQuery<ItemBusca[]>({ data: [] }) as unknown as ReturnType<
        typeof useVistosPorUltimo
      >,
    );
    mockUseEstadoTitulosUsuario.mockReturnValue({
      mapaEstados: new Map(),
      isLoading: false,
    });
    mockUseQueroAssistir.mockReturnValue({
      itens: [],
      total: 0,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });
    mockUseRankingSelos.mockReturnValue(
      criarResultadoQuery<ItemRankingSelo[]>({
        data: [],
      }) as unknown as ReturnType<typeof useRankingSelos>,
    );
  });

  test('renderiza feed da Bilheteria com Vistos por último, notas nos cards e oculta Próximas atrações quando vazia', async () => {
    mockUseVistosPorUltimo.mockReturnValue(
      criarResultadoQuery<ItemBusca[]>({
        data: ITENS_VISTOS,
      }) as unknown as ReturnType<typeof useVistosPorUltimo>,
    );

    await renderizarBusca();

    expect(screen.getByText('Bilheteria')).toBeTruthy();
    expect(screen.getByLabelText('Buscar filmes, séries e pessoas')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Busca com filtros' })).toBeTruthy();

    expect(screen.getByText('Vistos por último')).toBeTruthy();
    expect(screen.getByText('Oppenheimer')).toBeTruthy();
    expect(screen.getByText('Filme · 2023')).toBeTruthy();
    expect(screen.getByText('8,1')).toBeTruthy();
    expect(screen.getByText('8,3')).toBeTruthy();
    expect(screen.getByText('Peaky Blinders')).toBeTruthy();
    expect(screen.getByText('Série · 2013')).toBeTruthy();
    expect(screen.queryByText('Próximas atrações')).toBeNull();

    await fireEvent.press(screen.getByText('Oppenheimer'));
    expect(mockPush).toHaveBeenCalledWith('/titulo/filme/872585');
  });

  test('mostra a faixa Para você só quando há sugestões', async () => {
    await renderizarBusca();
    expect(screen.queryByText('Para você')).toBeNull();

    (useParaVoce as jest.Mock).mockReturnValue([ITENS_BUSCA[1]]);
    await renderizarBusca();
    expect(screen.getByText('Para você')).toBeTruthy();
    (useParaVoce as jest.Mock).mockReturnValue([]);
  });

  test('exibe Próximas atrações no fim do feed com até 3 títulos e link Ver a Programação', async () => {
    mockUseQueroAssistir.mockReturnValue({
      itens: [
        {
          mediaType: 'movie',
          tmdbId: 101,
          title: 'Duna: Parte Três',
          year: 2026,
          posterPath: null,
          seasonCount: null,
          addedAt: '2026-12-17T10:00:00.000Z',
        },
        {
          mediaType: 'tv',
          tmdbId: 102,
          title: 'Ruptura',
          year: 2022,
          posterPath: null,
          seasonCount: 2,
          addedAt: '2026-12-16T10:00:00.000Z',
        },
        {
          mediaType: 'movie',
          tmdbId: 103,
          title: 'A Origem',
          year: 2010,
          posterPath: null,
          seasonCount: null,
          addedAt: '2026-12-15T10:00:00.000Z',
        },
        {
          mediaType: 'movie',
          tmdbId: 104,
          title: 'Extermínio',
          year: 2002,
          posterPath: null,
          seasonCount: null,
          addedAt: '2026-12-14T10:00:00.000Z',
        },
      ],
      total: 4,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });

    await renderizarBusca();

    expect(screen.getByText('Próximas atrações')).toBeTruthy();
    expect(screen.getByText('Duna: Parte Três')).toBeTruthy();
    expect(screen.getByText('Ruptura')).toBeTruthy();
    expect(screen.getByText('A Origem')).toBeTruthy();
    expect(screen.queryByText('Extermínio')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Ver a Programação' }));
    expect(mockPush).toHaveBeenCalledWith('/listas');
  });

  test('carrega mais 10 itens ao clicar no botão + do carrossel de lançamentos', async () => {
    const iniciais = gerarFilmes(1, 10);
    const pagina1Completa = gerarFilmes(1, 20);

    mockUseLancamentosSemana.mockReturnValue(
      criarResultadoQuery<DestaquesSemana>({
        data: {
          filmes: iniciais,
          series: [],
          maisBemAvaliados: [],
          pessoas: [],
        },
      }) as unknown as ReturnType<typeof useLancamentosSemana>,
    );
    mockBuscarPaginaFeed.mockResolvedValueOnce({
      results: pagina1Completa,
      page: 1,
      totalPages: 3,
    });

    await renderizarBusca();

    expect(screen.getByText('Filme 1')).toBeTruthy();
    expect(screen.getByText('Filme 10')).toBeTruthy();
    expect(screen.queryByText('Filme 11')).toBeNull();

    const botaoMais = screen.getByRole('button', {
      name: 'Ver mais 10 em Lançamentos de filmes',
    });
    await fireEvent.press(botaoMais);

    await waitFor(() => {
      expect(mockBuscarPaginaFeed).toHaveBeenCalledWith('filmes', 1);
      expect(screen.getByText('Filme 11')).toBeTruthy();
      expect(screen.getByText('Filme 20')).toBeTruthy();
    });
  });

  test('não exibe nota pessoal no rodapé do card e mantém 3 ícones de ação rápida no topo', async () => {
    const mapa = criarMapaEstadosUsuario(
      [
        {
          mediaType: 'movie',
          tmdbId: 872585,
          title: 'Oppenheimer',
          year: 2023,
          posterPath: null,
          score: 9,
          temporadaNota: null,
          rotuloNota: '9',
          watchedOn: '2026-12-17',
        },
      ],
      [{ mediaType: 'tv', tmdbId: 60574 }],
    );

    mockUseEstadoTitulosUsuario.mockReturnValue({
      mapaEstados: mapa,
      isLoading: false,
    });
    mockUseVistosPorUltimo.mockReturnValue(
      criarResultadoQuery<ItemBusca[]>({ data: ITENS_VISTOS }) as unknown as ReturnType<
        typeof useVistosPorUltimo
      >,
    );

    await renderizarBusca();

    expect(screen.queryByText('Sua')).toBeNull();
    expect(screen.queryByText('9')).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Desmarcar Oppenheimer como assistido' }).props
        .accessibilityState?.selected,
    ).toBe(true);
    expect(
      screen.getByRole('button', { name: 'Tirar Peaky Blinders de Próximas atrações' })
        .props.accessibilityState?.selected,
    ).toBe(true);
  });

  test('submete busca por nome pelo botão Buscar, oculta feed e navega nos resultados', async () => {
    mockUseBuscaPorNomeSubmetida.mockImplementation((termoSubmetido) => {
      if (termoSubmetido === 'cillian') {
        return criarResultadoQuery<RespostaBuscaTmdb>({
          data: { results: ITENS_BUSCA, page: 1, totalPages: 1 },
        });
      }
      return criarResultadoQuery<RespostaBuscaTmdb>();
    });

    await renderizarBusca();

    const input = screen.getByLabelText('Buscar filmes, séries e pessoas');
    const botaoBuscar = screen.getByRole('button', { name: 'Buscar' });
    expect(botaoBuscar.props.accessibilityState?.disabled).toBe(true);

    await fireEvent.changeText(input, 'c');
    expect(
      screen.getByRole('button', { name: 'Buscar' }).props.accessibilityState?.disabled,
    ).toBe(true);
    expect(screen.getByText('Vistos por último')).toBeTruthy();

    await fireEvent.changeText(input, 'cillian');
    await fireEvent.press(screen.getByRole('button', { name: 'Buscar' }));

    expect(screen.queryByText('Vistos por último')).toBeNull();
    expect(screen.getByText('RESULTADO DA BUSCA')).toBeTruthy();
    expect(screen.getByText('Resultados para “cillian”')).toBeTruthy();
    expect(screen.getByText('Cillian Murphy')).toBeTruthy();
    expect(screen.getByText('Oppenheimer')).toBeTruthy();
    expect(screen.getByText('Peaky Blinders')).toBeTruthy();

    await fireEvent.press(screen.getByText('Cillian Murphy'));
    expect(mockPush).toHaveBeenCalledWith('/pessoa/2037');

    await fireEvent.press(screen.getByText('Oppenheimer'));
    expect(mockPush).toHaveBeenCalledWith('/titulo/filme/872585');

    await fireEvent.press(screen.getByRole('button', { name: 'Fechar busca' }));
    expect(screen.queryByText('RESULTADO DA BUSCA')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Voltar para Bilheteria' }));
    expect(screen.getByText('Vistos por último')).toBeTruthy();
  });

  test('a apresentação mostra o feed e, no fim, devolve a busca que estava aberta', async () => {
    const comApresentacao = (aberta: boolean) => (
      <ThemeProvider>
        <ApresentacaoContexto.Provider value={{ ...APRESENTACAO_FECHADA, aberta }}>
          <BuscaScreen />
        </ApresentacaoContexto.Provider>
      </ThemeProvider>
    );
    const tela = await render(comApresentacao(false));
    await fireEvent.press(screen.getByRole('button', { name: 'Busca com filtros' }));
    expect(screen.queryByText('Vistos por último')).toBeNull();

    await tela.rerender(comApresentacao(true));
    expect(screen.getByText('Vistos por último')).toBeTruthy();

    await tela.rerender(comApresentacao(false));
    expect(screen.queryByText('Vistos por último')).toBeNull();
  });

  test('abre Modo Busca com filtros, seleciona tipo, gênero e melhores avaliados ao tocar em Buscar', async () => {
    mockUseBuscaComFiltros.mockImplementation((params) => {
      if (params) {
        return criarResultadoQuery<RespostaBuscaTmdb>({
          data: {
            results: [
              {
                kind: 'movie',
                id: 170,
                title: 'Extermínio',
                year: 2002,
                posterOrProfilePath: null,
                genresOrKnownFor: ['Terror'],
                tmdbVoteAverage: 7.6,
              },
            ],
            page: 1,
            totalPages: 1,
          },
        });
      }
      return criarResultadoQuery<RespostaBuscaTmdb>();
    });

    await renderizarBusca();

    await fireEvent.press(screen.getByRole('button', { name: 'Busca com filtros' }));

    expect(
      screen.getByText('Procure pelo nome ou monte uma busca com filtros.'),
    ).toBeTruthy();
    expect(screen.getByText('Busca com filtros')).toBeTruthy();
    expect(screen.queryByText('Vistos por último')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Filmes' }));
    await fireEvent.press(
      screen.getByRole('button', { name: 'Selecionar gênero: Todos' }),
    );
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Terror' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Romance' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Aplicar' }));

    // Tags removíveis exibidas no card de filtros: remove Terror e mantém Romance
    const tagTerror = screen.getByRole('button', { name: 'Remover gênero Terror' });
    expect(tagTerror).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remover gênero Romance' })).toBeTruthy();
    await fireEvent.press(tagTerror);
    expect(screen.queryByRole('button', { name: 'Remover gênero Terror' })).toBeNull();

    // Seleciona período Anos 2020 e Sem nota ainda / volta para qualquer no modal Mais filtros
    await fireEvent.press(screen.getByRole('button', { name: 'Mais filtros' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Anos 2020' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Aplicar' }));
    expect(screen.getByRole('button', { name: 'Remover período' })).toBeTruthy();

    // Seleciona ordenação Melhores avaliados
    await fireEvent.press(
      screen.getByRole('button', { name: 'Ordenar por: Mais populares' }),
    );
    await fireEvent.press(screen.getByRole('radio', { name: 'Melhores avaliados' }));

    expect(mockUseBuscaComFiltros).toHaveBeenLastCalledWith(null);

    await fireEvent.press(screen.getByRole('button', { name: 'Buscar com filtros' }));

    expect(mockUseBuscaComFiltros).toHaveBeenLastCalledWith({
      filter: 'movie',
      situacao: 'qualquer',
      generosIds: ['romance'],
      generosExcluidosIds: [],
      modoGeneros: 'all',
      streamingIds: [],
      ordenacao: 'melhores_avaliados',
      notaPublica: 'qualquer',
      idioma: 'qualquer',
      duracaoFilme: 'qualquer',
      statusSerie: 'qualquer',
      dateFrom: '2020-01-01',
      dateTo: '2029-12-31',
      page: 1,
    });
    expect(
      screen.getByText('Filmes · Romance · Anos 2020 · melhores avaliados'),
    ).toBeTruthy();
    expect(screen.getByText('Extermínio')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Pessoas' }));
    expect(
      screen.getByRole('button', { name: 'Ordenar por: Melhores avaliados' }).props
        .accessibilityState?.disabled,
    ).toBe(true);
  });

  test('filtra por Em breve, Sem nota ainda, streaming e esconde títulos já assistidos', async () => {
    const mapa = criarMapaEstadosUsuario(
      [
        {
          mediaType: 'movie',
          tmdbId: 872585,
          title: 'Oppenheimer',
          year: 2023,
          posterPath: null,
          score: 9,
          temporadaNota: null,
          rotuloNota: '9',
          watchedOn: '2026-12-17',
        },
      ],
      [],
    );
    mockUseEstadoTitulosUsuario.mockReturnValue({
      mapaEstados: mapa,
      isLoading: false,
    });
    mockUseBuscaComFiltros.mockImplementation((params) => {
      if (params) {
        return criarResultadoQuery<RespostaBuscaTmdb>({
          data: {
            results: [
              {
                kind: 'movie',
                id: 872585,
                title: 'Oppenheimer',
                year: 2023,
                posterOrProfilePath: null,
                genresOrKnownFor: ['Drama'],
              },
              {
                kind: 'movie',
                id: 999001,
                title: 'Estreia Futura',
                year: 2027,
                posterOrProfilePath: null,
                genresOrKnownFor: ['Ficção científica'],
              },
            ],
            page: 1,
            totalPages: 1,
          },
        });
      }
      return criarResultadoQuery<RespostaBuscaTmdb>();
    });

    await renderizarBusca();
    await fireEvent.press(screen.getByRole('button', { name: 'Busca com filtros' }));

    await fireEvent.press(screen.getByRole('button', { name: 'Situação: Em breve' }));
    await fireEvent.press(
      screen.getByRole('button', { name: 'Selecionar streaming: Todos' }),
    );
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Netflix' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Aplicar' }));

    await fireEvent.press(screen.getByRole('button', { name: 'Mais filtros' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Sem nota ainda' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Esconder já assistidos' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Aplicar' }));

    expect(screen.getByText('Mais filtros (2)')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Buscar com filtros' }));

    expect(mockUseBuscaComFiltros).toHaveBeenLastCalledWith(
      expect.objectContaining({
        filter: 'all',
        situacao: 'em_breve',
        streamingIds: [8],
        notaPublica: 'sem_nota',
      }),
    );
    expect(screen.queryByText('Oppenheimer')).toBeNull();
    expect(screen.getByText('Estreia Futura')).toBeTruthy();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Limpar todos os filtros' }),
    );
    expect(screen.getByText('Mais filtros')).toBeTruthy();
  });

  test('destaca o campo de busca no foco e exibe os carrosséis clicáveis da semana', async () => {
    mockUseLancamentosSemana.mockReturnValue(
      criarResultadoQuery<DestaquesSemana>({
        data: {
          filmes: [
            {
              kind: 'movie',
              id: 693134,
              title: 'Duna: Parte Dois',
              year: 2024,
              posterOrProfilePath: '/duna.jpg',
              genresOrKnownFor: ['Ficção científica'],
            },
          ],
          series: [
            {
              kind: 'tv',
              id: 95396,
              title: 'Ruptura',
              year: 2022,
              posterOrProfilePath: '/ruptura.jpg',
              genresOrKnownFor: ['Mistério'],
            },
          ],
          maisBemAvaliados: [
            {
              kind: 'movie',
              id: 872585,
              title: 'Oppenheimer',
              year: 2023,
              posterOrProfilePath: '/opp.jpg',
              genresOrKnownFor: ['Drama'],
            },
          ],
          pessoas: [
            {
              kind: 'person',
              id: 2037,
              title: 'Cillian Murphy',
              year: null,
              posterOrProfilePath: '/cillian.jpg',
              genresOrKnownFor: ['Oppenheimer'],
            },
          ],
        },
      }) as unknown as ReturnType<typeof useLancamentosSemana>,
    );

    await renderizarBusca();

    const campoBusca = screen.getByTestId('campo-busca');
    await fireEvent(screen.getByLabelText('Buscar filmes, séries e pessoas'), 'focus');

    const estiloComFoco = StyleSheet.flatten(campoBusca.props.style);
    expect(estiloComFoco.borderColor).toBe(temaNeutro.cor.destaque);
    expect(estiloComFoco.borderWidth).toBe(2);

    expect(screen.getByText('Pessoas em destaque')).toBeTruthy();
    expect(screen.getByText('Lançamentos de filmes')).toBeTruthy();
    expect(screen.getByText('Lançamentos de séries')).toBeTruthy();
    expect(screen.getByText('Mais bem avaliados da semana')).toBeTruthy();

    await fireEvent.press(screen.getByText('Duna: Parte Dois'));
    expect(mockPush).toHaveBeenCalledWith('/titulo/filme/693134');

    await fireEvent.press(screen.getByText('Ruptura'));
    expect(mockPush).toHaveBeenCalledWith('/titulo/serie/95396');
  });

  test('exibe o bloco Em cartaz esta semana na Bilheteria com estado vazio e ranking', async () => {
    await renderizarBusca();

    expect(screen.getByText('Em cartaz esta semana')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ver o ranking' })).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Ver o ranking' }));
    expect(mockPush).toHaveBeenCalledWith('/em-cartaz');

    mockUseRankingSelos.mockReturnValue(
      criarResultadoQuery<ItemRankingSelo[]>({
        data: [
          {
            tipo: 'filme',
            tmdbId: 693134,
            temporada: null,
            title: 'Duna: Parte Dois',
            year: 2024,
            posterPath: '/duna2.jpg',
            total: 4,
            recomendadores: [],
          },
          {
            tipo: 'temporada',
            tmdbId: 60574,
            temporada: 1,
            title: 'Peaky Blinders',
            year: 2013,
            posterPath: '/peaky.jpg',
            total: 3,
            recomendadores: [],
          },
        ],
      }) as unknown as ReturnType<typeof useRankingSelos>,
    );

    await renderizarBusca();

    expect(screen.getByText('Duna: Parte Dois')).toBeTruthy();
    expect(screen.getByText('4 selos')).toBeTruthy();
    expect(screen.getByText('Peaky Blinders · Temporada 1')).toBeTruthy();
    expect(screen.getByText('3 selos')).toBeTruthy();

    await fireEvent.press(screen.getByText('Peaky Blinders · Temporada 1'));
    expect(mockPush).toHaveBeenCalledWith('/titulo/serie/60574?temporada=1');
  });

  test('exibe a pílula com a média do Assiste Aí no card quando o título tem avaliações', async () => {
    mockUseLancamentosSemana.mockReturnValue(
      criarResultadoQuery<DestaquesSemana>({
        data: {
          filmes: [
            {
              kind: 'movie',
              id: 872585,
              title: 'Oppenheimer',
              year: 2023,
              posterOrProfilePath: '/oppenheimer.jpg',
              genresOrKnownFor: ['Drama'],
              tmdbVoteAverage: 8.1,
              imdbRating: 8.3,
              assisteAiRating: 8.5,
              assisteAiVotes: 2,
            },
          ],
          series: [],
          maisBemAvaliados: [],
          pessoas: [],
        },
      }) as unknown as ReturnType<typeof useLancamentosSemana>,
    );

    await renderizarBusca();

    expect(screen.getByText('Assiste Aí')).toBeTruthy();
    expect(screen.getByText('8,5')).toBeTruthy();
  });

  test('no celular, só o resultado assistido leva o carimbo VISTO no pôster', async () => {
    const espiao = jest.spyOn(responsivo, 'useResponsivo').mockReturnValue({
      largura: 390,
      altura: 844,
      ehDesktop: false,
      ehTelaLarga: false,
    });
    mockUseEstadoTitulosUsuario.mockReturnValue({
      mapaEstados: criarMapaEstadosUsuario(
        [
          {
            mediaType: 'movie',
            tmdbId: 872585,
            title: 'Oppenheimer',
            year: 2023,
            posterPath: null,
            score: 9,
            temporadaNota: null,
            rotuloNota: '9',
            watchedOn: '2026-12-17',
          },
        ],
        [{ mediaType: 'tv', tmdbId: 60574 }],
      ),
      isLoading: false,
    });
    mockUseBuscaPorNomeSubmetida.mockReturnValue(
      criarResultadoQuery<RespostaBuscaTmdb>({
        data: { results: ITENS_BUSCA, page: 1, totalPages: 1 },
      }),
    );

    try {
      await renderizarBusca();
      await fireEvent.changeText(
        screen.getByLabelText('Buscar filmes, séries e pessoas'),
        'cillian',
      );
      await fireEvent.press(screen.getByRole('button', { name: 'Buscar' }));

      expect(screen.getByLabelText('Visto')).toBeTruthy();
      expect(
        screen.getByRole('button', {
          name: /^Oppenheimer\..*Abrir página\. Visto$/,
        }),
      ).toBeTruthy();
      expect(
        screen.getByRole('button', { name: /^Peaky Blinders\..*Abrir página$/ }),
      ).toBeTruthy();
    } finally {
      espiao.mockRestore();
    }
  });
});
