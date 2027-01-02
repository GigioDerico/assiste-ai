import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Botao } from '../src/componentes/Botao';
import { IconeVoltar } from '../src/componentes/Icones';
import { SalaVazia } from '../src/componentes/NaSalaAgora';
import { SalaAgoraCartoes } from '../src/componentes/SalaAgoraCartoes';
import { ShellWeb } from '../src/componentes/ShellWeb';
import { useAssistindoAgoraFeed } from '../src/dados/consultas/assistindo';
import { separarNaSala } from '../src/dominio/salaAgora';
import { useTema } from '../src/temas/ThemeProvider';
import { useResponsivo } from '../src/temas/useResponsivo';

/** Tela "Ver todos" do Na sala, separando Assistindo (≤ 3h) e No intervalo (> 3h). */
export default function AssistindoScreen() {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();
  const router = useRouter();
  const feed = useAssistindoAgoraFeed(100);
  const { refetch } = feed;
  const [abertaEm] = useState(() => Date.now());

  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );

  const agora = new Date(feed.atualizadoEm || abertaEm);
  const { assistindo, noIntervalo } = separarNaSala(feed.itens, agora);

  const estiloTitulo = {
    color: tema.cor.texto,
    fontFamily: tema.fonte.titulo,
    fontWeight: tema.fonte.tituloPeso,
    textTransform: tema.fonte.tituloTransform,
    letterSpacing: tema.fonte.tituloEspacamento,
  };
  const suave = { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto };

  return (
    <ShellWeb abaAtiva="cineclube">
      <SafeAreaView
        edges={['top']}
        style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[estilos.conteudo, ehDesktop && estilos.conteudoDesktop]}
        >
          <View style={estilos.cabecalho}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Voltar"
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace('/cineclube' as never)
              }
              style={({ pressed }) => [
                estilos.botaoVoltar,
                pressed && estilos.pressionado,
              ]}
            >
              <IconeVoltar cor={tema.cor.destaqueTexto} />
              <Text
                style={[
                  estilos.textoVoltar,
                  { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                Voltar
              </Text>
            </Pressable>

            <Text
              style={[
                ehDesktop ? estilos.tituloDesktop : estilos.tituloMobile,
                estiloTitulo,
              ]}
            >
              Na sala
            </Text>
            <Text style={[ehDesktop ? estilos.subDesktop : estilos.subMobile, suave]}>
              O que as pessoas estão vendo. O tempo conta de quando cada uma marcou.
            </Text>
          </View>

          {feed.isLoading && feed.itens.length === 0 ? (
            <ActivityIndicator color={tema.cor.destaque} />
          ) : null}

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
          ) : null}

          {!feed.isLoading && !feed.isError && feed.itens.length === 0 ? (
            <SalaVazia />
          ) : null}

          {assistindo.length > 0 ? (
            <View style={estilos.secao}>
              <View style={estilos.cabecalhoSecao}>
                <Text style={[estilos.tituloSecao, estiloTitulo]}>Assistindo</Text>
                <Text style={[estilos.ajudaSecao, suave]}>
                  Marcaram nas últimas 3 horas.
                </Text>
              </View>
              <SalaAgoraCartoes itens={assistindo} agora={agora} telaCheia />
            </View>
          ) : null}

          {noIntervalo.length > 0 ? (
            <View style={estilos.secao}>
              <View style={estilos.cabecalhoSecao}>
                <Text style={[estilos.tituloSecao, estiloTitulo]}>No intervalo</Text>
                <Text style={[estilos.ajudaSecao, suave]}>
                  Marcaram há mais de 3 horas. Sai da lista depois de 7 dias.
                </Text>
              </View>
              <SalaAgoraCartoes itens={noIntervalo} agora={agora} telaCheia />
            </View>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </ShellWeb>
  );
}

const estilos = StyleSheet.create({
  tela: {
    flex: 1,
  },
  conteudo: {
    padding: 16,
    paddingBottom: 40,
    gap: 24,
  },
  conteudoDesktop: {
    width: '100%',
    maxWidth: 1160,
    alignSelf: 'center',
    paddingHorizontal: 48,
    paddingVertical: 36,
    gap: 32,
  },
  cabecalho: {
    gap: 4,
    alignItems: 'flex-start',
  },
  botaoVoltar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingRight: 12,
  },
  textoVoltar: {
    fontSize: 15,
  },
  pressionado: {
    opacity: 0.78,
  },
  tituloMobile: {
    fontSize: 28,
    lineHeight: 33,
  },
  tituloDesktop: {
    fontSize: 44,
    lineHeight: 48,
  },
  subMobile: {
    fontSize: 13,
    lineHeight: 19,
  },
  subDesktop: {
    fontSize: 17,
    lineHeight: 25,
    marginTop: 4,
  },
  erro: {
    alignItems: 'flex-start',
    gap: 10,
  },
  secao: {
    gap: 12,
    width: '100%',
  },
  cabecalhoSecao: {
    gap: 2,
  },
  tituloSecao: {
    fontSize: 22,
    lineHeight: 26,
  },
  ajudaSecao: {
    fontSize: 13,
    lineHeight: 18,
  },
});
