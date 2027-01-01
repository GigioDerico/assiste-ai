import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';

import { useChamadaRepriseBilheteria } from '../dados/consultas/reprise';
import {
  NOME_REPRISE,
  NOME_REPRISE_MINUSCULO,
  rotuloPeriodoReprise,
} from '../dominio/reprise';
import { useTema } from '../temas/ThemeProvider';
import { PicoteHorizontal } from './Picote';

/**
 * Chamada da Reprise no topo da Bilheteria (primeiros 7 dias do mês e janeiro inteiro).
 * Fica oculta quando fora da janela ou quando a pessoa ainda não atingiu o mínimo do período.
 */
export function ChamadaReprise() {
  const { tema } = useTema();
  const router = useRouter();
  const chamadaQuery = useChamadaRepriseBilheteria();
  const chamada = chamadaQuery.data;

  if (!chamada) {
    return null;
  }

  const { periodo, resumoSubtitulo } = chamada;
  const rotulo = rotuloPeriodoReprise(periodo);
  const titulo =
    periodo.tipo === 'ano'
      ? `${NOME_REPRISE} ${rotulo.de}`
      : `Sua ${NOME_REPRISE_MINUSCULO} ${rotulo.de}`;
  const rota = `/reprise/${periodo.tipo}/${periodo.slug}`;

  return (
    <View
      testID="chamada-reprise-bilheteria"
      style={[
        estilos.cartao,
        {
          backgroundColor: tema.cor.destaque,
          borderRadius: tema.raio.cartao,
        },
      ]}
    >
      <View style={estilos.topo}>
        <View style={estilos.roloMini}>
          <Svg width={74} height={74} viewBox="0 0 84 84" fill="none">
            <Path
              d="M42 0V84M0 42H84"
              stroke={tema.cor.sobreDestaque}
              strokeWidth={1.5}
              strokeOpacity={0.5}
            />
            <Circle
              cx={42}
              cy={42}
              r={38}
              stroke={tema.cor.sobreDestaque}
              strokeWidth={3}
            />
            <Circle
              cx={42}
              cy={42}
              r={31}
              stroke={tema.cor.sobreDestaque}
              strokeWidth={1.5}
            />
          </Svg>
          <Text
            style={[
              estilos.roloTexto,
              {
                color: tema.cor.sobreDestaque,
                fontFamily: tema.fonte.titulo,
                fontWeight: tema.fonte.tituloPeso,
                fontSize: rotulo.numeroRolo.length > 2 ? 20 : 28,
              },
            ]}
          >
            {periodo.tipo === 'ano' ? String(periodo.ano).slice(-2) : rotulo.numeroRolo}
          </Text>
        </View>

        <View style={estilos.textos}>
          <Text
            style={[
              estilos.titulo,
              {
                color: tema.cor.sobreDestaque,
                fontFamily: tema.fonte.titulo,
                fontWeight: tema.fonte.tituloPeso,
                textTransform: tema.fonte.tituloTransform,
                letterSpacing: tema.fonte.tituloEspacamento,
              },
            ]}
          >
            {titulo}
          </Text>
          <Text
            style={[
              estilos.subtitulo,
              { color: tema.cor.sobreDestaque, fontFamily: tema.fonte.texto },
            ]}
          >
            {resumoSubtitulo}
          </Text>
        </View>
      </View>

      <PicoteHorizontal corFundoCorte={tema.cor.fundo} tamanhoCorte={18} />

      <View style={estilos.acoes}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Assistir ${titulo}`}
          onPress={() => router.push(rota)}
          style={({ pressed }) => [
            estilos.botaoPrimario,
            {
              backgroundColor: tema.cor.sobreDestaque,
              borderRadius: tema.raio.botao,
            },
            pressed && estilos.pressionado,
          ]}
        >
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
            <Path d="M7 5L19 12L7 19V5Z" fill={tema.cor.destaque} />
          </Svg>
          <Text
            style={[
              estilos.textoPrimario,
              { color: tema.cor.destaque, fontFamily: tema.fonte.textoNegrito },
            ]}
          >
            Assistir
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ver todas as reprises na Carteirinha"
          onPress={() => router.push('/perfil')}
          style={({ pressed }) => [
            estilos.botaoSecundario,
            pressed && estilos.pressionado,
          ]}
        >
          <Text
            style={[
              estilos.textoSecundario,
              { color: tema.cor.sobreDestaque, fontFamily: tema.fonte.textoSemi },
            ]}
          >
            Ver todas
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  cartao: {
    overflow: 'hidden',
    marginBottom: 18,
  },
  topo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
  },
  roloMini: {
    width: 74,
    height: 74,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  roloTexto: {
    position: 'absolute',
    textAlign: 'center',
  },
  textos: {
    flex: 1,
    gap: 4,
  },
  titulo: {
    fontSize: 22,
    lineHeight: 26,
  },
  subtitulo: {
    fontSize: 14,
    lineHeight: 20,
    opacity: 0.92,
  },
  acoes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 16,
  },
  botaoPrimario: {
    minHeight: 44,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  textoPrimario: {
    fontSize: 15,
  },
  botaoSecundario: {
    minHeight: 44,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoSecundario: {
    fontSize: 15,
  },
  pressionado: {
    opacity: 0.8,
  },
});
