import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTema } from '../temas/ThemeProvider';
import { IconeCadeiraDiretor } from './Icones';

export interface SeloDiretorProps {
  /** Inverte cores do selo quando exibido sobre faixa de destaque (ex: Carteirinha). */
  invertido?: boolean;
  /** Versão compacta usada no mobile. */
  compacto?: boolean;
}

/** Etiqueta arredondada e levemente inclinada com cadeira de diretor (papel Diretor). */
export function SeloDiretor({
  invertido = false,
  compacto = false,
}: SeloDiretorProps) {
  const { tema } = useTema();
  const corTexto = invertido ? tema.cor.destaque : tema.cor.destaqueTexto;
  const corFundo = invertido ? tema.cor.sobreDestaque : tema.cor.superficie;
  const corBorda = invertido ? tema.cor.sobreDestaque : tema.cor.destaqueTexto;

  return (
    <View
      testID="selo-diretor"
      accessibilityLabel="Diretor"
      style={[
        estilos.selo,
        compacto ? estilos.seloCompacto : estilos.seloPadrao,
        {
          backgroundColor: corFundo,
          borderColor: corBorda,
        },
      ]}
    >
      <IconeCadeiraDiretor cor={corTexto} tamanho={compacto ? 14 : 16} />
      <Text
        style={[
          estilos.texto,
          {
            color: corTexto,
            fontSize: compacto ? 10 : 11,
            fontFamily: tema.fonte.textoNegrito,
          },
        ]}
      >
        DIRETOR
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  selo: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderRadius: 999,
    alignSelf: 'flex-start',
    transform: [{ rotate: '-4deg' }],
  },
  seloPadrao: {
    gap: 6,
    paddingTop: 3,
    paddingBottom: 3,
    paddingLeft: 6,
    paddingRight: 10,
  },
  seloCompacto: {
    gap: 5,
    paddingTop: 2,
    paddingBottom: 2,
    paddingLeft: 5,
    paddingRight: 8,
  },
  texto: {
    fontWeight: '800',
    letterSpacing: 0.8,
  },
});
