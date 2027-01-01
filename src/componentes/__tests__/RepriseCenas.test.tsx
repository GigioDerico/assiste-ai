import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import {
  calcularReprise,
  criarPeriodoReprise,
  DURACAO_CENA_REPRISE_MS,
  type DadosReprise,
  type EntradaReprise,
} from '../../dominio/reprise';
import { LISTA_TEMAS } from '../../temas/indice';
import { temaNeutro } from '../../temas/neutro';
import { ThemeProvider } from '../../temas/ThemeProvider';
import type { Tema } from '../../temas/tokens';
import { useReduzirMovimento } from '../../temas/useReduzirMovimento';
import { RepriseCenas } from '../RepriseCenas';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('../../temas/useReduzirMovimento', () => ({
  useReduzirMovimento: jest.fn(() => false),
}));

jest.mock('../../temas/useResponsivo', () => ({
  useResponsivo: jest.fn(() => ({
    largura: 390,
    altura: 844,
    ehMobile: true,
    ehTablet: false,
    ehDesktop: false,
    ehTelaLarga: false,
  })),
}));

const mockUseReduzirMovimento = useReduzirMovimento as jest.MockedFunction<
  typeof useReduzirMovimento
>;

async function renderComTema(ui: React.ReactElement, tema: Tema = temaNeutro) {
  return render(<ThemeProvider temas={{ neutro: tema }}>{ui}</ThemeProvider>);
}

function criarDadosMesCompleto(): DadosReprise {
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
      runtimeMinutes: 130,
      seasonCount: null,
      genres: ['Drama'],
    },
    {
      id: 'm2',
      mediaType: 'movie',
      tmdbId: 20,
      seasonNumber: null,
      title: 'Cartas para o Farol',
      year: 2023,
      posterPath: '/farol.jpg',
      watchedOn: '2026-12-08',
      score: 8,
      scoreStory: null,
      scoreActing: null,
      scoreAudiovisual: null,
      runtimeMinutes: 110,
      seasonCount: null,
      genres: ['Romance'],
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
  ];
  return calcularReprise(dezembro, entradas, {
    duracoesTemporadas: new Map([
      ['30:2', { minutos: 360, episodiosComDuracao: 6, episodios: 6 }],
    ]),
  });
}

describe('RepriseCenas', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockUseReduzirMovimento.mockReturnValue(false);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('avança sozinha a cada 7s, pausa, volta, não passa na última e anuncia para leitor de tela', async () => {
    const dezembro = criarPeriodoReprise('mes', 2026, 12);
    const dados = criarDadosMesCompleto();
    const aoFechar = jest.fn();

    await renderComTema(
      <RepriseCenas dados={dados} periodo={dezembro} aoFechar={aoFechar} />,
    );

    expect(screen.getByTestId('reprise-contador').props.children).toBe('1 de 6');
    expect(screen.getByTestId('reprise-contador').props.accessibilityLabel).toContain(
      'Cena 1 de 6.',
    );

    // Avança sozinha após 7 segundos para a cena 2 (Filmes)
    await act(async () => {
      jest.advanceTimersByTime(DURACAO_CENA_REPRISE_MS);
    });
    expect(screen.getByTestId('reprise-contador').props.children).toBe('2 de 6');
    expect(screen.getByText('filmes')).toBeTruthy();

    // Pausa na cena 2 e garante que não avança sozinha
    await fireEvent.press(screen.getByLabelText('Pausar'));
    expect(screen.getByLabelText('Continuar')).toBeTruthy();
    await act(async () => {
      jest.advanceTimersByTime(DURACAO_CENA_REPRISE_MS * 2);
    });
    expect(screen.getByTestId('reprise-contador').props.children).toBe('2 de 6');

    // Volta tocando na zona esquerda -> cena 1
    await fireEvent.press(screen.getByTestId('reprise-zona-voltar'));
    expect(screen.getByTestId('reprise-contador').props.children).toBe('1 de 6');

    // Avança tocando na zona direita até a última cena (6 de 6)
    for (let i = 0; i < 5; i += 1) {
      await fireEvent.press(screen.getByTestId('reprise-zona-avancar'));
    }
    expect(screen.getByTestId('reprise-contador').props.children).toBe('6 de 6');
    expect(screen.getByText('E foi assim')).toBeTruthy();
    expect(screen.queryByLabelText('Pausar')).toBeNull();

    // Última cena não avança sozinha nem fecha
    await act(async () => {
      jest.advanceTimersByTime(DURACAO_CENA_REPRISE_MS * 3);
    });
    expect(screen.getByTestId('reprise-contador').props.children).toBe('6 de 6');
    expect(aoFechar).not.toHaveBeenCalled();

    // Ver de novo retorna à cena 1
    await fireEvent.press(screen.getByLabelText('Ver de novo'));
    expect(screen.getByTestId('reprise-contador').props.children).toBe('1 de 6');

    // Fechar aciona callback
    await fireEvent.press(screen.getByLabelText('Fechar'));
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  test('com menos movimento ligado começa pausada e não avança sozinha', async () => {
    mockUseReduzirMovimento.mockReturnValue(true);
    const dezembro = criarPeriodoReprise('mes', 2026, 12);
    const dados = criarDadosMesCompleto();

    await renderComTema(
      <RepriseCenas dados={dados} periodo={dezembro} aoFechar={jest.fn()} />,
    );

    expect(screen.getByLabelText('Continuar')).toBeTruthy();
    await act(async () => {
      jest.advanceTimersByTime(DURACAO_CENA_REPRISE_MS * 3);
    });
    expect(screen.getByTestId('reprise-contador').props.children).toBe('1 de 6');
  });

  test('renderiza todas as 9 cenas do ano e funciona nos 4 temas', async () => {
    const ano = criarPeriodoReprise('ano', 2026);
    const entradas: EntradaReprise[] = Array.from({ length: 10 }, (_, idx) => ({
      id: `id-${idx}`,
      mediaType: idx < 8 ? 'movie' : 'tv',
      tmdbId: 100 + idx,
      seasonNumber: idx < 8 ? null : 1,
      title: `Obra ${idx + 1}`,
      year: 2026,
      posterPath: `/p${idx}.jpg`,
      watchedOn: `2026-${String((idx % 12) + 1).padStart(2, '0')}-10`,
      score: 10 - (idx % 3),
      scoreStory: 5,
      scoreActing: 4,
      scoreAudiovisual: 5,
      runtimeMinutes: idx < 8 ? 120 : null,
      seasonCount: idx < 8 ? null : 1,
      genres: idx % 2 === 0 ? ['Drama', 'Suspense'] : ['Comédia'],
    }));
    const dadosAno = calcularReprise(ano, entradas, {
      duracoesTemporadas: new Map([
        ['108:1', { minutos: 300, episodiosComDuracao: 6, episodios: 6 }],
        ['109:1', { minutos: 300, episodiosComDuracao: 6, episodios: 6 }],
      ]),
    });

    for (const tema of LISTA_TEMAS) {
      const { unmount } = await renderComTema(
        <RepriseCenas dados={dadosAno} periodo={ano} aoFechar={jest.fn()} />,
        tema,
      );
      expect(screen.getByTestId('reprise-contador').props.children).toBe('1 de 9');
      expect(screen.getByText('Reprise 2026')).toBeTruthy();

      for (let i = 0; i < 4; i += 1) {
        await fireEvent.press(screen.getByTestId('reprise-zona-avancar'));
      }
      expect(screen.getByTestId('reprise-contador').props.children).toBe('5 de 9');
      await fireEvent.press(screen.getByTestId('reprise-zona-avancar'));
      expect(screen.getByTestId('reprise-contador').props.children).toBe('6 de 9');
      expect(screen.getByText('Drama')).toBeTruthy();

      await unmount();
    }
  });
});
