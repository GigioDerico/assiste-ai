import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import {
  useAcoesGrupo,
  useGrupos,
  type Grupo,
} from '../../../src/dados/consultas/conversa';
import { useBusca } from '../../../src/dados/consultas/busca';
import { usePerfil } from '../../../src/dados/consultas/perfil';
import { ThemeProvider } from '../../../src/temas/ThemeProvider';
import CineclubeScreen from '../cineclube';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn(), canGoBack: () => true }),
  useFocusEffect: jest.fn(),
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../../../src/componentes/NaSalaAgora', () => ({
  NaSalaAgora: () => null,
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('../../../src/dados/consultas/conversa', () => ({
  useGrupos: jest.fn(),
  useAcoesGrupo: jest.fn(),
}));
jest.mock('../../../src/dados/consultas/busca', () => ({ useBusca: jest.fn() }));
jest.mock('../../../src/dados/consultas/perfil', () => ({ usePerfil: jest.fn() }));
jest.mock('../../../src/dados/sessao', () => ({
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
  titulo: 'Dark',
  posterPath: null,
  mediaType: 'tv',
  tmdbId: 70523,
  ultimaTexto: null,
  ultimaAutor: null,
  ultimaEm: null,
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
  (useBusca as jest.Mock).mockReturnValue({
    data: [
      { kind: 'person', id: 9, title: 'Alguém', year: null },
      { kind: 'tv', id: 70523, title: 'Dark', year: 2017 },
    ],
  });
  await render(
    <ThemeProvider>
      <CineclubeScreen />
    </ThemeProvider>,
  );
}

beforeEach(() => jest.clearAllMocks());

test('o grupo precisa de um título e de um nome válido', async () => {
  await abrir([]);
  const criarGrupo = async () => {
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Criar grupo' }));
    });
  };
  await fireEvent.changeText(screen.getByLabelText('Nome do grupo'), ' Terror ');
  await criarGrupo();
  expect(acoes.criar).not.toHaveBeenCalled();
  expect(screen.getByText('Escolha o filme ou a série do grupo.')).toBeTruthy();

  await fireEvent.changeText(screen.getByLabelText('Filme ou série'), 'dark');
  expect(screen.queryByText(/Alguém/)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Escolher Dark' }));
  await fireEvent.changeText(screen.getByLabelText('Nome do grupo'), 'ab');
  await criarGrupo();
  expect(screen.getByText('O nome precisa ter de 3 a 60 caracteres.')).toBeTruthy();

  await fireEvent.changeText(screen.getByLabelText('Nome do grupo'), ' Terror ');
  await criarGrupo();
  expect(acoes.criar).toHaveBeenCalledWith({
    nome: 'Terror',
    mediaType: 'tv',
    tmdbId: 70523,
  });
});

test('o grupo mostra o título a que pertence', async () => {
  await abrir([grupo({ aprovado: true })]);
  expect(screen.getByText('Dark')).toBeTruthy();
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

test('separa meus grupos, os para explorar e os pendentes', async () => {
  await abrir(
    [
      grupo({
        id: 'm',
        nome: 'Meu',
        aprovado: true,
        souMembro: true,
        ultimaTexto: 'que final!',
        ultimaAutor: 'Bia',
        ultimaEm: new Date().toISOString(),
      }),
      grupo({ id: 'e', nome: 'Outro', aprovado: true }),
      grupo({ id: 'p', nome: 'Novo' }),
    ],
    true,
  );
  expect(screen.getByText('Meus grupos')).toBeTruthy();
  expect(screen.getByText('Explorar grupos')).toBeTruthy();
  expect(screen.getByText('Pendentes de aprovação')).toBeTruthy();
  expect(screen.getByText(/Bia: que final!/)).toBeTruthy();
});
