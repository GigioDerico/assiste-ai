import React from 'react';
import { Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import {
  APRESENTACAO_FECHADA,
  ApresentacaoContexto,
  RolagemDaApresentacao,
} from '../ParteDaApresentacao';

const abrir = (aberta: boolean) =>
  render(
    <ApresentacaoContexto.Provider value={{ ...APRESENTACAO_FECHADA, aberta }}>
      <RolagemDaApresentacao>
        <Text>última seção</Text>
      </RolagemDaApresentacao>
    </ApresentacaoContexto.Provider>,
  );

test('a última seção só ganha folga para subir com a apresentação aberta', async () => {
  const tela = await abrir(false);
  expect(screen.getByText('última seção')).toBeTruthy();
  expect(screen.queryByTestId('folga-apresentacao')).toBeNull();
  await tela.unmount();

  await abrir(true);
  expect(screen.getByTestId('folga-apresentacao')).toBeTruthy();
});
