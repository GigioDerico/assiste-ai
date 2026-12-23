import React, { useContext, useEffect, useState } from 'react';
import type { ColorValue } from 'react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClientContext } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';

import { derivarNomeUsuario } from '../dados/avatar';
import { usePerfil } from '../dados/consultas/perfil';
import { useSessionOpcional } from '../dados/sessao';
import { razaoContraste } from '../temas/contraste';
import { estiloTexturaWeb } from '../temas/estiloWeb';
import { LISTA_TEMAS } from '../temas/indice';
import { useTema } from '../temas/ThemeProvider';
import { useResponsivo } from '../temas/useResponsivo';
import { AvatarUsuario } from './AvatarUsuario';
import {
  IconeCineclube,
  IconeExpandirMenu,
  IconeProjetor,
  IconeRetrairMenu,
  IconeSair,
  IconeSelo,
  IconeTema,
} from './Icones';
import { Logo } from './Logo';
import { PicoteVertical } from './Picote';

const CHAVE_SIDEBAR_RETRAIDA = 'assiste-ai:sidebar-retraida';

/** Identificadores das abas principais exibidas na navegação. */
export type AbaPrincipal =
  'buscar' | 'em-cartaz' | 'cineclube' | 'listas' | 'ajustes' | 'perfil' | 'cabine';

/** Propriedades aceitas pelo contêiner responsivo `ShellWeb`. */
export interface ShellWebProps {
  children: React.ReactNode;
  abaAtiva?: AbaPrincipal | null;
}

interface ItemNavegacao {
  id: 'buscar' | 'em-cartaz' | 'cineclube' | 'listas' | 'ajustes';
  rotulo: string;
  subtitulo: string;
  rota: '/' | '/em-cartaz' | '/cineclube' | '/listas' | '/ajustes';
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

const ITENS_NAVEGACAO: readonly ItemNavegacao[] = [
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
    id: 'cineclube',
    rotulo: 'Cineclube',
    subtitulo: 'grupos',
    rota: '/cineclube',
    renderizarIcone: (cor) => <IconeCineclube cor={cor} tamanho={22} />,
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

function BlocoIdentidadeVisual({
  nome,
  email,
  avatarUrl,
  abaPerfilAtiva,
  retraido,
  aoAbrirPerfil,
}: {
  nome: string;
  email: string;
  avatarUrl: string | null;
  abaPerfilAtiva: boolean;
  retraido: boolean;
  aoAbrirPerfil: () => void;
}) {
  const { tema } = useTema();
  const sessaoCtx = useSessionOpcional();
  const [saindo, setSaindo] = useState(false);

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
    <View style={[estilos.mebox, retraido && estilos.meboxRetraido]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Seu perfil: ${nome}`}
        accessibilityState={{ selected: abaPerfilAtiva }}
        onPress={aoAbrirPerfil}
        style={({ pressed }) => [
          retraido ? estilos.cartaoUsuarioRetraido : estilos.cartaoUsuario,
          {
            backgroundColor: tema.cor.cartao,
            borderColor: abaPerfilAtiva ? tema.cor.destaqueTexto : tema.cor.borda,
            borderWidth: abaPerfilAtiva ? 2 : 1,
            borderRadius: retraido ? 24 : tema.raio.pequeno,
          },
          pressed && estilos.pressionado,
        ]}
      >
        {retraido ? (
          <AvatarUsuario nome={nome} avatarUrl={avatarUrl} tamanho={38} />
        ) : (
          <>
            <View style={estilos.avatarEnvoltorio}>
              <AvatarUsuario nome={nome} avatarUrl={avatarUrl} tamanho={36} />
            </View>
            <PicoteVertical corFundoCorte={tema.cor.superficie} tamanhoCorte={12} />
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
          </>
        )}
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Sair do app"
        disabled={saindo}
        onPress={() => {
          void aoSair();
        }}
        style={({ pressed }) => [
          retraido ? estilos.botaoSairRetraido : estilos.botaoSairSidebar,
          pressed && estilos.pressionado,
          saindo && estilos.saindo,
        ]}
      >
        <IconeSair cor={tema.cor.textoSuave} tamanho={20} />
        {!retraido ? (
          <Text
            style={[
              estilos.textoSairSidebar,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.textoSemi },
            ]}
          >
            Sair do app
          </Text>
        ) : null}
      </Pressable>
    </View>
  );
}

function BlocoIdentidadeComPerfil({
  abaPerfilAtiva,
  retraido,
  aoAbrirPerfil,
}: {
  abaPerfilAtiva: boolean;
  retraido: boolean;
  aoAbrirPerfil: () => void;
}) {
  const sessaoCtx = useSessionOpcional();
  const perfil = usePerfil();

  if (!sessaoCtx?.sessao) {
    return null;
  }

  const email = sessaoCtx.sessao.user.email ?? 'Conta conectada';
  const nome = perfil.nomeExibicao || derivarNomeUsuario(perfil.displayName, email);

  return (
    <BlocoIdentidadeVisual
      nome={nome}
      email={email}
      avatarUrl={perfil.avatarUrl}
      abaPerfilAtiva={abaPerfilAtiva}
      retraido={retraido}
      aoAbrirPerfil={aoAbrirPerfil}
    />
  );
}

function BlocoIdentidadeSomenteSessao({
  abaPerfilAtiva,
  retraido,
  aoAbrirPerfil,
}: {
  abaPerfilAtiva: boolean;
  retraido: boolean;
  aoAbrirPerfil: () => void;
}) {
  const sessaoCtx = useSessionOpcional();

  if (!sessaoCtx?.sessao) {
    return null;
  }

  const email = sessaoCtx.sessao.user.email ?? 'Conta conectada';
  const nome = derivarNomeUsuario(null, email);

  return (
    <BlocoIdentidadeVisual
      nome={nome}
      email={email}
      avatarUrl={null}
      abaPerfilAtiva={abaPerfilAtiva}
      retraido={retraido}
      aoAbrirPerfil={aoAbrirPerfil}
    />
  );
}

function ItemNavCabine({
  ativo,
  retraido,
  onPress,
}: {
  ativo: boolean;
  retraido: boolean;
  onPress: () => void;
}) {
  const { tema } = useTema();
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
        retraido ? estilos.itemNavRetraido : estilos.itemNav,
        {
          borderRadius: tema.raio.pequeno,
          backgroundColor: ativo ? tema.cor.destaqueSuave : 'transparent',
        },
        pressed && estilos.pressionado,
      ]}
    >
      <IconeProjetor cor={corItem} tamanho={22} />
      {!retraido ? (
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
      ) : null}
    </Pressable>
  );
}

/** Layout responsivo que exibe barra lateral retrátil no desktop (> 960 px) e delega ao menu inferior em tablets/mobile. */
export function ShellWeb({ children, abaAtiva = null }: ShellWebProps) {
  const { tema, temaId, definirTema } = useTema();
  const { ehDesktop } = useResponsivo();
  const sessaoCtx = useSessionOpcional();
  const router = useRouter();
  const queryClient = useContext(QueryClientContext);
  const [menuRetraido, setMenuRetraido] = useState(false);

  useEffect(() => {
    let ativo = true;
    AsyncStorage.getItem(CHAVE_SIDEBAR_RETRAIDA)
      .then((valor) => {
        if (ativo && valor === '1') {
          setMenuRetraido(true);
        }
      })
      .catch(() => {
        // Ignora erro de leitura de preferência visual.
      });
    return () => {
      ativo = false;
    };
  }, []);

  function alternarSidebar() {
    setMenuRetraido((anterior) => {
      const proximo = !anterior;
      void AsyncStorage.setItem(CHAVE_SIDEBAR_RETRAIDA, proximo ? '1' : '0').catch(
        () => {},
      );
      return proximo;
    });
  }

  if (!ehDesktop) {
    return (
      <View
        style={[
          estilos.mobileRaiz,
          { backgroundColor: tema.cor.fundo },
          estiloTexturaWeb(tema.extras.texturaFundoCss),
        ]}
      >
        {children}
      </View>
    );
  }

  const corTextoAi =
    razaoContraste(tema.extras.logo.textoAi, tema.cor.superficie) >= 3
      ? tema.extras.logo.textoAi
      : tema.cor.destaque;

  return (
    <View
      style={[
        estilos.shell,
        { backgroundColor: tema.cor.fundo },
        estiloTexturaWeb(tema.extras.texturaFundoCss),
      ]}
    >
      <View
        testID="sidebar-desktop"
        style={[
          estilos.sidebar,
          menuRetraido ? estilos.sidebarRetraida : estilos.sidebarExpandida,
          {
            backgroundColor: tema.cor.superficie,
            borderRightColor: tema.cor.borda,
          },
        ]}
      >
        <View
          style={
            menuRetraido ? estilos.topoSidebarRetraido : estilos.topoSidebarExpandido
          }
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ir para Bilheteria"
            onPress={() => router.push('/')}
            style={({ pressed }) => [
              menuRetraido ? estilos.marcaBotaoRetraida : estilos.marcaBotao,
              pressed && estilos.pressionado,
            ]}
          >
            <Logo tamanho="pequeno" />
            {!menuRetraido ? (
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
            ) : null}
          </Pressable>

          <Pressable
            testID="botao-alternar-sidebar"
            accessibilityRole="button"
            accessibilityLabel={
              menuRetraido ? 'Expandir menu lateral' : 'Retrair menu lateral'
            }
            accessibilityState={{ expanded: !menuRetraido }}
            onPress={alternarSidebar}
            style={({ pressed }) => [
              estilos.botaoAlternarSidebar,
              {
                borderColor: tema.cor.borda,
                backgroundColor: tema.cor.cartao,
                borderRadius: tema.raio.pequeno,
              },
              pressed && estilos.pressionado,
            ]}
          >
            {menuRetraido ? (
              <IconeExpandirMenu cor={tema.cor.textoSuave} tamanho={18} />
            ) : (
              <IconeRetrairMenu cor={tema.cor.textoSuave} tamanho={18} />
            )}
          </Pressable>
        </View>

        <View style={[estilos.navegacao, menuRetraido && estilos.navegacaoRetraida]}>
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
                  menuRetraido ? estilos.itemNavRetraido : estilos.itemNav,
                  {
                    borderRadius: tema.raio.pequeno,
                    backgroundColor: ativo ? tema.cor.destaqueSuave : 'transparent',
                  },
                  pressed && estilos.pressionado,
                ]}
              >
                {item.renderizarIcone(corItem)}
                {!menuRetraido ? (
                  <View style={estilos.itemNavTextos}>
                    <Text
                      style={[
                        estilos.itemNavTexto,
                        {
                          color: corItem,
                          fontFamily: ativo
                            ? tema.fonte.textoNegrito
                            : tema.fonte.textoSemi,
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
                ) : null}
              </Pressable>
            );
          })}

          {queryClient && sessaoCtx?.sessao ? (
            <ItemNavCabine
              ativo={abaAtiva === 'cabine'}
              retraido={menuRetraido}
              onPress={() => router.push('/cabine')}
            />
          ) : null}
        </View>

        <View
          style={[estilos.rodapeSidebar, menuRetraido && estilos.rodapeSidebarRetraido]}
        >
          <View style={[estilos.blocoTema, menuRetraido && estilos.blocoTemaRetraido]}>
            {!menuRetraido ? (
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
            ) : null}
            <View
              style={
                menuRetraido
                  ? estilos.grupoTemasRapidosRetraido
                  : estilos.grupoTemasRapidos
              }
            >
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
                      menuRetraido
                        ? estilos.botaoTemaRapidoRetraido
                        : estilos.botaoTemaRapido,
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
                        tamanho={menuRetraido ? 16 : 20}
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
              retraido={menuRetraido}
              aoAbrirPerfil={() => router.push('/perfil')}
            />
          ) : (
            <BlocoIdentidadeSomenteSessao
              abaPerfilAtiva={abaAtiva === 'perfil'}
              retraido={menuRetraido}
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
    borderRightWidth: 1,
    paddingVertical: 24,
    gap: 24,
  },
  sidebarExpandida: {
    width: 272,
    paddingHorizontal: 18,
  },
  sidebarRetraida: {
    width: 92,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  topoSidebarExpandido: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  topoSidebarRetraido: {
    alignItems: 'center',
    gap: 10,
  },
  marcaBotao: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  marcaBotaoRetraida: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoAlternarSidebar: {
    width: 44,
    height: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  marcaTexto: {
    fontSize: 18,
    flexShrink: 1,
  },
  navegacao: {
    gap: 6,
  },
  navegacaoRetraida: {
    width: '100%',
    alignItems: 'center',
  },
  itemNav: {
    minHeight: 52,
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  itemNavRetraido: {
    width: 56,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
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
  rodapeSidebarRetraido: {
    width: '100%',
    alignItems: 'center',
  },
  blocoTema: {
    gap: 10,
  },
  blocoTemaRetraido: {
    alignItems: 'center',
  },
  rotuloTema: {
    fontSize: 13,
    fontWeight: '600',
  },
  grupoTemasRapidos: {
    flexDirection: 'row',
    gap: 8,
  },
  grupoTemasRapidosRetraido: {
    width: 72,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
  },
  botaoTemaRapido: {
    width: 44,
    height: 44,
    borderRadius: 22,
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoTemaRapidoRetraido: {
    width: 32,
    height: 32,
    borderRadius: 16,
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
  meboxRetraido: {
    alignItems: 'center',
  },
  cartaoUsuario: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'stretch',
    overflow: 'hidden',
  },
  cartaoUsuarioRetraido: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarEnvoltorio: {
    paddingLeft: 8,
    paddingRight: 2,
    paddingVertical: 6,
    justifyContent: 'center',
  },
  dadosUsuario: {
    flex: 1,
    minWidth: 0,
    paddingRight: 10,
    paddingVertical: 6,
    justifyContent: 'center',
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
  botaoSairRetraido: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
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
