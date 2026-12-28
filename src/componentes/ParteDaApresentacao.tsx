import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ComponentRef,
} from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';

import type { Retangulo } from '../dominio/posicaoDoCartao';
import type { ParteId } from '../dominio/roteiroDaApresentacao';

interface Lista {
  medir: (aoMedir: (y: number, deslocamento: number) => void) => void;
  rolar: (y: number, animado: boolean) => void;
}

/** Uma seção na tela que a apresentação sabe medir e trazer para a vista. */
export interface SecaoRegistrada {
  /** A mesma parte pode ter mais de uma seção; vale a de menor ordem. */
  ordem: number;
  medir: (aoMedir: (retangulo: Retangulo) => void) => void;
  lista: Lista | null;
}

interface ValorApresentacao {
  aberta: boolean;
  rever: () => void;
  registrar: (parte: ParteId, secao: SecaoRegistrada) => () => void;
}

/** Valor sem provedor: telas abertas fora das abas e testes. */
export const APRESENTACAO_FECHADA: ValorApresentacao = {
  aberta: false,
  rever: () => undefined,
  registrar: () => () => undefined,
};

export const ApresentacaoContexto =
  createContext<ValorApresentacao>(APRESENTACAO_FECHADA);
const ListaContexto = createContext<Lista | null>(null);

/** Diz se a apresentação está aberta e permite abri-la de novo. */
export function useApresentacao() {
  return useContext(ApresentacaoContexto);
}

/** Marca a seção que a apresentação destaca em uma das partes. */
export function ParteDaApresentacao({
  parte,
  ordem = 0,
  children,
}: {
  parte: ParteId;
  ordem?: number;
  children: React.ReactNode;
}) {
  const { registrar } = useApresentacao();
  const lista = useContext(ListaContexto);
  const ref = useRef<ComponentRef<typeof View>>(null);

  useEffect(
    () =>
      registrar(parte, {
        ordem,
        lista,
        medir: (aoMedir) =>
          ref.current?.measureInWindow((x, y, largura, altura) =>
            aoMedir({ x, y, largura, altura }),
          ),
      }),
    [lista, ordem, parte, registrar],
  );

  return (
    <View ref={ref} collapsable={false}>
      {children}
    </View>
  );
}

/** `ScrollView` que a apresentação consegue rolar até a seção explicada. */
export function RolagemDaApresentacao({ children, ...props }: ScrollViewProps) {
  const { aberta } = useApresentacao();
  const caixaRef = useRef<ComponentRef<typeof View>>(null);
  const rolagemRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const deslocamentoRef = useRef(0);
  const lista = useMemo<Lista>(
    () => ({
      medir: (aoMedir) =>
        caixaRef.current?.measureInWindow((_x, y) => aoMedir(y, deslocamentoRef.current)),
      rolar: (y, animado) => rolagemRef.current?.scrollTo({ y, animated: animado }),
    }),
    [],
  );

  return (
    <View ref={caixaRef} collapsable={false} style={estilos.caixa}>
      <ScrollView
        {...props}
        ref={rolagemRef}
        scrollEventThrottle={16}
        onScroll={(evento) => {
          deslocamentoRef.current = evento.nativeEvent.contentOffset.y;
        }}
      >
        <ListaContexto.Provider value={lista}>{children}</ListaContexto.Provider>
        {aberta ? <View testID="folga-apresentacao" style={estilos.folga} /> : null}
      </ScrollView>
    </View>
  );
}

const estilos = StyleSheet.create({
  caixa: { flex: 1, minHeight: 0 },
  // Sem ela, a última seção da lista não sobe o bastante para o cartão caber embaixo.
  folga: { height: 480 },
});
