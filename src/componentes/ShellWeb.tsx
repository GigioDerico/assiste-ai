import React, { useContext, useState } from 'react';
import type { ColorValue } from 'react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { QueryClientContext } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';

import { derivarNomeUsuario } from '../dados/avatar';
import { usePerfil } from '../dados/consultas/perfil';
import { useSessionOpcional } from '../dados/sessao';
import { razaoContraste } from '../temas/contraste';
import { LISTA_TEMAS } from '../temas/indice';
import { useTema } from '../temas/ThemeProvider';
import { useResponsivo } from '../temas/useResponsivo';
import { AvatarUsuario } from './AvatarUsuario';
import { IconeProjetor, IconeSair, IconeSelo, IconeTema } from './Icones';
import { Logo } from './Logo';
import { PicoteVertical } from './Picote';

/** Identificadores das abas principais exibidas na navegação. */
export type AbaPrincipal =
  | 'buscar'
  | 'em-cartaz'
  | 'listas'
  | 'ajustes'
  | 'perfil'
  | 'cabine';

/** Propriedades aceitas pelo contêiner responsivo `ShellWeb`. */
export interface ShellWebProps {
  children: React.ReactNode;
  abaAtiva?: AbaPrincipal | null;
}

interface ItemNavegacao {
  id: 'buscar' | 'em-cartaz' | 'listas' | 'ajustes';
  rotulo: string;
  subtitulo: string;
  rota: '/' | '/em-cartaz' | '/listas' | '/ajustes';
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
    rotulo: 'Bilheteria',
    subtitulo: 'buscar',
    rota: '/',
    renderizarIcone: (cor) => <IconeBuscar cor={cor} />,
  },
  {
    id: 'em-cartaz',
    rotulo: 'Em cartaz',
    subtitulo: 'ranking',
    rota: '/em-cartaz',
    renderizarIcone: (cor) => <IconeSelo cor={cor} tamanho={22} />,
  },
  {
    id: 'listas',
    rotulo: 'Programação',
    subtitulo: 'listas',
    rota: '/listas',
    renderizarIcone: (cor) => <IconeListas cor={cor} />,
  },
  {
    id: 'ajustes',
    rotulo: 'Bastidores',
    subtitulo: 'ajustes',
    rota: '/ajustes',
    renderizarIcone: (cor) => <IconeAjustes cor={cor} />,
  },
];

function BlocoIdentidadeComPerfil({
  abaPerfilAtiva,
  aoAbrirPerfil,
}: {
  abaPerfilAtiva: boolean;
  aoAbrirPerfil: () => void;
}) {
  const { tema } = useTema();
  const sessaoCtx = useSessionOpcional();
  const perfil = usePerfil();
  const [saindo, setSaindo] = useState(false);

  if (!sessaoCtx?.sessao) {
    return null;
  }

  const email = sessaoCtx.sessao.user.email ?? 'Conta conectada';
  const nome = perfil.nomeExibicao || derivarNomeUsuario(perfil.displayName, email);

  async function aoSair() {
    if (saindo || !sessaoCtx) return;
    setSaindo(true);
    try {
      await sessaoCtx.sair();
    } finally {
      setSaindo(false);
    }
  }

  return (
    <View style={estilos.mebox}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Seu perfil: ${nome}`}
        accessibilityState={{ selected: abaPerfilAtiva }}
        onPress={aoAbrirPerfil}
        style={({ pressed }) => [
          estilos.cartaoUsuario,
          {
            backgroundColor: tema.cor.cartao,
            borderColor: abaPerfilAtiva ? tema.cor.destaqueTexto : tema.cor.borda,
            borderWidth: abaPerfilAtiva ? 2 : 1,
            borderRadius: tema.raio.pequeno,
          },
          pressed && estilos.pressionado,
        ]}
      >
        <View style={estilos.avatarEnvoltorio}>
          <AvatarUsuario nome={nome} avatarUrl={perfil.avatarUrl} tamanho={36} />
        </View>
        <PicoteVertical corFundoCorte={tema.cor.fundo} tamanhoCorte={12} />
        <View style={estilos.dadosUsuario}>
          <Text
            numberOfLines={1}
            style={[
              estilos.nomeUsuario,
              { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
            ]}
          >
            {nome}
          </Text>
          <Text
            numberOfLines={1}
            style={[
              estilos.emailUsuario,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            {email}
          </Text>
        </View>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Sair do app"
        disabled={saindo}
        onPress={() => {
          void aoSair();
        }}
        style={({ pressed }) => [
          estilos.botaoSairSidebar,
          pressed && estilos.pressionado,
          saindo && estilos.saindo,
        ]}
      >
        <IconeSair cor={tema.cor.textoSuave} tamanho={20} />
        <Text
          style={[
            estilos.textoSairSidebar,
            { color: tema.cor.textoSuave, fontFamily: tema.fonte.textoSemi },
          ]}
        >
          Sair do app
        </Text>
      </Pressable>
    </View>
  );
}

function BlocoIdentidadeSomenteSessao({
  abaPerfilAtiva,
  aoAbrirPerfil,
}: {
  abaPerfilAtiva: boolean;
  aoAbrirPerfil: () => void;
}) {
  const { tema } = useTema();
  const sessaoCtx = useSessionOpcional();
  const [saindo, setSaindo] = useState(false);

  if (!sessaoCtx?.sessao) {
    return null;
  }

  const email = sessaoCtx.sessao.user.email ?? 'Conta conectada';
  const nome = derivarNomeUsuario(null, email);

  async function aoSair() {
    if (saindo || !sessaoCtx) return;
    setSaindo(true);
    try {
      await sessaoCtx.sair();
    } finally {
      setSaindo(false);
    }
  }

  return (
    <View style={estilos.mebox}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Seu perfil: ${nome}`}
        accessibilityState={{ selected: abaPerfilAtiva }}
        onPress={aoAbrirPerfil}
        style={({ pressed }) => [
          estilos.cartaoUsuario,
          {
            backgroundColor: tema.cor.cartao,
            borderColor: abaPerfilAtiva ? tema.cor.destaqueTexto : tema.cor.borda,
            borderWidth: abaPerfilAtiva ? 2 : 1,
            borderRadius: tema.raio.pequeno,
          },
          pressed && estilos.pressionado,
        ]}
      >
        <View style={estilos.avatarEnvoltorio}>
          <AvatarUsuario nome={nome} tamanho={36} />
        </View>
        <PicoteVertical corFundoCorte={tema.cor.fundo} tamanhoCorte={12} />
        <View style={estilos.dadosUsuario}>
          <Text
            numberOfLines={1}
            style={[
              estilos.nomeUsuario,
              { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
            ]}
          >
            {nome}
          </Text>
          <Text
            numberOfLines={1}
            style={[
              estilos.emailUsuario,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            {email}
          </Text>
        </View>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Sair do app"
        disabled={saindo}
        onPress={() => {
          void aoSair();
        }}
        style={({ pressed }) => [
          estilos.botaoSairSidebar,
          pressed && estilos.pressionado,
          saindo && estilos.saindo,
        ]}
      >
        <IconeSair cor={tema.cor.textoSuave} tamanho={20} />
        <Text
          style={[
            estilos.textoSairSidebar,
            { color: tema.cor.textoSuave, fontFamily: tema.fonte.textoSemi },
          ]}
        >
          Sair do app
        </Text>
      </Pressable>
    </View>
  );
}

/** Layout responsivo que exibe barra lateral fixa no desktop (> 760 px) e apenas o conteúdo no mobile. */
export function ShellWeb({ children, abaAtiva = null }: ShellWebProps) {
  const { tema, temaId, definirTema } = useTema();
  const { ehDesktop } = useResponsivo();
  const sessaoCtx = useSessionOpcional();
  const router = useRouter();
  const queryClient = useContext(QueryClientContext);

  function ItemNavCabine({
    ativo,
    onPress,
  }: {
    ativo: boolean;
    onPress: () => void;
  }) {
    const perfil = usePerfil();
    if (!perfil.ehDiretor) {
      return null;
    }

    const corItem = ativo ? tema.cor.sobreDestaqueSuave : tema.cor.textoSuave;

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cabine de Projeção"
        accessibilityState={{ selected: ativo }}
        onPress={onPress}
        style={({ pressed }) => [
          estilos.itemNav,
          {
            borderRadius: tema.raio.pequeno,
            backgroundColor: ativo ? tema.cor.destaqueSuave : 'transparent',
          },
          pressed && estilos.pressionado,
        ]}
      >
        <IconeProjetor cor={corItem} tamanho={22} />
        <View style={estilos.itemNavTextos}>
          <Text
            numberOfLines={1}
            style={[
              estilos.itemNavTexto,
              {
                color: corItem,
                fontFamily: ativo ? tema.fonte.textoNegrito : tema.fonte.textoSemi,
                fontWeight: ativo ? '700' : '600',
              },
            ]}
          >
            Cabine de Projeção
          </Text>
          <Text
            numberOfLines={1}
            style={[
              estilos.itemNavSubtitulo,
              {
                color: corItem,
                fontFamily: tema.fonte.texto,
              },
            ]}
          >
            só Diretor
          </Text>
        </View>
      </Pressable>
    );
  }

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
      : tema.cor.destaque;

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
          accessibilityLabel="Ir para Bilheteria"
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
                <View style={estilos.itemNavTextos}>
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
                  <Text
                    style={[
                      estilos.itemNavSubtitulo,
                      {
                        color: corItem,
                        fontFamily: tema.fonte.texto,
                      },
                    ]}
                  >
                    {item.subtitulo}
                  </Text>
                </View>
              </Pressable>
            );
          })}

          {queryClient && sessaoCtx?.sessao ? (
            <ItemNavCabine
              ativo={abaAtiva === 'cabine'}
              onPress={() => router.push('/cabine')}
            />
          ) : null}
        </View>

        <View style={estilos.rodapeSidebar}>
          <View style={estilos.blocoTema}>
            <Text
              style={[
                estilos.rotuloTema,
                {
                  color: tema.cor.textoSuave,
                  fontFamily: tema.fonte.textoSemi,
                },
              ]}
            >
              Tema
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
                        backgroundColor: tema.cor.superficie,
                        borderColor: ativo ? tema.cor.destaqueTexto : tema.cor.borda,
                        borderWidth: ativo ? 3 : 2.5,
                      },
                      pressed && estilos.pressionado,
                    ]}
                  >
                    <View
                      style={[
                        estilos.circuloTemaInterno,
                        { backgroundColor: itemTema.cor.fundo },
                      ]}
                    >
                      <IconeTema
                        temaId={itemTema.id}
                        cor={itemTema.cor.destaqueTexto}
                        tamanho={20}
                      />
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {queryClient ? (
            <BlocoIdentidadeComPerfil
              abaPerfilAtiva={abaAtiva === 'perfil'}
              aoAbrirPerfil={() => router.push('/perfil')}
            />
          ) : (
            <BlocoIdentidadeSomenteSessao
              abaPerfilAtiva={abaAtiva === 'perfil'}
              aoAbrirPerfil={() => router.push('/perfil')}
            />
          )}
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
    width: 272,
    borderRightWidth: 1,
    paddingVertical: 28,
    paddingHorizontal: 18,
    gap: 28,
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
    minHeight: 52,
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  itemNavTextos: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  itemNavTexto: {
    fontSize: 15,
    lineHeight: 19,
  },
  itemNavSubtitulo: {
    fontSize: 12,
    fontWeight: '500',
    opacity: 0.72,
    lineHeight: 15,
  },
  rodapeSidebar: {
    marginTop: 'auto',
    gap: 16,
  },
  blocoTema: {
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
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circuloTemaInterno: {
    width: '100%',
    height: '100%',
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mebox: {
    gap: 6,
  },
  cartaoUsuario: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarEnvoltorio: {
    paddingLeft: 8,
    paddingRight: 2,
    paddingVertical: 6,
  },
  dadosUsuario: {
    flex: 1,
    minWidth: 0,
    paddingRight: 10,
    paddingVertical: 6,
    gap: 1,
  },
  nomeUsuario: {
    fontSize: 14,
    fontWeight: '600',
  },
  emailUsuario: {
    fontSize: 11,
  },
  botaoSairSidebar: {
    minHeight: 44,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  textoSairSidebar: {
    fontSize: 15,
    fontWeight: '600',
  },
  badgeAdmin: {
    marginLeft: 'auto',
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeAdminTexto: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  areaPrincipal: {
    flex: 1,
    minWidth: 0,
  },
  pressionado: {
    opacity: 0.82,
  },
  saindo: {
    opacity: 0.55,
  },
});
