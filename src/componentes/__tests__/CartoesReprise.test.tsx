import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import {
  baixarArquivoReprise,
  compartilharArquivoReprise,
  prepararImagemReprise,
} from '../../dados/compartilharImagem';
import {
  calcularReprise,
  criarPeriodoReprise,
  type DadosReprise,
  type EntradaReprise,
} from '../../dominio/reprise';
import { ThemeProvider } from '../../temas/ThemeProvider';
import { CartoesReprise } from '../CartoesReprise';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('../../dados/compartilharImagem', () => ({
  prepararImagemReprise: jest.fn(),
  compartilharArquivoReprise: jest.fn(),
  baixarArquivoReprise: jest.fn(),
}));

const mockPreparar = prepararImagemReprise as jest.MockedFunction<
  typeof prepararImagemReprise
>;
const mockCompartilhar = compartilharArquivoReprise as jest.MockedFunction<
  typeof compartilharArquivoReprise
>;
const mockBaixar = baixarArquivoReprise as jest.MockedFunction<
  typeof baixarArquivoReprise
>;

function criarDadosDezembro(): DadosReprise {
  const dezembro = criarPeriodoReprise('mes', 2026, 12);
  const entradas: EntradaReprise[] = [
    {
      id: 'm1',
      mediaType: 'movie',
      tmdbId: 10,
      seasonNumber: null,
      title: 'Maré de Vidro',
      year: 2024,
      posterPath: '/mare.jpg',
      watchedOn: '2026-12-02',
      score: 10,
      scoreStory: 5,
      scoreActing: 5,
      scoreAudiovisual: 5,
      runtimeMinutes: 180,
      seasonCount: null,
      genres: ['Drama'],
    },
    {
      id: 's1',
      mediaType: 'tv',
      tmdbId: 30,
      seasonNumber: 2,
      title: 'Estação Penumbra',
      year: 2025,
      posterPath: '/penumbra.jpg',
      watchedOn: '2026-12-15',
      score: 9,
      scoreStory: 5,
      scoreActing: 4,
      scoreAudiovisual: 5,
      runtimeMinutes: null,
      seasonCount: 2,
      genres: ['Suspense'],
    },
    {
      id: 'm2',
      mediaType: 'movie',
      tmdbId: 20,
      seasonNumber: null,
      title: 'Cartas para o Farol',
      year: 2023,
      posterPath: '/farol.jpg',
      watchedOn: '2026-12-18',
      score: 8,
      scoreStory: null,
      scoreActing: null,
      scoreAudiovisual: null,
      runtimeMinutes: 120,
      seasonCount: null,
      genres: ['Romance'],
    },
  ];
  return calcularReprise(dezembro, entradas, {
    duracoesTemporadas: new Map([
      ['30:2', { minutos: 300, episodiosComDuracao: 6, episodios: 6 }],
    ]),
  });
}

describe('CartoesReprise', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPreparar.mockImplementation(async (_ref, altura, nomeArquivo) => ({
      altura,
      nomeArquivo: nomeArquivo ?? 'reprise.png',
    }));
    mockCompartilhar.mockResolvedValue('enviou');
    mockBaixar.mockResolvedValue(undefined);
  });

  test('alterna entre os 3 cartões, Story/Feed e chaves de nome e capa', async () => {
    const dezembro = criarPeriodoReprise('mes', 2026, 12);
    const dados = criarDadosDezembro();

    await render(
      <ThemeProvider>
        <CartoesReprise
          visivel
          dados={dados}
          periodo={dezembro}
          nomeUsuario="Marina"
          cenaInicial="resumo"
          aoFechar={jest.fn()}
        />
      </ThemeProvider>,
    );

    // Cartão Resumo Story mostra nome, melhor, endereço do app e poster
    expect(screen.getByText('Reprise de dezembro')).toBeTruthy();
    expect(screen.getByText('Marina')).toBeTruthy();
    expect(screen.getByText('Maré de Vidro')).toBeTruthy();
    expect(screen.getByText('assisteai.io')).toBeTruthy();
    expect(screen.getByTestId('cartao-reprise-poster')).toBeTruthy();

    // Desliga "Mostrar meu nome" -> nome some
    await fireEvent.press(screen.getByLabelText('Mostrar meu nome'));
    expect(screen.queryByText('Marina')).toBeNull();

    // Desliga "Mostrar a capa" -> troca imagem do TMDB por placeholder sem capa
    await fireEvent.press(screen.getByLabelText('Mostrar a capa'));
    expect(screen.queryByTestId('cartao-reprise-poster')).toBeNull();
    expect(screen.getByTestId('cartao-reprise-sem-capa')).toBeTruthy();

    // Muda para formato Feed (4:5) e pré-prepara com altura 1350
    await fireEvent.press(screen.getByText('Feed (4:5)'));
    await waitFor(() => {
      expect(mockPreparar).toHaveBeenCalledWith(
        expect.anything(),
        1350,
        'reprise-2026-12-resumo-feed.png',
      );
    });

    // Muda para cartão "O melhor"
    await fireEvent.press(screen.getByText('O melhor'));
    expect(screen.getByText('O melhor do mês')).toBeTruthy();

    // Muda para cartão "Tempo de tela"
    await fireEvent.press(screen.getByText('Tempo de tela'));
    expect(screen.getByText('Tempo de tela em dezembro')).toBeTruthy();
    expect(screen.getByText('10h')).toBeTruthy();
    expect(screen.getByText('Cada quadro é 1 hora.')).toBeTruthy();
  });

  test('envia pela folha de compartilhamento e oferece Baixar imagem de reserva', async () => {
    const dezembro = criarPeriodoReprise('mes', 2026, 12);
    const dados = criarDadosDezembro();

    await render(
      <ThemeProvider>
        <CartoesReprise
          visivel
          dados={dados}
          periodo={dezembro}
          nomeUsuario="Marina"
          cenaInicial="tempo"
          aoFechar={jest.fn()}
        />
      </ThemeProvider>,
    );

    // Tempo de tela não depende de capa -> pré-prepara automaticamente com altura 1920
    await waitFor(() => {
      expect(mockPreparar).toHaveBeenCalledWith(
        expect.anything(),
        1920,
        'reprise-2026-12-tempo-story.png',
      );
    });

    // Compartilhar chama folha do celular
    const botoesCompartilhar = screen.getAllByRole('button', { name: 'Compartilhar' });
    await fireEvent.press(botoesCompartilhar[0]);

    await waitFor(() => {
      expect(mockCompartilhar).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Pronto para publicar no app escolhido.')).toBeTruthy();
    });

    // Baixar imagem de reserva funciona diretamente
    await fireEvent.press(screen.getByRole('button', { name: 'Baixar imagem' }));
    await waitFor(() => {
      expect(mockBaixar).toHaveBeenCalledTimes(1);
      expect(
        screen.getByText('Imagem salva. Agora é só publicar onde quiser.'),
      ).toBeTruthy();
    });
  });
});
