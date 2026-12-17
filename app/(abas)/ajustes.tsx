import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTema } from '../../src/temas/ThemeProvider';
import { useResponsivo } from '../../src/temas/useResponsivo';

/** Placeholder da Tela 6 · Ajustes até implementação completa no Plano 07. */
export default function AjustesScreen() {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();

  return (
    <SafeAreaView
      edges={['top']}
      style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
    >
      <View
        style={[
          estilos.container,
          {
            paddingHorizontal: ehDesktop ? 48 : 20,
            paddingTop: ehDesktop ? 36 : 20,
          },
        ]}
      >
        <Text
          style={[
            estilos.titulo,
            {
              fontSize: ehDesktop ? 40 : 30,
              color: tema.cor.texto,
              fontFamily: tema.fonte.titulo,
              fontWeight: tema.fonte.tituloPeso,
              textTransform: tema.fonte.tituloTransform,
              letterSpacing: tema.fonte.tituloEspacamento,
            },
          ]}
        >
          Ajustes
        </Text>
        <Text
          style={[
            estilos.descricao,
            {
              color: tema.cor.textoSuave,
              fontFamily: tema.fonte.texto,
            },
          ]}
        >
          Tema visual e preferências da conta ficarão disponíveis aqui em breve.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: {
    flex: 1,
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 1160,
    alignSelf: 'center',
    gap: 12,
  },
  titulo: {
    fontSize: 30,
  },
  descricao: {
    fontSize: 16,
    lineHeight: 24,
  },
});
