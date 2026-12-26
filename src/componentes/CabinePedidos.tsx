import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { PedidoAcesso } from '../dados/consultas/cabine';
import { formatarDataCurtaPtBr } from '../dominio/avaliacoes';
import { telefoneParaCampo } from '../dominio/convites';
import { useTema } from '../temas/ThemeProvider';
import { useResponsivo } from '../temas/useResponsivo';
import { Botao } from './Botao';

/** Lista da Cabine com quem pediu para entrar no app. */
export function CabinePedidos({
  pedidos,
  aoConvidar,
  aoDispensar,
}: {
  pedidos: PedidoAcesso[];
  aoConvidar: (pedido: PedidoAcesso) => void;
  aoDispensar: (pedido: PedidoAcesso) => void;
}) {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();
  const suave = { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto };

  return (
    <View style={estilos.secao}>
      <Text
        style={{
          fontSize: ehDesktop ? 22 : 18,
          color: tema.cor.texto,
          fontFamily: tema.fonte.titulo,
          fontWeight: tema.fonte.tituloPeso,
          textTransform: tema.fonte.tituloTransform,
          letterSpacing: tema.fonte.tituloEspacamento,
        }}
      >
        {pedidos.length > 0
          ? `Pedidos de acesso (${pedidos.length})`
          : 'Pedidos de acesso'}
      </Text>
      {pedidos.length === 0 ? (
        <Text style={[estilos.texto, suave]}>Nenhum pedido no momento.</Text>
      ) : null}
      {pedidos.map((pedido) => (
        <View
          key={pedido.id}
          style={[
            estilos.cartao,
            ehDesktop && estilos.cartaoDesktop,
            {
              backgroundColor: tema.cor.cartao,
              borderColor: tema.cor.borda,
              borderRadius: tema.raio.cartao,
            },
          ]}
        >
          <View style={[estilos.dados, ehDesktop && estilos.dadosDesktop]}>
            <Text
              style={[
                estilos.nome,
                { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
              ]}
            >
              {pedido.name}
            </Text>
            <Text style={[estilos.meta, suave]}>
              {[
                pedido.email,
                pedido.phone ? telefoneParaCampo(pedido.phone) : null,
                formatarDataCurtaPtBr(pedido.createdAt.slice(0, 10)),
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
            {pedido.note ? (
              <Text
                style={[
                  estilos.texto,
                  { color: tema.cor.texto, fontFamily: tema.fonte.texto },
                ]}
              >
                {`“${pedido.note}”`}
              </Text>
            ) : null}
          </View>
          <View style={estilos.acoes}>
            <Botao
              titulo="Enviar convite"
              accessibilityLabel={`Enviar convite para ${pedido.name}`}
              onPress={() => aoConvidar(pedido)}
            />
            <Botao
              titulo="Dispensar"
              variante="fantasma"
              accessibilityLabel={`Dispensar pedido de ${pedido.name}`}
              onPress={() => aoDispensar(pedido)}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  secao: { gap: 14 },
  cartao: { borderWidth: 1, padding: 16, gap: 12 },
  cartaoDesktop: { flexDirection: 'row', alignItems: 'center' },
  dados: { gap: 4 },
  dadosDesktop: { flex: 1 },
  nome: { fontSize: 15, fontWeight: '700' },
  meta: { fontSize: 13 },
  texto: { fontSize: 14, lineHeight: 20 },
  acoes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
