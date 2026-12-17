import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import type { FiltroBusca, ItemBusca } from '../../../src/dominio/busca';
import {
  type DestaquesSemana,
  useBusca,
  useLancamentosSemana,
  useVistosPorUltimo,
} from '../../../src/dados/consultas/busca';
import { useEstadoTitulosUsuario } from '../../../src/dados/consultas/listas';
import { criarMapaEstadosUsuario } from '../../../src/dominio/listas';
import { ThemeProvider } from '../../../src/temas/ThemeProvider';
import { temaNeutro } from '../../../src/temas/neutro';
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
  useBusca: jest.fn(),
  useLancamentosSemana: jest.fn(),
  useVistosPorUltimo: jest.fn(),
}));

jest.mock('../../../src/dados/consultas/listas', () => ({
  useEstadoTitulosUsuario: jest.fn(),
}));

jest.mock('../../../src/dados/consultas/acoesCard', () => {
  const { useEstadoTitulosUsuario: useEstados } = require('../../../src/dados/consultas/listas');
  const { chaveTitulo } = require('../../../src/dominio/listas');
  return {
    useAcoesCardTitulo: () => {
      const estadoTitulos = useEstados();
      return {
        estadoTitulos,
        meusSelos: { temSelo: () => false, isLoading: false },
        itemClassificar: null,
        fecharClassificar: jest.fn(),
        construirAcoesCard: (item: {
          mediaType: 'movie' | 'tv';
          tmdbId: number;
        }) => {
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

const mockUseBusca = useBusca as jest.MockedFunction<typeof useBusca>;
const mockUseLancamentosSemana = useLancamentosSemana as jest.MockedFunction<
  typeof useLancamentosSemana
>;
const mockUseVistosPorUltimo = useVistosPorUltimo as jest.MockedFunction<
  typeof useVistosPorUltimo
>;
const mockUseEstadoTitulosUsuario = useEstadoTitulosUsuario as jest.MockedFunction<
  typeof useEstadoTitulosUsuario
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
  } as unknown as ReturnType<typeof useBusca>;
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
  },
  {
    kind: 'tv',
    id: 60574,
    title: 'Peaky Blinders',
    year: 2013,
    posterOrProfilePath: '/peaky.jpg',
    genresOrKnownFor: ['Drama', 'Crime'],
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

async function renderizarBusca() {
  return render(
    <ThemeProvider>
      <BuscaScreen />
    </ThemeProvider>,
  );
}

describe('Tela 2 · Busca (app/(abas)/index.tsx)', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();

    mockUseBusca.mockReturnValue(criarResultadoQuery<ItemBusca[]>());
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
  });

  test('renderiza cabeçalho, campo de busca acessível, chips com >= 44px e Vistos por último quando vazio', async () => {
    mockUseVistosPorUltimo.mockReturnValue(
      criarResultadoQuery<ItemBusca[]>({
        data: ITENS_VISTOS,
      }) as unknown as ReturnType<typeof useVistosPorUltimo>,
    );

    await renderizarBusca();

    expect(screen.getByText('Bilheteria')).toBeTruthy();

    const input = screen.getByLabelText('Buscar filmes, séries e pessoas');
    expect(input.props.placeholder).toBe('Filme, série ou pessoa');

    const rotulosChips = ['Tudo', 'Filmes', 'Séries', 'Pessoas'];
    for (const rotulo of rotulosChips) {
      const chip = screen.getByRole('button', { name: rotulo });
      const estiloChip = StyleSheet.flatten(chip.props.style);
      expect(estiloChip.minHeight).toBeGreaterThanOrEqual(44);
      expect(chip.props.accessibilityState?.selected).toBe(rotulo === 'Tudo');
    }

    expect(screen.getByText('Vistos por último')).toBeTruthy();
    expect(screen.getByText('Oppenheimer')).toBeTruthy();
    expect(screen.getByText('Filme · 2023')).toBeTruthy();
    expect(screen.getByText('Peaky Blinders')).toBeTruthy();
    expect(screen.getByText('Série · 2013')).toBeTruthy();

    const estiloTudo = StyleSheet.flatten(
      screen.getByRole('button', { name: 'Tudo' }).props.style,
    );
    expect(estiloTudo.backgroundColor).toBe(temaNeutro.cor.destaqueSuave);

    await fireEvent.press(screen.getByText('Oppenheimer'));
    expect(mockPush).toHaveBeenCalledWith('/titulo/filme/872585');
  });

  test('durante debounce inicial (isPending=true, isLoading=false), não exibe falso "Nenhum resultado encontrado"', async () => {
    mockUseBusca.mockReturnValue(
      criarResultadoQuery<ItemBusca[]>({
        isPending: true,
        isLoading: false,
      }),
    );

    await renderizarBusca();

    const input = screen.getByLabelText('Buscar filmes, séries e pessoas');
    await fireEvent.changeText(input, 'op');

    expect(screen.getByText('Buscando...')).toBeTruthy();
    expect(screen.queryByText('Nenhum resultado encontrado')).toBeNull();
  });

  test('exibe estado vazio de Vistos por último quando usuário ainda não abriu títulos', async () => {
    await renderizarBusca();

    expect(screen.getByText('Vistos por último')).toBeTruthy();
    expect(
      screen.getByText('Os títulos que você abrir aparecerão aqui.'),
    ).toBeTruthy();
  });

  test('com 1 caractere digitado, exibe orientação mínima sem exibir resultados de busca', async () => {
    mockUseBusca.mockImplementation((_termo: string, _filtro: FiltroBusca) =>
      criarResultadoQuery<ItemBusca[]>({
        data: ITENS_BUSCA,
      }),
    );

    await renderizarBusca();

    const input = screen.getByLabelText('Buscar filmes, séries e pessoas');
    await fireEvent.changeText(input, 'c');

    expect(screen.getByText('Digite ao menos 2 letras para buscar.')).toBeTruthy();
    expect(screen.queryByText('Vistos por último')).toBeNull();
    expect(screen.queryByText('Cillian Murphy')).toBeNull();
  });

  test('exibe estado de carregamento com ActivityIndicator e "Buscando..." para >= 2 letras', async () => {
    mockUseBusca.mockReturnValue(
      criarResultadoQuery<ItemBusca[]>({
        isLoading: true,
        isPending: true,
        isFetching: true,
      }),
    );

    await renderizarBusca();

    const input = screen.getByLabelText('Buscar filmes, séries e pessoas');
    await fireEvent.changeText(input, 'ci');

    expect(screen.getByText('Buscando...')).toBeTruthy();
    expect(screen.queryByText('Vistos por último')).toBeNull();
  });

  test('exibe estado de erro (B5) e aciona refetch ao tocar em "Tentar novamente"', async () => {
    const mockRefetch = jest.fn();
    mockUseBusca.mockReturnValue(
      criarResultadoQuery<ItemBusca[]>({
        isError: true,
        error: new Error('Falha na rede'),
        refetch: mockRefetch,
      }),
    );

    await renderizarBusca();

    const input = screen.getByLabelText('Buscar filmes, séries e pessoas');
    await fireEvent.changeText(input, 'cillian');

    expect(screen.getByText('Não foi possível buscar agora')).toBeTruthy();

    const botaoTentar = screen.getByRole('button', { name: 'Tentar novamente' });
    await fireEvent.press(botaoTentar);

    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });

  test('exibe "Nenhum resultado encontrado" quando a busca retorna lista vazia', async () => {
    mockUseBusca.mockReturnValue(
      criarResultadoQuery<ItemBusca[]>({
        data: [],
      }),
    );

    await renderizarBusca();

    const input = screen.getByLabelText('Buscar filmes, séries e pessoas');
    await fireEvent.changeText(input, 'zzzzzz');

    expect(screen.getByText('Nenhum resultado encontrado')).toBeTruthy();
  });

  test('renderiza resultados de pessoa, filme e série e navega para as rotas corretas ao tocar', async () => {
    mockUseBusca.mockReturnValue(
      criarResultadoQuery<ItemBusca[]>({
        data: ITENS_BUSCA,
      }),
    );

    await renderizarBusca();

    const input = screen.getByLabelText('Buscar filmes, séries e pessoas');
    await fireEvent.changeText(input, 'cillian');

    const botaoLimpar = screen.getByRole('button', { name: 'Limpar busca' });
    expect(botaoLimpar).toBeTruthy();

    expect(screen.getAllByText('Pessoas').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Filmes e séries')).toBeTruthy();

    expect(screen.getByText('Cillian Murphy')).toBeTruthy();
    expect(screen.getByText('Ator · Oppenheimer, Peaky Blinders')).toBeTruthy();
    expect(screen.getByText('Ver filmografia')).toBeTruthy();

    expect(screen.getByText('Oppenheimer')).toBeTruthy();
    expect(screen.getByText('Filme · 2023 · Drama, História')).toBeTruthy();

    expect(screen.getByText('Peaky Blinders')).toBeTruthy();
    expect(screen.getByText('Série · 2013 · Drama, Crime')).toBeTruthy();

    await fireEvent.press(screen.getByText('Cillian Murphy'));
    expect(mockPush).toHaveBeenCalledWith('/pessoa/2037');

    await fireEvent.press(screen.getByText('Oppenheimer'));
    expect(mockPush).toHaveBeenCalledWith('/titulo/filme/872585');

    await fireEvent.press(screen.getByText('Peaky Blinders'));
    expect(mockPush).toHaveBeenCalledWith('/titulo/serie/60574');
  });

  test('ao tocar nos chips de filtro, atualiza seleção e passa o filtro correto para useBusca', async () => {
    await renderizarBusca();

    const input = screen.getByLabelText('Buscar filmes, séries e pessoas');
    await fireEvent.changeText(input, 'cillian');

    await fireEvent.press(screen.getByRole('button', { name: 'Filmes' }));
    expect(screen.getByRole('button', { name: 'Filmes' }).props.accessibilityState?.selected).toBe(
      true,
    );
    expect(screen.getByRole('button', { name: 'Tudo' }).props.accessibilityState?.selected).toBe(
      false,
    );
    expect(mockUseBusca).toHaveBeenLastCalledWith('cillian', 'movie');

    await fireEvent.press(screen.getByRole('button', { name: 'Séries' }));
    expect(mockUseBusca).toHaveBeenLastCalledWith('cillian', 'tv');

    await fireEvent.press(screen.getByRole('button', { name: 'Pessoas' }));
    expect(mockUseBusca).toHaveBeenLastCalledWith('cillian', 'person');

    await fireEvent.press(screen.getByRole('button', { name: 'Tudo' }));
    expect(mockUseBusca).toHaveBeenLastCalledWith('cillian', 'all');
  });

  test('destaca a pílula externa no foco do input e exibe os 3 carrosséis clicáveis da semana', async () => {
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
    const estiloSemFoco = StyleSheet.flatten(campoBusca.props.style);
    expect(estiloSemFoco.borderColor).toBe(temaNeutro.cor.textoSuave);

    const input = screen.getByLabelText('Buscar filmes, séries e pessoas');
    await fireEvent(input, 'focus');

    const estiloComFoco = StyleSheet.flatten(screen.getByTestId('campo-busca').props.style);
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

  test('exibe badges de estado do usuário nos resultados e em Vistos por último (B3)', async () => {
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
    mockUseBusca.mockReturnValue(
      criarResultadoQuery<ItemBusca[]>({ data: ITENS_BUSCA }),
    );

    await renderizarBusca();

    await fireEvent.changeText(
      screen.getByLabelText('Buscar filmes, séries e pessoas'),
      'cillian',
    );

    expect(screen.getByText('Assistido · sua nota 9')).toBeTruthy();
    expect(screen.getByText('Em Próximas atrações')).toBeTruthy();

    await fireEvent.changeText(
      screen.getByLabelText('Buscar filmes, séries e pessoas'),
      '',
    );

    // Em Vistos por último (CardPoster), exibe os 3 ícones de ação rápida na parte superior
    mockUseVistosPorUltimo.mockReturnValue(
      criarResultadoQuery<ItemBusca[]>({ data: ITENS_VISTOS }) as unknown as ReturnType<
        typeof useVistosPorUltimo
      >,
    );
    await renderizarBusca();

    const botaoOppenheimerAssistido = screen.getByRole('button', {
      name: 'Desmarcar Oppenheimer como assistido',
    });
    const botaoPeakyLista = screen.getByRole('button', {
      name: 'Tirar Peaky Blinders de Próximas atrações',
    });
    expect(botaoOppenheimerAssistido.props.accessibilityState?.selected).toBe(true);
    expect(botaoPeakyLista.props.accessibilityState?.selected).toBe(true);
  });
});
