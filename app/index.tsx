import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Logo } from '../src/componentes/Logo';
import { useTema } from '../src/temas/ThemeProvider';

/** Rota inicial temporária até a substituição pelas abas principais no Plano 02. */
export default function TelaInicialPlaceholder() {
  const { tema } = useTema();

  return (
    <View style={[estilos.container, { backgroundColor: tema.cor.fundo }]}>
      <Logo tamanho="grande" comTexto />
      <Text
        style={[
          estilos.subtitulo,
          {
            color: tema.cor.textoSuave,
            fontFamily: tema.fonte.texto,
          },
        ]}
      >
        Suas notas de filmes e séries, num lugar só.
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },
  subtitulo: {
    fontSize: 16,
    textAlign: 'center',
  },
});
