import React from 'react';
import type { ColorValue } from 'react-native';
import { Tabs } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';

import { useTema } from '../../src/temas/ThemeProvider';

function IconeBuscar({ cor }: { cor: ColorValue }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Circle cx={11} cy={11} r={7} stroke={cor} strokeWidth={2} />
      <Path d="m20 20-3.5-3.5" stroke={cor} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

function IconeListas({ cor }: { cor: ColorValue }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Path
        d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17l-5.4 2.8 1.1-6.1-4.5-4.3 6.1-.8z"
        stroke={cor}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function IconeAjustes({ cor }: { cor: ColorValue }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Path d="M4 7h10M18 7h2M4 17h4M12 17h8" stroke={cor} strokeWidth={2} strokeLinecap="round" />
      <Circle cx={16} cy={7} r={2} stroke={cor} strokeWidth={2} />
      <Circle cx={10} cy={17} r={2} stroke={cor} strokeWidth={2} />
    </Svg>
  );
}

/** Barra de abas principal da aplicação: Buscar, Minhas listas e Ajustes. */
export default function AbasLayout() {
  const { tema } = useTema();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: tema.cor.destaqueTexto,
        tabBarInactiveTintColor: tema.cor.textoSuave,
        tabBarStyle: {
          backgroundColor: tema.cor.superficie,
          borderTopColor: tema.cor.borda,
          borderTopWidth: 1,
          height: 76,
          paddingTop: 8,
          paddingBottom: 10,
        },
        tabBarLabelStyle: {
          fontFamily: tema.fonte.texto,
          fontSize: 13,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Buscar',
          tabBarIcon: ({ color }) => <IconeBuscar cor={color} />,
        }}
      />
      <Tabs.Screen
        name="listas"
        options={{
          title: 'Minhas listas',
          tabBarIcon: ({ color }) => <IconeListas cor={color} />,
        }}
      />
      <Tabs.Screen
        name="ajustes"
        options={{
          title: 'Ajustes',
          tabBarIcon: ({ color }) => <IconeAjustes cor={color} />,
        }}
      />
    </Tabs>
  );
}
