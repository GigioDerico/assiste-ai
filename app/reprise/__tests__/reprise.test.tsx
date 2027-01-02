import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';

import {
  useAbrirReprise,
  useConferirDatasReprise,
  useListarLotesReprise,
  useMarcarRepriseVista,
  type RespostaRepriseFuncao,
} from '../../../src/dados/consultas/reprise';
import {
  calcularReprise,
  criarPeriodoReprise,
  type EntradaReprise,
} from '../../../src/dominio/reprise';
import { ThemeProvider } from '../../../src/temas/ThemeProvider';
import RepriseScreen from '../[tipo]/[inicio]';

const mockBack = jest.fn();
const mockReplace = jest.fn();
const mockCanGoBack = jest.fn(() => true);
let mockParams: { tipo?: string; inicio?: string } = { tipo: 'mes', inicio: '2026-12' };

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParams,
  useRouter: () => ({
    back: mockBack,
    replace: mockReplace,
    canGoBack: mockCanGoBack,
  }),
}));

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaView: ({ children, ...props }: { children: React.ReactNode }) => (
      <View {...props}>{children}</View>
    ),
  };
});

jest.mock('../../../src/temas/useReduzirMovimento', () => ({
  useReduzirMovimento: () => true,
}));

jest.mock('../../../src/temas/useResponsivo', () => ({
  useResponsivo: () => ({
    largura: 390,
    altura: 844,
    ehMobile: true,
    ehTablet: false,
    ehDesktop: false,
    ehTelaLarga: false,
  }),
}));

jest.mock('../../../src/dados/consultas/reprise', () => ({
  useAbrirReprise: jest.fn(),
  useConferirDatasReprise: jest.fn(),
  useListarLotesReprise: jest.fn(),
  useMarcarRepriseVista: jest.fn(),
}));

jest.mock('../../../src/dados/consultas/perfil', () => ({
  usePerfil: () => ({ displayName: 'Marina' }),
}));

jest.mock('../../../src/dados/compartilharImagem', () => ({
  prepararImagemReprise: jest.fn().mockResolvedValue({
    nomeArquivo: 'reprise.png',
    altura: 1920,
  }),
  compartilharArquivoReprise: jest.fn().mockResolvedValue('enviou'),
  baixarArquivoReprise: jest.fn().mockResolvedValue(undefined),
}));

const mockUseAbrirReprise = useAbrirReprise as jest.MockedFunction<
  typeof useAbrirReprise
>;
const mockUseConferirDatas = useConferirDatasReprise as jest.MockedFunction<
  typeof useConferirDatasReprise
>;
const mockUseListarLotes = useListarLotesReprise as jest.MockedFunction<
  typeof useListarLotesReprise
>;
const mockUseMarcarVista = useMarcarRepriseVista as jest.MockedFunction<
  typeof useMarcarRepriseVista
>;

async function renderTela() {
  return render(
    <ThemeProvider>
      <RepriseScreen />
    </ThemeProvider>,
  );
}

describe('Tela /reprise/[tipo]/[inicio]', () => {
  const mockMutate = jest.fn();
  const mockConferirMutateAsync = jest.fn();
  const mockListarLotesMutateAsync = jest.fn();

  beforeEach(() => {
    mockParams = { tipo: 'mes', inicio: '2026-12' };
    mockMutate.mockReset();
    mockConferirMutateAsync.mockReset().mockResolvedValue(undefined);
    mockListarLotesMutateAsync.mockReset().mockResolvedValue({ diasEmLote: [] });
    mockUseMarcarVista.mockReturnValue({
      mutate: mockMutate,
    } as unknown as ReturnType<typeof useMarcarRepriseVista>);
    mockUseConferirDatas.mockReturnValue({
      mutateAsync: mockConferirMutateAsync,
      isPending: false,
    } as unknown as ReturnType<typeof useConferirDatasReprise>);
    mockUseListarLotes.mockReturnValue({
      mutateAsync: mockListarLotesMutateAsync,
      isPending: false,
    } as unknown as ReturnType<typeof useListarLotesReprise>);
  });

  test('mostra aviso para endereço de período inválido', async () => {
    mockParams = { tipo: 'semana', inicio: '2026-12' };
    mockUseAbrirReprise.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useAbrirReprise>);

    await renderTela();
    expect(screen.getByText('Reprise não encontrada')).toBeTruthy();
  });

  test('mostra aviso quando o período ainda está aberto', async () => {
    mockParams = { tipo: 'ano', inicio: '2099' };
    mockUseAbrirReprise.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useAbrirReprise>);

    await renderTela();
    expect(screen.getByText(/Este período ainda não fechou/)).toBeTruthy();
  });

  test('exibe as cenas quando a reprise fecha o mínimo e marca como vista', async () => {
    const dezembro = criarPeriodoReprise('mes', 2026, 12);
    const entradas: EntradaReprise[] = [1, 2, 3].map((n) => ({
      id: `f-${n}`,
      mediaType: 'movie',
      tmdbId: n,
      seasonNumber: null,
      title: `Filme ${n}`,
      year: 2025,
      posterPath: `/f${n}.jpg`,
      watchedOn: `2026-12-0${n}`,
      score: 8,
      scoreStory: null,
      scoreActing: null,
      scoreAudiovisual: null,
      runtimeMinutes: 100,
      seasonCount: null,
      genres: ['Drama'],
    }));
    const dados = calcularReprise(dezembro, entradas);
    const resposta: RespostaRepriseFuncao = {
      tipo: 'mes',
      inicio: '2026-12-01',
      dados,
      fora: [],
      datasConferidasEm: '2027-01-01T12:00:00Z',
      vistaEm: null,
      criadaEm: '2027-01-01T12:00:00Z',
      diasEmLote: [],
    };

    mockUseAbrirReprise.mockReturnValue({
      data: resposta,
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useAbrirReprise>);

    await renderTela();

    expect(screen.getByText('Reprise de dezembro')).toBeTruthy();
    expect(mockMutate).toHaveBeenCalledWith({ tipo: 'mes', inicio: '2026-12-01' });
  });

  test('abre Conferir as datas antes das cenas quando há lote pendente e envia fora', async () => {
    const dezembro = criarPeriodoReprise('mes', 2026, 12);
    const entradas: EntradaReprise[] = Array.from({ length: 9 }, (_, i) => ({
      id: `lote-${i + 1}`,
      mediaType: 'movie',
      tmdbId: 10 + i,
      seasonNumber: null,
      title: `Antigo ${i + 1}`,
      year: 2020,
      posterPath: `/p${i}.jpg`,
      watchedOn: '2026-12-20',
      score: 9,
      scoreStory: null,
      scoreActing: null,
      scoreAudiovisual: null,
      runtimeMinutes: 100,
      seasonCount: null,
      genres: ['Drama'],
    }));
    const dados = calcularReprise(dezembro, entradas);
    const resposta: RespostaRepriseFuncao = {
      tipo: 'mes',
      inicio: '2026-12-01',
      dados,
      fora: [],
      datasConferidasEm: null,
      vistaEm: null,
      criadaEm: '2027-01-01T12:00:00Z',
      diasEmLote: [
        {
          data: '2026-12-20',
          total: 9,
          ids: entradas.map((e) => e.id),
          itens: entradas.map((e) => ({
            id: e.id,
            mediaType: e.mediaType,
            tmdbId: e.tmdbId,
            seasonNumber: e.seasonNumber,
            title: e.title,
            posterPath: e.posterPath,
            score: e.score,
          })),
        },
      ],
    };

    mockUseAbrirReprise.mockReturnValue({
      data: resposta,
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useAbrirReprise>);

    await renderTela();

    expect(screen.getByText('Você viu tudo isso em dezembro?')).toBeTruthy();
    expect(
      screen.getByText('Eles continuam nas Sessões vistas, com a nota.'),
    ).toBeTruthy();
    expect(mockMutate).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Ver a reprise' }));
    expect(mockConferirMutateAsync).toHaveBeenCalledWith({
      tipo: 'mes',
      inicio: '2026-12-01',
      fora: entradas.map((e) => e.id),
    });
  });
});
