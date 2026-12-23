import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Botao } from '../src/componentes/Botao';
import { ShellWeb } from '../src/componentes/ShellWeb';
import { ItemSala } from '../src/componentes/NaSalaAgora';
import { useAssistindoAgoraFeed } from '../src/dados/consultas/assistindo';
import { useTema } from '../src/temas/ThemeProvider';

/** "Ver todos" do Na sala agora, até 100 itens. */
export default function AssistindoScreen() {
  const { tema } = useTema();
  const router = useRouter();
  const feed = useAssistindoAgoraFeed(100);
  const suave = { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto };

  return (
    <ShellWeb abaAtiva="cineclube">
      <SafeAreaView style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}>
        <ScrollView contentContainerStyle={[estilos.conteudo, estilos.largura]}>
          <Botao
            titulo="Voltar"
            variante="fantasma"
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace('/cineclube' as never)
            }
          />
          <Text
            style={[
              estilos.titulo,
              { color: tema.cor.texto, fontFamily: tema.fonte.titulo },
            ]}
          >
            Na sala agora
          </Text>
          {feed.isLoading ? <ActivityIndicator color={tema.cor.destaque} /> : null}
          {feed.isError ? (
            <Botao
              titulo="Tentar novamente"
              variante="secundario"
              onPress={() => {
                void feed.refetch();
              }}
            />
          ) : null}
          {!feed.isLoading && !feed.isError && feed.itens.length === 0 ? (
            <Text style={suave}>Ninguém está assistindo nada agora.</Text>
          ) : null}
          <View style={estilos.grade}>
            {feed.itens.map((item) => (
              <ItemSala
                key={`${item.userId}-${item.mediaType}-${item.tmdbId}`}
                item={item}
                agora={new Date(feed.atualizadoEm)}
              />
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    </ShellWeb>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { padding: 16, gap: 12, alignItems: 'flex-start' },
  titulo: { fontSize: 26 },
  largura: { width: '100%', maxWidth: 1160, alignSelf: 'center' },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});
