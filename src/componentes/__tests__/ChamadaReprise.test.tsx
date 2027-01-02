import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { useChamadaRepriseBilheteria } from '../../dados/consultas/reprise';
import { criarPeriodoReprise } from '../../dominio/reprise';
import { ThemeProvider } from '../../temas/ThemeProvider';
import { ChamadaReprise, chaveDispensarChamadaReprise } from '../ChamadaReprise';

const mockPush = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

jest.mock('../../dados/sessao', () => ({
  useSessionOpcional: () => ({
    sessao: { user: { id: 'u1' } },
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
  beforeEach(async () => {
    await AsyncStorage.clear();
    mockPush.mockReset();
  });

  test('não renderiza nada quando não há chamada ativa', async () => {
    mockUseChamada.mockReturnValue({
      data: null,
    } as ReturnType<typeof useChamadaRepriseBilheteria>);

    await renderChamada();
    expect(screen.queryByTestId('chamada-reprise-bilheteria')).toBeNull();
  });

  test('renderiza chamada da reprise anual, oculta dispensar antes de assistir e navega ao tocar Assistir ou Ver todas', async () => {
    mockUseChamada.mockReturnValue({
      data: {
        periodo: criarPeriodoReprise('ano', 2026),
        totalCenas: 9,
        resumoSubtitulo: '9 cenas com tudo que você assistiu no ano.',
        jaVista: false,
      },
    } as ReturnType<typeof useChamadaRepriseBilheteria>);

    await renderChamada();

    await waitFor(() => {
      expect(screen.getByText('Reprise 2026')).toBeTruthy();
    });
    expect(screen.getByText('9 cenas com tudo que você assistiu no ano.')).toBeTruthy();
    expect(screen.queryByText('Não mostrar mais')).toBeNull();

    await fireEvent.press(screen.getByText('Assistir'));
    expect(mockPush).toHaveBeenCalledWith('/reprise/ano/2026');

    await fireEvent.press(screen.getByText('Ver todas'));
    expect(mockPush).toHaveBeenCalledWith('/listas?reprises=1');
  });

  test('depois de assistida, permite marcar Não mostrar mais e persiste ocultação', async () => {
    mockUseChamada.mockReturnValue({
      data: {
        periodo: criarPeriodoReprise('ano', 2026),
        totalCenas: 9,
        resumoSubtitulo: '9 cenas com tudo que você assistiu no ano.',
        jaVista: true,
      },
    } as ReturnType<typeof useChamadaRepriseBilheteria>);

    const tela = await renderChamada();

    await waitFor(() => {
      expect(screen.getByText('Não mostrar mais')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Não mostrar mais'));

    expect(screen.queryByTestId('chamada-reprise-bilheteria')).toBeNull();
    expect(
      await AsyncStorage.getItem(chaveDispensarChamadaReprise('u1', '2026-01-01')),
    ).toBe('1');

    await tela.unmount();

    await renderChamada();
    await waitFor(() => {
      expect(screen.queryByTestId('chamada-reprise-bilheteria')).toBeNull();
    });
  });
});
