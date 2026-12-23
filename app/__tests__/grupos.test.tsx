import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { useAcoesGrupo, useGrupos, type Grupo } from '../../src/dados/consultas/conversa';
import { usePerfil } from '../../src/dados/consultas/perfil';
import { ThemeProvider } from '../../src/temas/ThemeProvider';
import GruposScreen from '../grupos';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn(), canGoBack: () => true }),
  useFocusEffect: jest.fn(),
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('../../src/dados/consultas/conversa', () => ({
  useGrupos: jest.fn(),
  useAcoesGrupo: jest.fn(),
}));
jest.mock('../../src/dados/consultas/perfil', () => ({ usePerfil: jest.fn() }));
jest.mock('../../src/dados/sessao', () => ({
  useSession: () => ({ sessao: { user: { id: 'eu' } } }),
}));

const acoes = {
  criar: jest.fn().mockResolvedValue(undefined),
  entrar: jest.fn().mockResolvedValue(undefined),
  sair: jest.fn(),
  aprovar: jest.fn().mockResolvedValue(undefined),
  apagar: jest.fn().mockResolvedValue(undefined),
};
const grupo = (extra: Partial<Grupo> = {}): Grupo => ({
  id: 'g1',
  nome: 'Terror',
  criadoPor: 'outro',
  criador: 'Bia',
  aprovado: false,
  membros: 1,
  souMembro: false,
  ...extra,
});

async function abrir(grupos: Grupo[], ehDiretor = false) {
  (useGrupos as jest.Mock).mockReturnValue({
    grupos,
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
  });
  (useAcoesGrupo as jest.Mock).mockReturnValue(acoes);
  (usePerfil as jest.Mock).mockReturnValue({ ehDiretor });
  await render(
    <ThemeProvider>
      <GruposScreen />
    </ThemeProvider>,
  );
}

beforeEach(() => jest.clearAllMocks());

test('cria o grupo e recusa nome curto', async () => {
  await abrir([]);
  await fireEvent.changeText(screen.getByLabelText('Nome do grupo'), 'ab');
  await fireEvent.press(screen.getByRole('button', { name: 'Criar grupo' }));
  expect(acoes.criar).not.toHaveBeenCalled();
  expect(screen.getByText('O nome precisa ter de 3 a 60 caracteres.')).toBeTruthy();

  await fireEvent.changeText(screen.getByLabelText('Nome do grupo'), ' Terror ');
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: 'Criar grupo' }));
  });
  expect(acoes.criar).toHaveBeenCalledWith('Terror');
});

test('pendente mostra Aguardando aprovação e só o Diretor aprova', async () => {
  await abrir([grupo({ criadoPor: 'eu', souMembro: true })]);
  expect(screen.getByText(/Aguardando aprovação/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Aprovar Terror' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Abrir Terror' })).toBeNull();
});

test('Diretor aprova; recusar pede confirmação', async () => {
  await abrir([grupo()], true);
  await fireEvent.press(screen.getByRole('button', { name: 'Aprovar Terror' }));
  expect(acoes.aprovar).toHaveBeenCalledWith('g1');
  await fireEvent.press(screen.getByRole('button', { name: 'Recusar Terror' }));
  expect(acoes.apagar).not.toHaveBeenCalled();
  await fireEvent.press(
    screen.getByRole('button', { name: 'Confirmar recusa de Terror' }),
  );
  expect(acoes.apagar).toHaveBeenCalledWith('g1');
});
