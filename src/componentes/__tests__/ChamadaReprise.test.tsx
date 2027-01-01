import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { useChamadaRepriseBilheteria } from '../../dados/consultas/reprise';
import { criarPeriodoReprise } from '../../dominio/reprise';
import { ThemeProvider } from '../../temas/ThemeProvider';
import { ChamadaReprise } from '../ChamadaReprise';

const mockPush = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

jest.mock('../../dados/consultas/reprise', () => ({
  useChamadaRepriseBilheteria: jest.fn(),
}));

const mockUseChamada = useChamadaRepriseBilheteria as jest.MockedFunction<
  typeof useChamadaRepriseBilheteria
>;

async function renderChamada() {
  return render(
    <ThemeProvider>
      <ChamadaReprise />
    </ThemeProvider>,
  );
}

describe('ChamadaReprise', () => {
  beforeEach(() => {
    mockPush.mockReset();
  });

  test('não renderiza nada quando não há chamada ativa', async () => {
    mockUseChamada.mockReturnValue({
      data: null,
    } as ReturnType<typeof useChamadaRepriseBilheteria>);

    await renderChamada();
    expect(screen.queryByTestId('chamada-reprise-bilheteria')).toBeNull();
  });

  test('renderiza chamada da reprise do mês e navega ao tocar Assistir ou Ver todas', async () => {
    mockUseChamada.mockReturnValue({
      data: {
        periodo: criarPeriodoReprise('mes', 2026, 12),
        totalCenas: 6,
        resumoSubtitulo: '6 cenas com o que você viu no mês.',
        jaVista: false,
      },
    } as ReturnType<typeof useChamadaRepriseBilheteria>);

    await renderChamada();

    expect(screen.getByText('Sua reprise de dezembro')).toBeTruthy();
    expect(screen.getByText('6 cenas com o que você viu no mês.')).toBeTruthy();

    await fireEvent.press(screen.getByText('Assistir'));
    expect(mockPush).toHaveBeenCalledWith('/reprise/mes/2026-12');

    await fireEvent.press(screen.getByText('Ver todas'));
    expect(mockPush).toHaveBeenCalledWith('/perfil');
  });
});
