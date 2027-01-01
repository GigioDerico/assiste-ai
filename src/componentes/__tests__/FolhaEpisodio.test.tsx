import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { ThemeProvider } from '../../temas/ThemeProvider';
import { FolhaEpisodio, type FolhaEpisodioProps } from '../FolhaEpisodio';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const TEMPORADAS = [
  { seasonNumber: 1, episodeCount: 2 },
  { seasonNumber: 2, episodeCount: 8 },
];

async function abrir(extra: Partial<FolhaEpisodioProps> = {}) {
  const props: FolhaEpisodioProps = {
    visivel: true,
    titulo: 'Dark',
    temporadas: TEMPORADAS,
    atual: null,
    aoConfirmar: jest.fn(),
    aoParar: jest.fn(),
    aoFechar: jest.fn(),
    ...extra,
  };
  await render(
    <ThemeProvider>
      <FolhaEpisodio {...props} />
    </ThemeProvider>,
  );
  return props;
}

const valor = (nome: string) => screen.getByLabelText(nome).props.value;
const botao = (name: string) => screen.getByRole('button', { name });

describe('FolhaEpisodio', () => {
  test('abre no episódio seguinte ao último marcado e confirma a escolha', async () => {
    const props = await abrir({ atual: { temporada: 1, episodio: 2 } });
    expect(valor('Temporada')).toBe('2');
    expect(valor('Episódio')).toBe('1');

    await fireEvent.press(botao('Aumentar Episódio'));
    await fireEvent.press(botao('Salvar'));

    expect(props.aoConfirmar).toHaveBeenCalledWith({ temporada: 2, episodio: 2 });
  });

  test('sem temporadas conhecidas aceita digitar sem limite', async () => {
    const props = await abrir({ temporadas: [] });

    await fireEvent.changeText(screen.getByLabelText('Temporada'), '9');
    await fireEvent.changeText(screen.getByLabelText('Episódio'), '40');
    await fireEvent.press(botao('Salvar'));

    expect(props.aoConfirmar).toHaveBeenCalledWith({ temporada: 9, episodio: 40 });
  });

  test('campo vazio não deixa salvar', async () => {
    await abrir();
    await fireEvent.changeText(screen.getByLabelText('Episódio'), '');
    expect(botao('Salvar').props.accessibilityState.disabled).toBe(true);
  });

  test('não permite salvar episódio ou temporada acima do limite conhecido', async () => {
    await abrir({ atual: { temporada: 2, episodio: 8 } });
    // Já no último episódio da última temporada, sugere o próprio limite (não E9)
    expect(valor('Temporada')).toBe('2');
    expect(valor('Episódio')).toBe('8');
    expect(botao('Aumentar Episódio').props.accessibilityState.disabled).toBe(true);

    await fireEvent.changeText(screen.getByLabelText('Episódio'), '9');
    expect(botao('Salvar').props.accessibilityState.disabled).toBe(true);
  });

  test('Parar só aparece para série já em exibição', async () => {
    await abrir();
    expect(screen.queryByRole('button', { name: 'Parar' })).toBeNull();
  });

  test('em exibição oferece Parar', async () => {
    const props = await abrir({ atual: { temporada: 1, episodio: 1 } });
    await fireEvent.press(botao('Parar'));
    expect(props.aoParar).toHaveBeenCalled();
  });

  test('só erro: mostra o aviso sem seletores', async () => {
    await abrir({ somenteErro: true, erro: 'Não foi possível salvar agora.' });
    expect(screen.getByText('Não foi possível salvar agora.')).toBeTruthy();
    expect(screen.queryByLabelText('Temporada')).toBeNull();
  });
});
