import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { iniciaisDoGrupo } from '../dominio/conversa';
import { useTema } from '../temas/ThemeProvider';
import { Poster } from './Poster';

/** Capa do grupo: o pôster do título. Sem título, as iniciais (tracejadas se pendente). */
export function SeloGrupo({
  nome,
  pendente,
  titulo,
  posterPath,
}: {
  nome: string;
  pendente?: boolean;
  titulo?: string | null;
  posterPath?: string | null;
}) {
  const { tema } = useTema();

  if (titulo && posterPath) {
    return (
      <Poster
        caminho={posterPath}
        largura={48}
        altura={72}
        textoAlternativo={`Capa de ${titulo}`}
      />
    );
  }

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
