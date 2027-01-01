import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { useAcaoAssistindo } from '../../dados/consultas/acaoAssistindo';
import {
  useAssistindoAgora,
  useMarcarAssistindo,
  usePararAssistindo,
  type ItemAssistindo,
} from '../../dados/consultas/assistindo';
import { ThemeProvider } from '../../temas/ThemeProvider';
import { AssistindoNoTitulo, ControlesAssistindo } from '../Assistindo';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../../dados/consultas/assistindo', () => ({
  useAssistindoAgora: jest.fn(),
  useMarcarAssistindo: jest.fn(),
  usePararAssistindo: jest.fn(),
}));
jest.mock('../CartazCompartilhar', () => {
  const { Text } = require('react-native');
  return { CartazCompartilhar: () => <Text>cartaz aberto</Text> };
});
jest.mock('../../dados/consultas/acaoAssistindo', () => ({
  useAcaoAssistindo: jest.fn(),
}));

const marcar = jest.fn();
const parar = jest.fn();
const alternar = jest.fn();

function item(extra: Partial<ItemAssistindo> = {}): ItemAssistindo {
  return {
    mediaType: 'tv',
    tmdbId: 1,
    title: 'Dark',
    year: 2017,
    posterPath: null,
    ponto: { temporada: 1, episodio: 1 },
    temporadas: [
      { seasonNumber: 1, episodeCount: 2 },
      { seasonNumber: 2, episodeCount: 8 },
    ],
    updatedAt: new Date().toISOString(),
    ...extra,
  };
}

const comTema = (no: React.ReactElement) => render(<ThemeProvider>{no}</ThemeProvider>);
const botao = (name: string) => screen.getByRole('button', { name });

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  marcar.mockResolvedValue(undefined);
  parar.mockResolvedValue(undefined);
  (useMarcarAssistindo as jest.Mock).mockReturnValue({
    mutateAsync: marcar,
    isPending: false,
  });
  (usePararAssistindo as jest.Mock).mockReturnValue({
    mutateAsync: parar,
    isPending: false,
  });
  (useAcaoAssistindo as jest.Mock).mockReturnValue({
    alternar,
    folha: { visivel: false },
  });
  (useAssistindoAgora as jest.Mock).mockReturnValue({ itens: [] });
});

describe('ControlesAssistindo', () => {
  test('+1 avança um episódio', async () => {
    await comTema(<ControlesAssistindo item={item()} />);
    expect(screen.getByText('T1 E1')).toBeTruthy();
    await fireEvent.press(botao('+1 episódio'));
    expect(marcar).toHaveBeenCalledWith({
      mediaType: 'tv',
      tmdbId: 1,
      ponto: { temporada: 1, episodio: 2 },
    });
  });

  test('fim da temporada oferece a nota', async () => {
    await comTema(
      <ControlesAssistindo item={item({ ponto: { temporada: 1, episodio: 2 } })} />,
    );
    await fireEvent.press(botao('+1 episódio'));
    await waitFor(() => expect(botao('Dar nota à temporada 1')).toBeTruthy());
    await fireEvent.press(botao('Dar nota à temporada 1'));
    expect(mockPush).toHaveBeenCalledWith('/nota/serie/1?temporada=1');
  });

  test('no último episódio da última temporada desabilita +1 e oferece dar nota', async () => {
    await comTema(
      <ControlesAssistindo item={item({ ponto: { temporada: 2, episodio: 8 } })} />,
    );
    expect(screen.getByText('Último episódio da série')).toBeTruthy();
    expect(botao('+1 episódio').props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(botao('+1 episódio'));
    expect(marcar).not.toHaveBeenCalled();

    await fireEvent.press(botao('Dar nota à temporada 2'));
    expect(mockPush).toHaveBeenCalledWith('/nota/serie/1?temporada=2');
  });

  test('filme não tem +1 e marca quanto tempo está parado', async () => {
    const antigo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString();
    await comTema(
      <ControlesAssistindo
        item={item({ mediaType: 'movie', ponto: null, updatedAt: antigo })}
      />,
    );
    expect(screen.getByText('Filme')).toBeTruthy();
    expect(screen.getByText('parado há 8 dias')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '+1 episódio' })).toBeNull();
    await fireEvent.press(botao('Parar'));
    expect(parar).toHaveBeenCalledWith({ mediaType: 'movie', tmdbId: 1 });
  });

  test('Compartilhar abre o cartaz', async () => {
    await comTema(<ControlesAssistindo item={item()} />);
    expect(screen.queryByText('cartaz aberto')).toBeNull();
    await fireEvent.press(botao('Compartilhar'));
    expect(screen.getByText('cartaz aberto')).toBeTruthy();
  });

  test('falha ao gravar mostra o aviso', async () => {
    parar.mockRejectedValueOnce(new Error('x'));
    await comTema(<ControlesAssistindo item={item()} />);
    await fireEvent.press(botao('Parar'));
    await waitFor(() =>
      expect(screen.getByText('Não foi possível salvar agora.')).toBeTruthy(),
    );
  });
});

describe('AssistindoNoTitulo', () => {
  const titulo = { mediaType: 'tv' as const, tmdbId: 1, title: 'Dark' };

  test('fora da lista oferece marcar', async () => {
    await comTema(<AssistindoNoTitulo {...titulo} />);
    await fireEvent.press(botao('Assistindo agora'));
    expect(alternar).toHaveBeenCalledWith(titulo);
  });

  test('na lista mostra o ponto e permite alterar', async () => {
    (useAssistindoAgora as jest.Mock).mockReturnValue({ itens: [item()] });
    await comTema(<AssistindoNoTitulo {...titulo} />);
    expect(screen.getByText('T1 E1')).toBeTruthy();
    await fireEvent.press(botao('Alterar episódio'));
    expect(alternar).toHaveBeenCalledWith(titulo);
  });
});
