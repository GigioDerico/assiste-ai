import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { estiloSombraWeb } from '../temas/estiloWeb';
import { useTema } from '../temas/ThemeProvider';

/** Propriedades aceitas pelo componente `Cartao`. */
export interface CartaoProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Contêiner de superfície elevada estilizado com os tokens do tema ativo. */
export function Cartao({ children, style }: CartaoProps) {
  const { tema } = useTema();

  return (
    <View
      style={[
        estilos.base,
        {
          backgroundColor: tema.cor.superficie,
          borderColor: tema.cor.borda,
          borderRadius: tema.raio.cartao,
          shadowColor: tema.extras.sombraCor,
        },
        estiloSombraWeb(tema.extras.sombraCss),
        style,
      ]}
    >
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  base: {
    borderWidth: 1,
    padding: 16,
  },
});
