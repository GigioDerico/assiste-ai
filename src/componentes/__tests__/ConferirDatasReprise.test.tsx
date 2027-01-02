import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';

import type { DiaEmLoteResposta } from '../../dados/consultas/reprise';
import { criarPeriodoReprise } from '../../dominio/reprise';
import { ThemeProvider } from '../../temas/ThemeProvider';
import { ConferirDatasReprise } from '../ConferirDatasReprise';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

function criarLoteExemplo(): DiaEmLoteResposta[] {
  const itens = Array.from({ length: 9 }, (_, i) => ({
    id: `id-${i + 1}`,
    mediaType: 'movie' as const,
    tmdbId: 50 + i,
    seasonNumber: null,
    title: `Filme Antigo ${i + 1}`,
    posterPath: `/p${i + 1}.jpg`,
    score: 9,
  }));
  return [
    {
      data: '2026-12-20',
      total: 9,
      ids: itens.map((it) => it.id),
      itens,
    },
  ];
}

describe('ConferirDatasReprise', () => {
  test('permite deixar todos fora, contar todos ou escolher um por um', async () => {
    const dezembro = criarPeriodoReprise('mes', 2026, 12);
    const dias = criarLoteExemplo();
    const aoConfirmar = jest.fn();

    await render(
      <ThemeProvider>
        <ConferirDatasReprise
          periodo={dezembro}
          totalRegistrosPeriodo={14}
          diasEmLote={dias}
          salvando={false}
          erro={null}
          aoConfirmar={aoConfirmar}
          aoFechar={jest.fn()}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText('Você viu tudo isso em dezembro?')).toBeTruthy();
    expect(
      screen.getByText('Eles continuam nas Sessões vistas, com a nota.'),
    ).toBeTruthy();
    expect(screen.getByText('E mais 6 títulos desse dia.')).toBeTruthy();

    // 1) Padrão: "Deixar fora da reprise" envia todos os 9 IDs
    await fireEvent.press(screen.getByRole('button', { name: 'Ver a reprise' }));
    expect(aoConfirmar).toHaveBeenLastCalledWith(dias[0].ids);

    // 2) "Contar todos" envia fora = []
    await fireEvent.press(screen.getByText('Contar todos'));
    await fireEvent.press(screen.getByRole('button', { name: 'Ver a reprise' }));
    expect(aoConfirmar).toHaveBeenLastCalledWith([]);

    // 3) "Escolher um por um": inclui Filme Antigo 1 (tira de fora), mantém os outros 8 fora
    await fireEvent.press(screen.getByText('Escolher um por um'));
    expect(screen.getByTestId('lista-escolher-datas')).toBeTruthy();
    await fireEvent.press(
      screen.getByLabelText('Filme Antigo 1, Filme · nota 9 · 20 de dezembro'),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Ver a reprise' }));

    const ultimoFora = aoConfirmar.mock.calls.at(-1)?.[0] as string[];
    expect(ultimoFora).toHaveLength(8);
    expect(ultimoFora).not.toContain('id-1');
    expect(ultimoFora).toContain('id-2');

    // 4) Botão rápido "Incluir dia" inclui todos os 9 títulos do dia de uma vez
    await fireEvent.press(screen.getByLabelText('Incluir todos de 20 de dezembro'));
    await fireEvent.press(screen.getByRole('button', { name: 'Ver a reprise' }));
    expect(aoConfirmar).toHaveBeenLastCalledWith([]);
  });
});
