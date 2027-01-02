import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';

import {
  useColecaoReprises,
  type ColecaoReprisesDados,
} from '../../dados/consultas/reprise';
import { criarPeriodoReprise } from '../../dominio/reprise';
import { ThemeProvider } from '../../temas/ThemeProvider';
import { ColecaoReprises } from '../ColecaoReprises';

const mockPush = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

jest.mock('../../temas/useResponsivo', () => ({
  useResponsivo: () => ({
    largura: 390,
    altura: 844,
    ehMobile: true,
    ehTablet: false,
    ehDesktop: false,
    ehTelaLarga: false,
  }),
}));

jest.mock('../../dados/consultas/reprise', () => ({
  useColecaoReprises: jest.fn(),
}));

const mockUseColecao = useColecaoReprises as jest.MockedFunction<
  typeof useColecaoReprises
>;

describe('ColecaoReprises', () => {
  beforeEach(() => {
    mockPush.mockReset();
  });

  test('exibe destaque do ano, mês atual bloqueado, mês disponível clicável e mês abaixo do mínimo', async () => {
    const dados: ColecaoReprisesDados = {
      anos: [
        {
          periodo: criarPeriodoReprise('ano', 2026),
          estado: 'disponivel',
          filmes: 118,
          series: 21,
          totalRegistros: 152,
          totalCenas: 9,
          tempoTexto: '406h',
          salva: true,
        },
      ],
      mesAtual: {
        periodo: criarPeriodoReprise('mes', 2027, 1),
        dataAbertura: '2027-02-01',
      },
      meses: [
        {
          periodo: criarPeriodoReprise('mes', 2026, 12),
          estado: 'disponivel',
          filmes: 14,
          series: 3,
          totalRegistros: 19,
          totalCenas: 6,
          tempoTexto: '48h',
          salva: true,
        },
        {
          periodo: criarPeriodoReprise('mes', 2026, 4),
          estado: 'abaixo_minimo',
          filmes: 2,
          series: 0,
          totalRegistros: 2,
          totalCenas: 6,
          tempoTexto: null,
          salva: false,
        },
      ],
    };

    mockUseColecao.mockReturnValue({
      data: dados,
    } as ReturnType<typeof useColecaoReprises>);

    await render(
      <ThemeProvider>
        <ColecaoReprises />
      </ThemeProvider>,
    );

    expect(screen.getByText('Suas reprises')).toBeTruthy();
    expect(screen.getByText('Reprise 2026')).toBeTruthy();
    expect(screen.getByText('9 cenas: 118 filmes, 21 séries e 406h.')).toBeTruthy();
    expect(screen.getByText('Abre em 1º de fevereiro')).toBeTruthy();
    expect(screen.getByText('14 filmes, 3 séries')).toBeTruthy();
    expect(screen.getByText('2 títulos. Abre com 3.')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Assistir Reprise 2026'));
    expect(mockPush).toHaveBeenCalledWith('/reprise/ano/2026');

    await fireEvent.press(
      screen.getByLabelText('Abrir Reprise de dezembro de 2026: 14 filmes, 3 séries'),
    );
    expect(mockPush).toHaveBeenCalledWith('/reprise/mes/2026-12');
  });

  test('no modo recolhivel começa compacto com o último mês e expande/recolhe ao tocar', async () => {
    const dados: ColecaoReprisesDados = {
      anos: [
        {
          periodo: criarPeriodoReprise('ano', 2026),
          estado: 'disponivel',
          filmes: 118,
          series: 21,
          totalRegistros: 152,
          totalCenas: 9,
          tempoTexto: '406h',
          salva: true,
        },
      ],
      mesAtual: {
        periodo: criarPeriodoReprise('mes', 2027, 1),
        dataAbertura: '2027-02-01',
      },
      meses: [
        {
          periodo: criarPeriodoReprise('mes', 2026, 12),
          estado: 'disponivel',
          filmes: 14,
          series: 3,
          totalRegistros: 19,
          totalCenas: 6,
          tempoTexto: '48h',
          salva: true,
        },
      ],
    };

    mockUseColecao.mockReturnValue({
      data: dados,
    } as ReturnType<typeof useColecaoReprises>);

    await render(
      <ThemeProvider>
        <ColecaoReprises recolhivel />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('colecao-reprises-faixa')).toBeTruthy();
    expect(screen.getByText('Sua reprise de dezembro')).toBeTruthy();
    expect(screen.queryByTestId('colecao-reprises')).toBeNull();

    await fireEvent.press(screen.getByText('Assistir'));
    expect(mockPush).toHaveBeenCalledWith('/reprise/mes/2026-12');

    await fireEvent.press(screen.getByText('Ver todas'));
    expect(screen.getByTestId('colecao-reprises')).toBeTruthy();
    expect(screen.getByText('Recolher')).toBeTruthy();

    await fireEvent.press(screen.getByText('Recolher'));
    expect(screen.getByTestId('colecao-reprises-faixa')).toBeTruthy();
  });

  test('no modo recolhivel com abertoInicial=true já começa expandido', async () => {
    const dados: ColecaoReprisesDados = {
      anos: [],
      mesAtual: {
        periodo: criarPeriodoReprise('mes', 2027, 1),
        dataAbertura: '2027-02-01',
      },
      meses: [],
    };

    mockUseColecao.mockReturnValue({
      data: dados,
    } as ReturnType<typeof useColecaoReprises>);

    await render(
      <ThemeProvider>
        <ColecaoReprises recolhivel abertoInicial />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('colecao-reprises')).toBeTruthy();
    expect(screen.getByText('Recolher')).toBeTruthy();
  });
});
