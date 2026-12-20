import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { useEnviarReporte } from '../../src/dados/consultas/reportes';
import { ThemeProvider } from '../../src/temas/ThemeProvider';
import ReportarScreen from '../reportar';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-router', () => ({
  useRouter: () => ({
    back: jest.fn(),
    replace: jest.fn(),
    push: jest.fn(),
    canGoBack: () => true,
  }),
  useLocalSearchParams: () => ({ tela: 'Bilheteria' }),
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

jest.mock('../../src/componentes/ShellWeb', () => ({
  ShellWeb: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('../../src/dados/consultas/reportes', () => ({
  coletarDadosAparelho: () => ({ tema: 'neutro' }),
  escolherPrintReporte: jest.fn(),
  useEnviarReporte: jest.fn(),
}));

describe('Reportar um problema (app/reportar.tsx)', () => {
  const mockMutate = jest.fn();

  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    mockMutate.mockResolvedValue({ id: 12 });
    (useEnviarReporte as jest.Mock).mockReturnValue({
      mutateAsync: mockMutate,
      isPending: false,
    });
  });

  test('bloqueia envio com 9 caracteres e envia com 10, exibindo o n\u00famero do reporte', async () => {
    await render(
      <ThemeProvider>
        <ReportarScreen />
      </ThemeProvider>,
    );

    expect(screen.getByLabelText('Em que tela').props.value).toBe('Bilheteria');

    await fireEvent.changeText(screen.getByLabelText('O que aconteceu'), '123456789');
    expect(
      screen.getByText('Falta 1 caractere para liberar o envio (m\u00ednimo 10).'),
    ).toBeTruthy();
    const botaoBloqueado = screen.getByRole('button', { name: 'Enviar reporte' });
    expect(botaoBloqueado.props.accessibilityState?.disabled).toBe(true);

    await fireEvent.changeText(screen.getByLabelText('O que aconteceu'), '1234567890');
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar reporte' }));

    await waitFor(() => {
      expect(mockMutate).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByText('Obrigado! Reporte n\u00ba 12 enviado.')).toBeTruthy();
  });
});
