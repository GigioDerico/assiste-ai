import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  alternarGeneroFavorito,
  GENEROS_UNIFICADOS,
  MAX_GENEROS_FAVORITOS,
} from '../dominio/generos';
import { useTema } from '../temas/ThemeProvider';

/** Contador e chips dos gêneros favoritos, até o limite de escolha. */
export function ChipsGeneros({
  marcados,
  aoMudar,
}: {
  marcados: readonly string[];
  aoMudar: (generos: string[]) => void;
}) {
  const { tema } = useTema();

  return (
    <>
      <Text
        accessibilityLiveRegion="polite"
        style={{ color: tema.cor.texto, fontFamily: tema.fonte.textoSemi }}
      >
        {`${marcados.length} de ${MAX_GENEROS_FAVORITOS}`}
      </Text>
      <View style={estilos.chips}>
        {GENEROS_UNIFICADOS.map((genero) => {
          const marcado = marcados.includes(genero.id);
          return (
            <Pressable
              key={genero.id}
              accessibilityRole="button"
              accessibilityLabel={genero.nome}
              accessibilityState={{ selected: marcado }}
              onPress={() => aoMudar(alternarGeneroFavorito(marcados, genero.id))}
              style={[
                estilos.chip,
                {
                  borderColor: marcado ? tema.cor.destaque : tema.cor.textoSuave,
                  backgroundColor: marcado ? tema.cor.destaque : tema.cor.superficie,
                },
              ]}
            >
              <Text
                style={{
                  color: marcado ? tema.cor.sobreDestaque : tema.cor.texto,
                  fontFamily: tema.fonte.textoSemi,
                }}
              >
                {genero.nome}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

const estilos = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
  },
});
