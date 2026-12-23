import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as DocumentPicker from 'expo-document-picker';

import {
  useHistoricoImportacoes,
  useImportarImdb,
} from '../../src/dados/consultas/importacao';
import { lerArquivo } from '../../src/dados/lerArquivo';
import { ThemeProvider } from '../../src/temas/ThemeProvider';
import ImportarScreen from '../importar';

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), replace: jest.fn(), canGoBack: () => true }),
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('../../src/dados/lerArquivo', () => ({ lerArquivo: jest.fn() }));
jest.mock('../../src/dados/consultas/importacao', () => ({
  useImportarImdb: jest.fn(),
  useHistoricoImportacoes: jest.fn(),
}));

const importar = jest.fn();
function estado(extra: object = {}) {
  (useImportarImdb as jest.Mock).mockReturnValue({
    importar,
    tentarDeNovo: jest.fn(),
    progresso: null,
    resumo: null,
    erro: null,
    importando: false,
    ...extra,
  });
  (useHistoricoImportacoes as jest.Mock).mockReturnValue({ data: [] });
}
async function escolher(texto: string) {
  (DocumentPicker.getDocumentAsync as jest.Mock).mockResolvedValue({
    canceled: false,
    assets: [{ uri: 'file:///x.csv', name: 'x.csv' }],
  });
  (lerArquivo as jest.Mock).mockResolvedValue(texto);
  await render(
    <ThemeProvider>
      <ImportarScreen />
    </ThemeProvider>,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Escolher arquivo' }));
}

beforeEach(() => jest.clearAllMocks());

test('mostra a prévia e importa com o destino das notas', async () => {
  estado();
  await escolher(
    'Const,Your Rating,Date Rated,Title,Title Type\n' +
      'tt1,8,2025-01-01,A,Filme\ntt2,7,2025-01-01,B,Episódio de TV',
  );
  expect(await screen.findByText('1 filmes e séries')).toBeTruthy();
  expect(screen.getByText('1 episódios ignorados')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Importar' }));
  expect(importar.mock.calls[0][0]).toMatchObject({
    tipo: 'ratings',
    destino: 'watched',
    nomeArquivo: 'x.csv',
    substituir: false,
  });
});

test('lista vai para Quero assistir por padrão', async () => {
  estado();
  await escolher('Const,Title\ntt1,A');
  await fireEvent.press(screen.getByRole('button', { name: 'Lista' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Importar' }));
  expect(importar.mock.calls[0][0]).toMatchObject({
    tipo: 'list',
    destino: 'watchlist',
  });
});

test('arquivo errado mostra a mensagem e não deixa importar', async () => {
  estado();
  await escolher('Nome,Ano\nA,2000');
  expect(
    await screen.findByText('Não achei a coluna de id do IMDb neste arquivo'),
  ).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Importar' })).toBeNull();
});

test('o resumo lista o que foi pulado, com o motivo', async () => {
  estado({
    resumo: {
      importados: 2,
      pulados: 1,
      episodios: 0,
      falhas: [{ imdbId: 'tt9', titulo: 'Sumido', motivo: 'Não encontrado no TMDB' }],
    },
  });
  await escolher('Const,Title\ntt1,A');
  expect(screen.getByText('2 importados')).toBeTruthy();
  expect(screen.getByText('1 já no app ou pulados')).toBeTruthy();
  expect(screen.getByText('Sumido: Não encontrado no TMDB')).toBeTruthy();
});
