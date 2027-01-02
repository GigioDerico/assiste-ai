import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';

import { gravarItem, lerItem } from '../dados/armazenamento';
import { useChamadaRepriseBilheteria } from '../dados/consultas/reprise';
import { useSessionOpcional } from '../dados/sessao';
import {
  NOME_REPRISE,
  NOME_REPRISE_MINUSCULO,
  rotuloPeriodoReprise,
} from '../dominio/reprise';
import { useTema } from '../temas/ThemeProvider';
import { PicoteHorizontal } from './Picote';

export function chaveDispensarChamadaReprise(userId: string, inicio: string): string {
  return `assisteai.reprise.dispensada.${userId}.${inicio}`;
}

/**
 * Chamada da Reprise ANUAL no topo da Bilheteria durante o mês de liberação.
 * Depois que a pessoa já assistiu, oferece "Não mostrar mais" para ocultar da página inicial
 * (a reprise continua acessível em Programação → Sessões vistas).
 */
export function ChamadaReprise() {
  const { tema } = useTema();
  const router = useRouter();
  const sessaoCtx = useSessionOpcional();
  const chamadaQuery = useChamadaRepriseBilheteria();
  const chamada = chamadaQuery.data;

  const userId = sessaoCtx?.sessao?.user?.id ?? 'anon';
  const chaveStorage = chamada
    ? chaveDispensarChamadaReprise(userId, chamada.periodo.inicio)
    : null;

  const [estadoDispensada, setEstadoDispensada] = useState<{
    chave: string;
    oculta: boolean;
  } | null>(null);

  useEffect(() => {
    if (!chaveStorage) return;
    let cancelado = false;
    void lerItem(chaveStorage)
      .then((valor) => {
        if (!cancelado) {
          setEstadoDispensada({ chave: chaveStorage, oculta: valor === '1' });
        }
      })
      .catch(() => {
        if (!cancelado) {
          setEstadoDispensada({ chave: chaveStorage, oculta: false });
        }
      });
    return () => {
      cancelado = true;
    };
  }, [chaveStorage]);

  if (!chamada || !chaveStorage) {
    return null;
  }

  // Enquanto não leu o armazenamento ou se foi dispensada, não pisca na tela.
  const carregouPreferencia = estadoDispensada?.chave === chaveStorage;
  if (!carregouPreferencia || estadoDispensada.oculta) {
    return null;
  }

  const { periodo, resumoSubtitulo, jaVista } = chamada;
  const rotulo = rotuloPeriodoReprise(periodo);
  const titulo =
    periodo.tipo === 'ano'
      ? `${NOME_REPRISE} ${rotulo.de}`
      : `Sua ${NOME_REPRISE_MINUSCULO} ${rotulo.de}`;
  const rota = `/reprise/${periodo.tipo}/${periodo.slug}`;

  function dispensar() {
    if (!chaveStorage) return;
    setEstadoDispensada({ chave: chaveStorage, oculta: true });
    void gravarItem(chaveStorage, '1').catch(() => undefined);
  }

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
          accessibilityLabel="Ver todas as reprises em Sessões vistas"
          onPress={() => router.push('/listas?reprises=1')}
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

        {jaVista ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Não mostrar mais esta chamada na página inicial"
            onPress={dispensar}
            style={({ pressed }) => [
              estilos.botaoSecundario,
              pressed && estilos.pressionado,
            ]}
          >
            <Text
              style={[
                estilos.textoDispensar,
                { color: tema.cor.sobreDestaque, fontFamily: tema.fonte.texto },
              ]}
            >
              Não mostrar mais
            </Text>
          </Pressable>
        ) : null}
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
    flexWrap: 'wrap',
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
  textoDispensar: {
    fontSize: 14,
    opacity: 0.9,
  },
  pressionado: {
    opacity: 0.8,
  },
});
