import React, { useCallback } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';

import { useAssistindoAgoraFeed } from '../dados/consultas/assistindo';
import { LIMITE_CARDS_NA_SALA } from '../dominio/salaAgora';
import { useTema } from '../temas/ThemeProvider';
import { Botao } from './Botao';
import { SalaAgoraCartoes } from './SalaAgoraCartoes';

/** Recarrega ao voltar para a tela: não há tempo real aqui. */
function useRecarregarAoFocar(refetch: () => unknown) {
  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );
}

function IconeSetaDireita({ cor }: { cor: string }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 6l6 6-6 6"
        stroke={cor}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Cartão tracejado exibido quando ninguém marcou nada nos últimos 7 dias. */
export function SalaVazia() {
  const { tema } = useTema();
  const router = useRouter();

  return (
    <View
      testID="sala-vazia"
      style={[
        estilos.vazia,
        {
          borderColor: tema.cor.textoSuave,
          borderRadius: tema.raio.cartao,
          backgroundColor: tema.cor.superficie,
        },
      ]}
    >
      <Text
        style={[
          estilos.vaziaTitulo,
          {
            color: tema.cor.texto,
            fontFamily: tema.fonte.titulo,
            fontWeight: tema.fonte.tituloPeso,
            textTransform: tema.fonte.tituloTransform,
            letterSpacing: tema.fonte.tituloEspacamento,
          },
        ]}
      >
        A sala está vazia
      </Text>
      <Text
        style={[
          estilos.vaziaTexto,
          { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
        ]}
      >
        Ninguém marcou nada nos últimos 7 dias. Está vendo alguma coisa? Toque no projetor
        do título e apareça aqui.
      </Text>
      <Botao
        titulo="Buscar um título"
        variante="secundario"
        onPress={() => router.push('/' as never)}
      />
    </View>
  );
}

/** Bloco do Cineclube: os 6 ingressos mais recentes de quem está vendo algo agora. */
export function NaSalaAgora() {
  const { tema } = useTema();
  const router = useRouter();
  const feed = useAssistindoAgoraFeed(100);
  useRecarregarAoFocar(feed.refetch);

  const total = feed.itens.length;
  const visiveis = feed.itens.slice(0, LIMITE_CARDS_NA_SALA);
  const suave = { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto };

  return (
    <View style={estilos.bloco}>
      <View style={estilos.cabecalho}>
        <View style={estilos.cabecalhoLinha}>
          <Text
            style={[
              estilos.titulo,
              {
                color: tema.cor.texto,
                fontFamily: tema.fonte.titulo,
                fontWeight: tema.fonte.tituloPeso,
                textTransform: tema.fonte.tituloTransform,
                letterSpacing: tema.fonte.tituloEspacamento,
              },
            ]}
          >
            Na sala
          </Text>

          {total > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Ver todos (${total})`}
              onPress={() => router.push('/assistindo' as never)}
              style={({ pressed }) => [
                estilos.botaoVerTodos,
                pressed && estilos.pressionado,
              ]}
            >
              <Text
                style={[
                  estilos.textoVerTodos,
                  { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                {`Ver todos (${total})`}
              </Text>
              <IconeSetaDireita cor={tema.cor.destaqueTexto} />
            </Pressable>
          ) : null}
        </View>

        <Text style={[estilos.ajuda, suave]}>
          O que as pessoas estão vendo. O tempo conta de quando cada uma marcou.
        </Text>
      </View>

      {feed.isError ? (
        <View style={estilos.erro}>
          <Text style={suave}>Não foi possível carregar quem está assistindo.</Text>
          <Botao
            titulo="Tentar novamente"
            variante="secundario"
            onPress={() => {
              void feed.refetch();
            }}
          />
        </View>
      ) : feed.isLoading && total === 0 ? (
        <ActivityIndicator color={tema.cor.destaque} />
      ) : total === 0 ? (
        <SalaVazia />
      ) : (
        <SalaAgoraCartoes itens={visiveis} agora={new Date(feed.atualizadoEm)} />
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  bloco: {
    gap: 14,
  },
  cabecalho: {
    gap: 2,
  },
  cabecalhoLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 44,
  },
  titulo: {
    fontSize: 22,
    lineHeight: 26,
  },
  ajuda: {
    fontSize: 13,
    lineHeight: 18,
  },
  botaoVerTodos: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
    paddingLeft: 8,
  },
  textoVerTodos: {
    fontSize: 15,
  },
  pressionado: {
    opacity: 0.78,
  },
  erro: {
    alignItems: 'flex-start',
    gap: 8,
  },
  vazia: {
    borderWidth: 2,
    borderStyle: 'dashed',
    paddingHorizontal: 20,
    paddingVertical: 22,
    alignItems: 'flex-start',
    gap: 10,
  },
  vaziaTitulo: {
    fontSize: 19,
    lineHeight: 24,
  },
  vaziaTexto: {
    fontSize: 15,
    lineHeight: 22,
  },
});
