import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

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
jest.mock('../../src/dados/consultas/perfil', () => ({
  usePerfil: () => ({ ehDiretor: false }),
}));
jest.mock('../../src/dados/sessao', () => ({
  useSession: () => ({ sessao: { user: { id: 'u1' } } }),
}));
jest.mock('../../src/componentes/ShellWeb', () => ({
  ShellWeb: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('../../src/dados/consultas/conversa', () => ({
  useAcoesGrupo: () => ({ marcarLido: jest.fn().mockResolvedValue(undefined) }),
  usePedidosGrupo: () => ({ pedidos: [] }),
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

test('apaga só a própria mensagem, com confirmação', async () => {
  const apagar = jest.fn().mockResolvedValue(true);
  const editar = jest.fn().mockResolvedValue(true);
  const msg = (id: string, userId: string) => ({
    id,
    userId,
    nome: userId,
    avatarUrl: null,
    texto: id,
    enviadaEm: new Date().toISOString(),
    editada: false,
    apagada: id === 'velha',
  });
  (useGrupos as jest.Mock).mockReturnValue({
    grupos: [{ id: 'g1', nome: 'Terror', aprovado: true, souMembro: true }],
  });
  (useMembrosGrupo as jest.Mock).mockReturnValue({ membros: [], refetch: jest.fn() });
  (useSalaGrupo as jest.Mock).mockReturnValue({
    mensagens: [msg('minha', 'u1'), msg('alheia', 'u2'), msg('velha', 'u1')],
    presentes: 1,
    conectado: true,
    enviar: jest.fn(),
    editar,
    apagar,
    carregarAnteriores: jest.fn(),
  });
  await render(
    <ThemeProvider>
      <GrupoScreen />
    </ThemeProvider>,
  );

  expect(screen.getByText('Mensagem apagada')).toBeTruthy();
  expect(screen.getAllByRole('button', { name: /^Excluir/ })).toHaveLength(1);
  expect(screen.getAllByRole('button', { name: 'Editar mensagem' })).toHaveLength(1);
  await fireEvent.press(screen.getByRole('button', { name: 'Excluir mensagem' }));
  expect(apagar).not.toHaveBeenCalled();
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: 'Confirmar exclusão' }));
  });
  expect(apagar).toHaveBeenCalledWith('minha');

  await fireEvent.press(screen.getByRole('button', { name: 'Editar mensagem' }));
  expect(screen.getByLabelText('Mensagem').props.value).toBe('minha');
  await fireEvent.changeText(screen.getByLabelText('Mensagem'), 'corrigida');
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));
  });
  expect(editar).toHaveBeenCalledWith('minha', 'corrigida');
});
