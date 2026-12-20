import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import {
  useEstadoTitulo,
  useSalvarNota,
  type WatchEntryRow,
} from '../../../src/dados/consultas/avaliacoes';
import {
  useTituloDetalhes,
  type DetalhesTitulo,
} from '../../../src/dados/consultas/titulo';
import {
  dataHojeIso,
  formatarIsoParaBr,
  MAX_COMENTARIO_CARACTERES,
} from '../../../src/dominio/avaliacoes';
import { ThemeProvider } from '../../../src/temas/ThemeProvider';
import * as responsivo from '../../../src/temas/useResponsivo';
import NotaScreen from '../[tipo]/[id]';

const mockBack = jest.fn();
const mockReplace = jest.fn();
const mockCanGoBack = jest.fn();
const mockUseLocalSearchParams = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-router', () => ({
  useRouter: () => ({
    back: mockBack,
    replace: mockReplace,
    canGoBack: mockCanGoBack,
  }),
  useLocalSearchParams: () => mockUseLocalSearchParams(),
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

jest.mock('../../../src/dados/consultas/titulo', () => {
  const actual = jest.requireActual('../../../src/dados/consultas/titulo');
  return {
    converterTipoRotaParaMedia: actual.converterTipoRotaParaMedia,
    useTituloDetalhes: jest.fn(),
  };
});

jest.mock('../../../src/dados/consultas/avaliacoes', () => ({
  useEstadoTitulo: jest.fn(),
  useSalvarNota: jest.fn(),
}));

const mockUseTituloDetalhes = useTituloDetalhes as jest.MockedFunction<
  typeof useTituloDetalhes
>;
const mockUseEstadoTitulo = useEstadoTitulo as jest.MockedFunction<
  typeof useEstadoTitulo
>;
const mockUseSalvarNota = useSalvarNota as jest.MockedFunction<typeof useSalvarNota>;

const OPPENHEIMER: DetalhesTitulo = {
  mediaType: 'movie',
  tmdbId: 872585,
  imdbId: 'tt15398776',
  title: 'Oppenheimer',
  year: 2023,
  endYear: null,
  runtimeMinutes: 181,
  seasonCount: null,
  directorOrCreator: 'Christopher Nolan',
  genres: ['Drama'],
  posterPath: null,
  backdropPath: null,
  tmdbVoteAverage: 8.1,
  overview: 'Sinopse',
  overviewNeedsTranslation: false,
  cast: [],
  seasons: [],
  reviews: [],
};

const PEAKY_BLINDERS: DetalhesTitulo = {
  mediaType: 'tv',
  tmdbId: 60574,
  imdbId: 'tt2442560',
  title: 'Peaky Blinders',
  year: 2013,
  endYear: 2022,
  runtimeMinutes: null,
  seasonCount: 3,
  directorOrCreator: 'Steven Knight',
  genres: ['Drama'],
  posterPath: null,
  backdropPath: null,
  tmdbVoteAverage: 8.5,
  overview: 'Sinopse',
  overviewNeedsTranslation: false,
  cast: [],
  seasons: [
    { seasonNumber: 1, name: 'Temporada 1', year: 2013, episodeCount: 6 },
    { seasonNumber: 2, name: 'Temporada 2', year: 2014, episodeCount: 6 },
    { seasonNumber: 3, name: 'Temporada 3', year: 2016, episodeCount: 6 },
  ],
  reviews: [],
};

async function renderizarModal() {
  return render(
    <ThemeProvider>
      <NotaScreen />
    </ThemeProvider>,
  );
}

describe('Tela 5 · Dar nota (app/nota/[tipo]/[id].tsx)', () => {
  let mockMutateAsync: jest.Mock;

  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    jest.spyOn(responsivo, 'useResponsivo').mockReturnValue({
      largura: 390,
      altura: 844,
      ehDesktop: false,
      ehTelaLarga: false,
    });

    mockCanGoBack.mockReturnValue(true);
    mockUseLocalSearchParams.mockReturnValue({ tipo: 'filme', id: '872585' });
    mockMutateAsync = jest.fn().mockResolvedValue(undefined);

    mockUseTituloDetalhes.mockReturnValue({
      data: OPPENHEIMER,
      isLoading: false,
      isPending: false,
      isError: false,
    } as unknown as ReturnType<typeof useTituloDetalhes>);

    mockUseEstadoTitulo.mockReturnValue({
      registros: [],
      naLista: false,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });

    mockUseSalvarNota.mockReturnValue({
      mutateAsync: mockMutateAsync,
      isPending: false,
    } as unknown as ReturnType<typeof useSalvarNota>);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('mantém "Salvar nota" desabilitado até selecionar estrela, salva nota e volta (N1, N5)', async () => {
    await renderizarModal();

    expect(screen.getByText('Sua nota')).toBeTruthy();
    expect(screen.getByText('Oppenheimer · filme de 2023')).toBeTruthy();
    expect(screen.getByText('–')).toBeTruthy();

    const botaoSalvarInicial = screen.getByRole('button', { name: 'Salvar nota' });
    expect(botaoSalvarInicial.props.accessibilityState?.disabled).toBe(true);

    await fireEvent.press(screen.getByRole('button', { name: 'Nota 8' }));

    expect(screen.getByText('8')).toBeTruthy();
    const botaoSalvar = screen.getByRole('button', { name: 'Salvar nota' });
    expect(botaoSalvar.props.accessibilityState?.disabled).toBe(false);

    const campoComentario = screen.getByLabelText('Comentário geral (opcional)');
    await fireEvent.changeText(campoComentario, 'Trilha incrível');

    // Seleciona detalhes opcionais e limpa um tocando novamente na mesma estrela
    await fireEvent.press(screen.getByRole('button', { name: 'Enredo: 5 de 5' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Atuação: 4 de 5' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Atuação: 4 de 5' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Imagem e som: 5 de 5' }));

    await fireEvent.press(botaoSalvar);

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({
        mediaType: 'movie',
        tmdbId: 872585,
        temporada: null,
        nota: 8,
        comentario: 'Trilha incrível',
        dataIso: dataHojeIso(),
        scoreStory: 5,
        scoreActing: null,
        scoreAudiovisual: 5,
      });
    });
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  test('Cancelar fecha sem salvar alterações (N5)', async () => {
    await renderizarModal();

    await fireEvent.press(screen.getByRole('button', { name: 'Nota 9' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));

    expect(mockMutateAsync).not.toHaveBeenCalled();
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  test('em série, abre na temporada informada por query e recarrega dados ao alternar entre Série inteira e temporadas (N4)', async () => {
    mockUseLocalSearchParams.mockReturnValue({
      tipo: 'serie',
      id: '60574',
      temporada: '2',
    });
    mockUseTituloDetalhes.mockReturnValue({
      data: PEAKY_BLINDERS,
      isLoading: false,
      isPending: false,
      isError: false,
    } as unknown as ReturnType<typeof useTituloDetalhes>);

    const registrosSerie: WatchEntryRow[] = [
      {
        id: 'w-serie',
        user_id: 'u1',
        media_type: 'tv',
        tmdb_id: 60574,
        season_number: null,
        score: 9,
        score_story: null,
        score_acting: null,
        score_audiovisual: null,
        comment: 'Série excelente',
        watched_on: '2026-12-10',
        created_at: '',
        updated_at: '',
      },
      {
        id: 'w-t2',
        user_id: 'u1',
        media_type: 'tv',
        tmdb_id: 60574,
        season_number: 2,
        score: 7,
        score_story: 4,
        score_acting: 5,
        score_audiovisual: null,
        comment: 'Boa temporada 2',
        watched_on: '2026-12-15',
        created_at: '',
        updated_at: '',
      },
    ];

    mockUseEstadoTitulo.mockReturnValue({
      registros: registrosSerie,
      naLista: false,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });

    await renderizarModal();

    expect(screen.getByText('Peaky Blinders · temporada 2')).toBeTruthy();
    expect(screen.getByText('7')).toBeTruthy();
    expect(screen.getByDisplayValue('Boa temporada 2')).toBeTruthy();
    expect(screen.getByDisplayValue('15/12/2026')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Série inteira' }));

    expect(screen.getByText('Peaky Blinders · série inteira')).toBeTruthy();
    expect(screen.getByText('9')).toBeTruthy();
    expect(screen.getByDisplayValue('Série excelente')).toBeTruthy();
    expect(screen.getByDisplayValue('10/12/2026')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'T1' }));
    expect(screen.getByText('Peaky Blinders · temporada 1')).toBeTruthy();
    expect(screen.getByText('–')).toBeTruthy();
    expect(screen.getByDisplayValue('')).toBeTruthy();
  });

  test('valida data inválida no formato BR, abre Date Picker e valida comentário > 5000 caracteres (N2, N3)', async () => {
    await renderizarModal();

    await fireEvent.press(screen.getByRole('button', { name: 'Nota 7' }));
    await fireEvent.changeText(screen.getByLabelText('Assistido em'), '01/01/2099');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar nota' }));

    expect(
      screen.getByText('Informe uma data válida no formato DD/MM/AAAA (não futura).'),
    ).toBeTruthy();
    expect(mockMutateAsync).not.toHaveBeenCalled();

    // Abre o Date Picker e escolhe Hoje
    await fireEvent.press(
      screen.getByRole('button', { name: 'Abrir calendário para escolher data' }),
    );
    expect(screen.getByTestId('datepicker-modal')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Hoje' }));
    expect(screen.getByDisplayValue(formatarIsoParaBr(dataHojeIso()))).toBeTruthy();

    await fireEvent.changeText(
      screen.getByLabelText('Comentário geral (opcional)'),
      'x'.repeat(MAX_COMENTARIO_CARACTERES + 1),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar nota' }));

    expect(
      screen.getByText('O comentário deve ter no máximo 5.000 caracteres.'),
    ).toBeTruthy();
    expect(mockMutateAsync).not.toHaveBeenCalled();
  });
});
