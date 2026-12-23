import React from 'react';
import { render, screen } from '@testing-library/react-native';

import {
  useGrupos,
  useMembrosGrupo,
  useSalaGrupo,
} from '../../src/dados/consultas/conversa';
import { ThemeProvider } from '../../src/temas/ThemeProvider';
import GrupoScreen from '../grupo/[id]';

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), replace: jest.fn(), canGoBack: () => true }),
  useLocalSearchParams: () => ({ id: 'g1' }),
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('../../src/dados/consultas/conversa', () => ({
  useGrupos: jest.fn(),
  useMembrosGrupo: jest.fn(),
  useSalaGrupo: jest.fn(),
}));

test('o topo do chat mostra a capa, o título e as pessoas do grupo', async () => {
  (useGrupos as jest.Mock).mockReturnValue({
    grupos: [
      {
        id: 'g1',
        nome: 'Terror',
        aprovado: true,
        souMembro: true,
        titulo: 'Dark',
        posterPath: '/dark.jpg',
      },
    ],
    isLoading: false,
  });
  (useSalaGrupo as jest.Mock).mockReturnValue({
    mensagens: [],
    presentes: 1,
    conectado: true,
    enviar: jest.fn(),
  });
  (useMembrosGrupo as jest.Mock).mockReturnValue({
    membros: [
      { userId: 'u1', nome: 'Ana', avatarUrl: null },
      { userId: 'u2', nome: 'Bia', avatarUrl: null },
    ],
    refetch: jest.fn(),
  });

  await render(
    <ThemeProvider>
      <GrupoScreen />
    </ThemeProvider>,
  );

  expect(screen.getByLabelText('Capa de Dark')).toBeTruthy();
  expect(screen.getByText('Dark')).toBeTruthy();
  expect(screen.getByText('2 pessoas no grupo')).toBeTruthy();
  expect(screen.getByText('Ana')).toBeTruthy();
  expect(screen.getByText('Bia')).toBeTruthy();
});
