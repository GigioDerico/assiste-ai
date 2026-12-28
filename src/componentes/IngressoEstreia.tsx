import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTema } from '../temas/ThemeProvider';
import { PicoteHorizontal } from './Picote';

const PASSOS = ['Nome e tema', 'Gêneros'];

/** Ingresso que se completa durante a Sessão de estreia. */
export function IngressoEstreia({
  nome,
  papel,
  generos,
  passo,
  compacto = false,
  corAtras,
}: {
  nome: string;
  papel: string;
  generos: string;
  /** Passo atual, a partir de 1. */
  passo: number;
  compacto?: boolean;
  /** Cor do fundo atrás do ingresso, para os furos do picote. */
  corAtras: string;
}) {
  const { tema } = useTema();
  const suave = { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto };
  const forte = { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi };
  const faixa = { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito };
  const dados = [
    ['Entrada', papel],
    ['Tema', tema.rotulo],
    ['Gêneros', generos],
  ];

  return (
    <View
      style={[
        estilos.ingresso,
        {
          backgroundColor: tema.cor.superficie,
          borderColor: tema.cor.borda,
          borderRadius: tema.raio.cartao,
        },
      ]}
    >
      <View style={[estilos.topo, { backgroundColor: tema.cor.cartao }]}>
        <Text style={[estilos.textoTopo, faixa]}>SESSÃO DE ESTREIA</Text>
        <Text style={[estilos.textoTopo, faixa]}>ADMITE 1</Text>
      </View>

      <View style={[estilos.corpo, compacto && estilos.corpoCompacto]}>
        <Text style={[estilos.rotulo, suave]}>Em nome de</Text>
        <Text
          numberOfLines={3}
          style={{
            fontSize: compacto ? 28 : 34,
            color: nome ? tema.cor.destaqueTexto : tema.cor.textoSuave,
            fontFamily: tema.fonte.titulo,
            fontWeight: tema.fonte.tituloPeso,
            textTransform: tema.fonte.tituloTransform,
            letterSpacing: tema.fonte.tituloEspacamento,
          }}
        >
          {nome || 'Seu nome aqui'}
        </Text>
        {compacto
          ? null
          : dados.map(([rotulo, valor]) => (
              <View key={rotulo}>
                <Text style={[estilos.rotulo, suave]}>{rotulo}</Text>
                <Text style={[estilos.valor, forte]}>{valor}</Text>
              </View>
            ))}
      </View>

      <PicoteHorizontal corFundoCorte={corAtras} />

      <View style={estilos.passos}>
        {PASSOS.map((rotulo, indice) => {
          const numero = indice + 1;
          const feito = numero < passo;
          const atual = numero === passo;
          const situacao = feito ? 'feito' : atual ? 'você está aqui' : 'falta';
          return (
            <View
              key={rotulo}
              accessible
              accessibilityLabel={`${rotulo}: ${situacao}`}
              style={estilos.passo}
            >
              <View
                style={[
                  estilos.marca,
                  {
                    backgroundColor: feito ? tema.cor.destaque : 'transparent',
                    borderColor:
                      feito || atual ? tema.cor.destaqueTexto : tema.cor.textoSuave,
                    borderStyle: feito || atual ? 'solid' : 'dashed',
                  },
                ]}
              >
                <Text
                  style={{
                    color: feito
                      ? tema.cor.sobreDestaque
                      : atual
                        ? tema.cor.destaqueTexto
                        : tema.cor.textoSuave,
                    fontFamily: tema.fonte.textoNegrito,
                  }}
                >
                  {feito ? '✓' : numero}
                </Text>
              </View>
              <Text style={[estilos.rotulo, feito || atual ? forte : suave]}>
                {rotulo}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  ingresso: { borderWidth: 1, overflow: 'hidden' },
  topo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  textoTopo: { fontSize: 12, letterSpacing: 1.2 },
  corpo: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 12, gap: 12 },
  corpoCompacto: { paddingTop: 14, paddingBottom: 4, gap: 2 },
  rotulo: { fontSize: 13 },
  valor: { fontSize: 16 },
  passos: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
  passo: { flex: 1, alignItems: 'center', gap: 6 },
  marca: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
