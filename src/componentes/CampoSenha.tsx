import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { useTema } from '../temas/ThemeProvider';
import { IconeOlho, IconeOlhoFechado } from './Icones';

interface CampoSenhaProps extends Omit<TextInputProps, 'secureTextEntry'> {
  /** Nome do campo no botão do olho: "Mostrar senha". */
  nomeNoBotao?: string;
}

/** Campo de senha com o botão de olho para ver o que foi digitado. */
export function CampoSenha({ nomeNoBotao = 'senha', style, ...props }: CampoSenhaProps) {
  const { tema } = useTema();
  const [visivel, setVisivel] = useState(false);
  const Icone = visivel ? IconeOlhoFechado : IconeOlho;

  return (
    <View>
      <TextInput
        autoCapitalize="none"
        autoCorrect={false}
        {...props}
        secureTextEntry={!visivel}
        style={[style, estilos.campo]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${visivel ? 'Ocultar' : 'Mostrar'} ${nomeNoBotao}`}
        onPress={() => setVisivel((v) => !v)}
        style={estilos.botao}
      >
        <Icone cor={tema.cor.textoSuave} tamanho={20} />
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create({
  campo: { paddingRight: 52 },
  botao: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 2,
    width: 48,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
