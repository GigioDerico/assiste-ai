import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';

import { obterInicialUsuario } from '../dados/avatar';
import { useTema } from '../temas/ThemeProvider';

export interface AvatarUsuarioProps {
  nome: string;
  avatarUrl?: string | null;
  tamanho?: number;
  /** Inverte cores do círculo inicial (útil no canhoto colorido da Carteirinha). */
  invertido?: boolean;
}

/** Avatar circular com foto do usuário ou letra inicial em fonte de título. */
export function AvatarUsuario({
  nome,
  avatarUrl,
  tamanho = 40,
  invertido = false,
}: AvatarUsuarioProps) {
  const { tema } = useTema();
  const inicial = obterInicialUsuario(nome);
  const tamanhoFonte = Math.max(15, Math.round(tamanho * 0.42));

  if (avatarUrl) {
    return (
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Foto de perfil de ${nome}`}
        style={[
          estilos.base,
          {
            width: tamanho,
            height: tamanho,
            borderRadius: tamanho / 2,
            backgroundColor: tema.cor.rebaixada,
          },
        ]}
      >
        <Image
          source={{ uri: avatarUrl }}
          contentFit="cover"
          style={{ width: tamanho, height: tamanho }}
        />
      </View>
    );
  }

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Avatar de ${nome}`}
      style={[
        estilos.base,
        {
          width: tamanho,
          height: tamanho,
          borderRadius: tamanho / 2,
          backgroundColor: invertido ? tema.cor.sobreDestaque : tema.cor.destaque,
        },
      ]}
    >
      <Text
        style={{
          color: invertido ? tema.cor.destaque : tema.cor.sobreDestaque,
          fontFamily: tema.fonte.titulo,
          fontWeight: '700',
          fontSize: tamanhoFonte,
        }}
      >
        {inicial}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
