import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { iniciaisDoGrupo } from '../dominio/conversa';
import { useTema } from '../temas/ThemeProvider';

/** Quadrado com as iniciais do grupo; tracejado enquanto espera o Diretor. */
export function SeloGrupo({ nome, pendente }: { nome: string; pendente?: boolean }) {
  const { tema } = useTema();

  return (
    <View
      style={[
        estilos.selo,
        pendente
          ? [estilos.pendente, { borderColor: tema.cor.borda }]
          : { backgroundColor: tema.cor.destaqueSuave },
      ]}
    >
      <Text
        style={[
          estilos.letras,
          {
            color: pendente ? tema.cor.textoSuave : tema.cor.sobreDestaqueSuave,
            fontFamily: tema.fonte.titulo,
          },
        ]}
      >
        {iniciaisDoGrupo(nome)}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  selo: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendente: { borderWidth: 2, borderStyle: 'dashed' },
  letras: { fontSize: 17, fontWeight: '800' },
});
