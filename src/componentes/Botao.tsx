import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { useTema } from '../temas/ThemeProvider';
import type { Tema } from '../temas/tokens';

/** Variantes visuais suportadas pelo componente `Botao`. */
export type VarianteBotao = 'primario' | 'secundario' | 'fantasma';

/** Propriedades aceitas pelo componente `Botao`. */
export interface BotaoProps {
  titulo: string;
  onPress: () => void;
  variante?: VarianteBotao;
  desabilitado?: boolean;
  carregando?: boolean;
  icone?: React.ReactNode;
  accessibilityLabel?: string;
}

function resolverCoresVariante(tema: Tema, variante: VarianteBotao) {
  switch (variante) {
    case 'secundario':
      return {
        fundo: tema.cor.superficie,
        texto: tema.cor.destaqueTexto,
        borda: tema.cor.destaqueTexto,
        larguraBorda: 1.5,
      };
    case 'fantasma':
      return {
        fundo: 'transparent',
        texto: tema.cor.destaqueTexto,
        borda: 'transparent',
        larguraBorda: 0,
      };
    case 'primario':
    default:
      return {
        fundo: tema.cor.destaque,
        texto: tema.cor.sobreDestaque,
        borda: 'transparent',
        larguraBorda: 0,
      };
  }
}

/** Botão base acessível com altura mínima de 48 px e estilos ligados ao tema ativo. */
export function Botao({
  titulo,
  onPress,
  variante = 'primario',
  desabilitado = false,
  carregando = false,
  icone,
  accessibilityLabel,
}: BotaoProps) {
  const { tema } = useTema();
  const [pressionado, setPressionado] = useState(false);

  const estaDesabilitado = Boolean(desabilitado || carregando);
  const cores = useMemo(() => resolverCoresVariante(tema, variante), [tema, variante]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? titulo}
      accessibilityState={{
        disabled: estaDesabilitado,
        busy: Boolean(carregando),
      }}
      disabled={estaDesabilitado}
      onPress={estaDesabilitado ? undefined : onPress}
      onPressIn={() => {
        if (!estaDesabilitado) {
          setPressionado(true);
        }
      }}
      onPressOut={() => setPressionado(false)}
      style={[
        estilos.base,
        {
          backgroundColor: cores.fundo,
          borderColor: cores.borda,
          borderWidth: cores.larguraBorda,
          borderRadius: tema.raio.botao,
          opacity: estaDesabilitado ? 0.55 : pressionado ? 0.85 : 1,
        },
      ]}
    >
      {carregando ? (
        <ActivityIndicator size="small" color={cores.texto} />
      ) : (
        (icone ?? null)
      )}
      <Text
        style={[
          estilos.rotulo,
          {
            color: cores.texto,
            fontFamily: tema.fonte.textoSemi,
          },
        ]}
      >
        {titulo}
      </Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  rotulo: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});
