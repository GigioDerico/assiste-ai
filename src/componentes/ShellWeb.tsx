import React from 'react';
import type { ColorValue } from 'react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';

import { razaoContraste } from '../temas/contraste';
import { LISTA_TEMAS } from '../temas/indice';
import { useTema } from '../temas/ThemeProvider';
import { useResponsivo } from '../temas/useResponsivo';
import { Logo } from './Logo';

/** Identificadores das abas principais exibidas na navegação. */
export type AbaPrincipal = 'buscar' | 'listas' | 'ajustes';

/** Propriedades aceitas pelo contêiner responsivo `ShellWeb`. */
export interface ShellWebProps {
  children: React.ReactNode;
  abaAtiva?: AbaPrincipal | null;
}

interface ItemNavegacao {
  id: AbaPrincipal;
  rotulo: string;
  rota: '/' | '/listas' | '/ajustes';
  renderizarIcone: (cor: ColorValue) => React.ReactNode;
}

function IconeBuscar({ cor }: { cor: ColorValue }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Circle cx={11} cy={11} r={7} stroke={cor} strokeWidth={2} />
      <Path d="m20 20-3.5-3.5" stroke={cor} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

function IconeListas({ cor }: { cor: ColorValue }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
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
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path d="M4 7h10M18 7h2M4 17h4M12 17h8" stroke={cor} strokeWidth={2} strokeLinecap="round" />
      <Circle cx={16} cy={7} r={2} stroke={cor} strokeWidth={2} />
      <Circle cx={10} cy={17} r={2} stroke={cor} strokeWidth={2} />
    </Svg>
  );
}

const ITENS_NAVEGACAO: ReadonlyArray<ItemNavegacao> = [
  {
    id: 'buscar',
    rotulo: 'Buscar',
    rota: '/',
    renderizarIcone: (cor) => <IconeBuscar cor={cor} />,
  },
  {
    id: 'listas',
    rotulo: 'Minhas listas',
    rota: '/listas',
    renderizarIcone: (cor) => <IconeListas cor={cor} />,
  },
  {
    id: 'ajustes',
    rotulo: 'Ajustes',
    rota: '/ajustes',
    renderizarIcone: (cor) => <IconeAjustes cor={cor} />,
  },
];

/** Layout responsivo que exibe barra lateral fixa no desktop (> 760 px) e apenas o conteúdo no mobile. */
export function ShellWeb({ children, abaAtiva = null }: ShellWebProps) {
  const { tema, temaId, definirTema } = useTema();
  const { ehDesktop } = useResponsivo();
  const router = useRouter();

  if (!ehDesktop) {
    return (
      <View style={[estilos.mobileRaiz, { backgroundColor: tema.cor.fundo }]}>
        {children}
      </View>
    );
  }

  const corTextoAi =
    razaoContraste(tema.extras.logo.textoAi, tema.cor.superficie) >= 3
      ? tema.extras.logo.textoAi
      : tema.cor.fundoPagina;

  return (
    <View style={[estilos.shell, { backgroundColor: tema.cor.fundo }]}>
      <View
        testID="sidebar-desktop"
        style={[
          estilos.sidebar,
          {
            backgroundColor: tema.cor.superficie,
            borderRightColor: tema.cor.borda,
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ir para Buscar"
          onPress={() => router.push('/')}
          style={({ pressed }) => [estilos.marcaBotao, pressed && estilos.pressionado]}
        >
          <Logo tamanho="pequeno" />
          <Text
            numberOfLines={1}
            style={[
              estilos.marcaTexto,
              {
                color: tema.cor.texto,
                fontFamily: tema.fonte.titulo,
                fontWeight: tema.fonte.tituloPeso,
                letterSpacing: tema.fonte.tituloEspacamento,
              },
            ]}
          >
            ASSISTE <Text style={{ color: corTextoAi }}>AÍ</Text>
          </Text>
        </Pressable>

        <View style={estilos.navegacao}>
          {ITENS_NAVEGACAO.map((item) => {
            const ativo = abaAtiva === item.id;
            const corItem = ativo ? tema.cor.sobreDestaqueSuave : tema.cor.textoSuave;

            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={item.rotulo}
                accessibilityState={{ selected: ativo }}
                onPress={() => router.push(item.rota)}
                style={({ pressed }) => [
                  estilos.itemNav,
                  {
                    borderRadius: tema.raio.pequeno,
                    backgroundColor: ativo ? tema.cor.destaqueSuave : 'transparent',
                  },
                  pressed && estilos.pressionado,
                ]}
              >
                {item.renderizarIcone(corItem)}
                <Text
                  style={[
                    estilos.itemNavTexto,
                    {
                      color: corItem,
                      fontFamily: ativo ? tema.fonte.textoNegrito : tema.fonte.textoSemi,
                      fontWeight: ativo ? '700' : '600',
                    },
                  ]}
                >
                  {item.rotulo}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={[estilos.rodapeSidebar, { borderTopColor: tema.cor.borda }]}>
          <Text
            style={[
              estilos.rotuloTema,
              {
                color: tema.cor.textoSuave,
                fontFamily: tema.fonte.texto,
              },
            ]}
          >
            {`Tema · ${tema.rotulo}`}
          </Text>
          <View style={estilos.grupoTemasRapidos}>
            {LISTA_TEMAS.map((itemTema) => {
              const ativo = itemTema.id === temaId;

              return (
                <Pressable
                  key={itemTema.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Alternar para tema ${itemTema.rotulo}`}
                  accessibilityState={{ selected: ativo }}
                  onPress={() => {
                    void definirTema(itemTema.id);
                  }}
                  style={({ pressed }) => [
                    estilos.botaoTemaRapido,
                    {
                      backgroundColor: itemTema.cor.fundo,
                      borderColor: ativo ? tema.cor.destaqueTexto : tema.cor.borda,
                      borderWidth: ativo ? 3 : 1.5,
                    },
                    pressed && estilos.pressionado,
                  ]}
                >
                  <View
                    style={[
                      estilos.pontoTemaRapido,
                      { backgroundColor: itemTema.cor.destaque },
                    ]}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      <View style={estilos.areaPrincipal}>{children}</View>
    </View>
  );
}

const estilos = StyleSheet.create({
  mobileRaiz: {
    flex: 1,
  },
  shell: {
    flex: 1,
    flexDirection: 'row',
  },
  sidebar: {
    width: 248,
    borderRightWidth: 1,
    paddingVertical: 28,
    paddingHorizontal: 20,
    gap: 32,
  },
  marcaBotao: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  marcaTexto: {
    fontSize: 18,
    flexShrink: 1,
  },
  navegacao: {
    gap: 6,
  },
  itemNav: {
    minHeight: 48,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  itemNavTexto: {
    fontSize: 15,
  },
  rodapeSidebar: {
    marginTop: 'auto',
    borderTopWidth: 1,
    paddingTop: 16,
    gap: 10,
  },
  rotuloTema: {
    fontSize: 13,
    fontWeight: '600',
  },
  grupoTemasRapidos: {
    flexDirection: 'row',
    gap: 8,
  },
  botaoTemaRapido: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pontoTemaRapido: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  areaPrincipal: {
    flex: 1,
    minWidth: 0,
  },
  pressionado: {
    opacity: 0.82,
  },
});
