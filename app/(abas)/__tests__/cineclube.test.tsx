import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import {
  useAcoesGrupo,
  useGrupos,
  type Grupo,
} from '../../../src/dados/consultas/conversa';
import { useBusca } from '../../../src/dados/consultas/busca';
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
jest.mock('../../../src/dados/sessao', () => ({
  useSession: () => ({ sessao: { user: { id: 'eu' } } }),
}));

const acoes = {
  criar: jest.fn().mockResolvedValue(undefined),
  entrar: jest.fn().mockResolvedValue(undefined),
  sair: jest.fn(),
  aprovar: jest.fn().mockResolvedValue(undefined),
  apagar: jest.fn().mockResolvedValue(undefined),
  pedir: jest.fn().mockResolvedValue(undefined),
  cancelarPedido: jest.fn().mockResolvedValue(undefined),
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
  ultimaAutorId: null,
  descricao: null,
  entrada: 'open',
  criadoEm: new Date().toISOString(),
  naoLidas: 0,
  pedi: false,
  pedidos: 0,
  amostra: [],
  ...extra,
});

async function abrir(grupos: Grupo[]) {
  (useGrupos as jest.Mock).mockReturnValue({
    grupos,
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
  });
  (useAcoesGrupo as jest.Mock).mockReturnValue(acoes);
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

const apertar = async (nome: string) => {
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: nome }));
  });
};

test('cria pelo diálogo, com título opcional e nome válido', async () => {
  await abrir([]);
  await apertar('Criar grupo');
  await fireEvent.changeText(screen.getByLabelText('Nome do grupo'), 'ab');
  await apertar('Enviar para aprovação');
  expect(screen.getByText('O nome precisa ter de 3 a 40 caracteres.')).toBeTruthy();
  expect(acoes.criar).not.toHaveBeenCalled();

  await fireEvent.changeText(screen.getByLabelText('Nome do grupo'), ' Terror ');
  await fireEvent.press(screen.getByRole('radio', { name: 'Com aprovação' }));
  await apertar('Enviar para aprovação');
  expect(acoes.criar).toHaveBeenCalledWith({
    nome: 'Terror',
    descricao: '',
    entrada: 'approval',
    titulo: null,
  });

  await apertar('Criar grupo');
  await fireEvent.changeText(screen.getByLabelText('Filme ou série'), 'dark');
  expect(screen.queryByText(/Alguém/)).toBeNull();
  await apertar('Escolher Dark');
  await fireEvent.changeText(screen.getByLabelText('Nome do grupo'), 'Fãs');
  await apertar('Enviar para aprovação');
  expect(acoes.criar).toHaveBeenLastCalledWith({
    nome: 'Fãs',
    descricao: '',
    entrada: 'open',
    titulo: { mediaType: 'tv', tmdbId: 70523 },
  });
});

test('Meus grupos mostra a última mensagem, não lidas e pedidos', async () => {
  await abrir([
    grupo({
      aprovado: true,
      souMembro: true,
      ultimaTexto: 'que final!',
      ultimaAutor: 'Bia',
      ultimaEm: new Date().toISOString(),
      naoLidas: 3,
      pedidos: 1,
    }),
  ]);
  expect(screen.getByText('Bia: que final!')).toBeTruthy();
  expect(screen.getByText('3')).toBeTruthy();
  expect(screen.getByText('1 pedido para entrar')).toBeTruthy();
});

test('Explorar: aberto entra, com aprovação pede', async () => {
  await abrir([
    grupo({ aprovado: true }),
    grupo({ id: 'g2', nome: 'Séries', aprovado: true, entrada: 'approval' }),
    grupo({ id: 'g3', nome: 'Anime', aprovado: true, entrada: 'approval', pedi: true }),
  ]);
  await apertar('Entrar: Terror');
  expect(acoes.entrar).toHaveBeenCalledWith('g1');
  await apertar('Pedir para entrar: Séries');
  expect(acoes.pedir).toHaveBeenCalledWith('g2');
  await apertar('Pedido enviado: Anime');
  expect(acoes.cancelarPedido).toHaveBeenCalledWith('g3');
});

test('Pendentes mostra só os meus e cancelar pede confirmação', async () => {
  await abrir([
    grupo({ criadoPor: 'eu', souMembro: true }),
    grupo({ id: 'g2', nome: 'Alheio' }),
  ]);
  expect(screen.getByText('Pendentes de aprovação')).toBeTruthy();
  expect(screen.queryByText('Alheio')).toBeNull();
  await apertar('Cancelar pedido de Terror');
  expect(acoes.apagar).not.toHaveBeenCalled();
  await apertar('Confirmar cancelamento de Terror');
  expect(acoes.apagar).toHaveBeenCalledWith('g1');
});

test('a capa do grupo é o pôster do título; sem título ficam as iniciais', async () => {
  await abrir([
    grupo({ aprovado: true, souMembro: true, posterPath: '/dark.jpg' }),
    grupo({
      id: 'g2',
      nome: 'Sem filme',
      aprovado: true,
      titulo: null,
      mediaType: null,
      tmdbId: null,
    }),
  ]);
  expect(screen.getByLabelText('Capa de Dark')).toBeTruthy();
  expect(screen.getByText('SF')).toBeTruthy();
  expect(screen.queryByText('TE')).toBeNull();
});
