import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useRouter } from 'expo-router';

import { useTema } from '../temas/ThemeProvider';
import { Botao } from './Botao';
import { Cartao } from './Cartao';

export interface SkeletonProps {
  largura?: DimensionValue;
  altura?: number;
  raio?: number;
  style?: StyleProp<ViewStyle>;
}

/** Bloco cinza suave de carregamento no formato aproximado do conteúdo. */
export function Skeleton({
  largura = '100%',
  altura = 20,
  raio,
  style,
}: SkeletonProps) {
  const { tema } = useTema();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          width: largura,
          height: altura,
          borderRadius: raio ?? tema.raio.pequeno,
          backgroundColor: tema.cor.rebaixada,
        },
        style,
      ]}
    />
  );
}

export interface EmptyStateProps {
  titulo: string;
  descricao?: string;
  acaoRotulo?: string;
  onAcao?: () => void;
}

/** Cartão de estado vazio padronizado com mensagem e ação opcional. */
export function EmptyState({
  titulo,
  descricao,
  acaoRotulo,
  onAcao,
}: EmptyStateProps) {
  const { tema } = useTema();
  return (
    <Cartao style={estilos.cartaoEstado}>
      <Text
        style={[
          estilos.tituloEstado,
          { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
        ]}
      >
        {titulo}
      </Text>
      {descricao ? (
        <Text
          style={[
            estilos.descricaoEstado,
            { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
          ]}
        >
          {descricao}
        </Text>
      ) : null}
      {acaoRotulo && onAcao ? (
        <Botao titulo={acaoRotulo} variante="secundario" onPress={onAcao} />
      ) : null}
    </Cartao>
  );
}

export interface ErrorStateProps {
  titulo?: string;
  descricao?: string;
  tela?: string;
  codigoErro?: string;
  onTentarNovamente?: () => void;
}

/** Estado de erro padronizado com "Tentar de novo" e atalho para "Reportar um problema". */
export function ErrorState({
  titulo = 'Não deu para carregar agora',
  descricao,
  tela,
  codigoErro,
  onTentarNovamente,
}: ErrorStateProps) {
  const { tema } = useTema();
  const router = useRouter();

  function abrirReporte() {
    const query = new URLSearchParams();
    if (tela) query.set('tela', tela);
    if (codigoErro) query.set('erro', codigoErro);
    const sufixo = query.toString();
    router.push((sufixo ? `/reportar?${sufixo}` : '/reportar') as never);
  }

  return (
    <Cartao style={estilos.cartaoEstado}>
      <Text
        style={[
          estilos.tituloEstado,
          { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
        ]}
      >
        {titulo}
      </Text>
      {descricao ? (
        <Text
          style={[
            estilos.descricaoEstado,
            { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
          ]}
        >
          {descricao}
        </Text>
      ) : null}
      <View style={estilos.acoesErro}>
        {onTentarNovamente ? (
          <Botao titulo="Tentar de novo" onPress={onTentarNovamente} />
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Reportar um problema"
          onPress={abrirReporte}
          style={({ pressed }) => [estilos.linkReporte, pressed && estilos.pressionado]}
        >
          <Text
            style={[
              estilos.textoLinkReporte,
              { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoSemi },
            ]}
          >
            Reportar um problema
          </Text>
        </Pressable>
      </View>
    </Cartao>
  );
}

/** Faixa de aviso quando o usuário está sem conexão com a internet. */
export function OfflineBanner() {
  const { tema } = useTema();
  return (
    <View
      accessibilityRole="alert"
      style={[
        estilos.bannerOffline,
        {
          backgroundColor: tema.cor.superficie,
          borderColor: tema.cor.borda,
          borderRadius: tema.raio.pequeno,
        },
      ]}
    >
      <Text
        style={[
          estilos.textoBannerOffline,
          { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
        ]}
      >
        Sem conexão. Mostrando o que já estava salvo.
      </Text>
    </View>
  );
}

/** Página não encontrada padronizada com retorno para a Bilheteria. */
export function NotFound({
  titulo = 'Não encontramos esta página.',
  onVoltarBilheteria,
}: {
  titulo?: string;
  onVoltarBilheteria?: () => void;
}) {
  const { tema } = useTema();
  const router = useRouter();

  return (
    <Cartao style={estilos.cartaoEstado}>
      <Text
        style={[
          estilos.tituloEstado,
          { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
        ]}
      >
        {titulo}
      </Text>
      <Botao
        titulo="Ir para a Bilheteria"
        onPress={() => {
          if (onVoltarBilheteria) {
            onVoltarBilheteria();
            return;
          }
          router.replace('/');
        }}
      />
    </Cartao>
  );
}

interface ErrorBoundaryProps {
  tela?: string;
  children: ReactNode;
}

interface ErrorBoundaryState {
  erro: Error | null;
}

/** Limite de erro por rota para capturar falhas inesperadas sem derrubar o app inteiro. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { erro: null };
  }

  static getDerivedStateFromError(erro: Error): ErrorBoundaryState {
    return { erro };
  }

  componentDidCatch(erro: Error, info: ErrorInfo) {
    console.error('Erro capturado por ErrorBoundary:', erro, info);
  }

  render() {
    if (this.state.erro) {
      return (
        <View style={estilos.envoltorioBoundary}>
          <ErrorState
            titulo="Algo deu errado nesta tela."
            tela={this.props.tela}
            codigoErro={this.state.erro.message}
            onTentarNovamente={() => this.setState({ erro: null })}
          />
        </View>
      );
    }

    return this.props.children;
  }
}

const estilos = StyleSheet.create({
  cartaoEstado: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  tituloEstado: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  descricaoEstado: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  acoesErro: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginTop: 4,
  },
  linkReporte: {
    minHeight: 44,
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  textoLinkReporte: {
    fontSize: 14,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  bannerOffline: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
  },
  textoBannerOffline: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  envoltorioBoundary: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  pressionado: {
    opacity: 0.78,
  },
});
