import React from 'react';
import type { ColorValue } from 'react-native';
import { Tabs, usePathname } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';

import { ApresentacaoDoApp } from '../../src/componentes/ApresentacaoDoApp';
import { IconeCineclube, IconeSelo } from '../../src/componentes/Icones';
import { ShellWeb, type AbaPrincipal } from '../../src/componentes/ShellWeb';
import { useTema } from '../../src/temas/ThemeProvider';
import { useResponsivo } from '../../src/temas/useResponsivo';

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
      <Path
        d="M4 7h10M18 7h2M4 17h4M12 17h8"
        stroke={cor}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Circle cx={16} cy={7} r={2} stroke={cor} strokeWidth={2} />
      <Circle cx={10} cy={17} r={2} stroke={cor} strokeWidth={2} />
    </Svg>
  );
}

function resolverAbaAtiva(pathname: string): AbaPrincipal {
  if (pathname.startsWith('/em-cartaz')) {
    return 'em-cartaz';
  }
  if (pathname.startsWith('/cineclube')) {
    return 'cineclube';
  }
  if (pathname.startsWith('/listas')) {
    return 'listas';
  }
  if (pathname.startsWith('/ajustes')) {
    return 'ajustes';
  }
  if (pathname.startsWith('/perfil')) {
    return 'perfil';
  }
  return 'buscar';
}

/** Barra de abas no mobile e barra lateral fixa no desktop para as rotas principais. */
export default function AbasLayout() {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();
  const pathname = usePathname();
  const abaAtiva = resolverAbaAtiva(pathname);

  return (
    <ApresentacaoDoApp>
      <ShellWeb abaAtiva={abaAtiva}>
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: tema.cor.destaqueTexto,
            tabBarInactiveTintColor: tema.cor.textoSuave,
            tabBarStyle: ehDesktop
              ? { display: 'none' }
              : {
                  backgroundColor: tema.cor.superficie,
                  borderTopColor: tema.cor.borda,
                  borderTopWidth: 1,
                  height: 84,
                  paddingTop: 8,
                  paddingBottom: 12,
                },
            tabBarLabelStyle: {
              fontFamily: tema.fonte.textoSemi,
              fontSize: 11,
              fontWeight: '600',
            },
          }}
        >
          <Tabs.Screen
            name="index"
            options={{
              title: 'Bilheteria',
              tabBarIcon: ({ color }) => <IconeBuscar cor={color} />,
            }}
          />
          <Tabs.Screen
            name="em-cartaz"
            options={{
              title: 'Em cartaz',
              tabBarIcon: ({ color }) => <IconeSelo cor={color} tamanho={24} />,
            }}
          />
          <Tabs.Screen
            name="cineclube"
            options={{
              title: 'Cineclube',
              tabBarIcon: ({ color }) => <IconeCineclube cor={color} />,
            }}
          />
          <Tabs.Screen
            name="listas"
            options={{
              title: 'Programação',
              tabBarIcon: ({ color }) => <IconeListas cor={color} />,
            }}
          />
          <Tabs.Screen
            name="ajustes"
            options={{
              title: 'Bastidores',
              tabBarIcon: ({ color }) => <IconeAjustes cor={color} />,
            }}
          />
          <Tabs.Screen
            name="perfil"
            options={{
              title: 'Carteirinha',
              href: null,
            }}
          />
        </Tabs>
      </ShellWeb>
    </ApresentacaoDoApp>
  );
}
