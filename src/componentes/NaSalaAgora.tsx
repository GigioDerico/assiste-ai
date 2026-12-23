import React, { useCallback } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';

import { useAssistindoAgoraFeed, type ItemFeed } from '../dados/consultas/assistindo';
import { rotuloEpisodio, tempoRelativo } from '../dominio/assistindo';
import { useTema } from '../temas/ThemeProvider';
import { AvatarUsuario } from './AvatarUsuario';
import { Botao } from './Botao';
import { Poster } from './Poster';

const rotaTitulo = (item: ItemFeed) =>
  item.mediaType === 'tv'
    ? `/titulo/serie/${item.tmdbId}`
    : `/titulo/filme/${item.tmdbId}`;

/** Recarrega ao voltar para a tela: não há tempo real aqui. */
function useRecarregarAoFocar(refetch: () => unknown) {
  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );
}

/** Pessoa, pôster, onde parou e há quanto tempo. */
export function ItemSala({ item, agora }: { item: ItemFeed; agora: Date }) {
  const { tema } = useTema();
  const router = useRouter();
  const abrir = () => router.push(rotaTitulo(item));
  const suave = [
    estilos.detalhe,
    { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
  ];

  return (
    <View style={estilos.item}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Abrir ${item.title}`}
        onPress={abrir}
      >
        <Poster
          caminho={item.posterPath}
          largura={104}
          altura={156}
          textoAlternativo={`Capa de ${item.title}`}
        />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Ver o que ${item.nome} assiste`}
        onPress={abrir}
        style={estilos.pessoa}
      >
        <AvatarUsuario nome={item.nome} avatarUrl={item.avatarUrl} tamanho={28} />
        <Text
          numberOfLines={1}
          style={[
            estilos.nome,
            { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
          ]}
        >
          {item.nome}
        </Text>
      </Pressable>
      <Text style={suave}>
        {item.ponto ? rotuloEpisodio(item.ponto.temporada, item.ponto.episodio) : 'Filme'}
      </Text>
      <Text style={suave}>{tempoRelativo(item.updatedAt, agora)}</Text>
    </View>
  );
}

/** Bloco da Bilheteria; some quando ninguém está assistindo nada. */
export function NaSalaAgora() {
  const { tema } = useTema();
  const router = useRouter();
  const feed = useAssistindoAgoraFeed(20);
  useRecarregarAoFocar(feed.refetch);

  if (feed.isLoading || (!feed.isError && feed.itens.length === 0)) {
    return null;
  }

  return (
    <View style={estilos.bloco}>
      <View style={estilos.cabecalho}>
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
          Na sala agora
        </Text>
        {feed.isError ? null : (
          <Botao
            titulo="Ver todos"
            variante="fantasma"
            onPress={() => router.push('/assistindo' as never)}
          />
        )}
      </View>
      {feed.isError ? (
        <View style={estilos.erro}>
          <Text style={{ color: tema.cor.textoSuave, fontFamily: tema.fonte.texto }}>
            Não foi possível carregar quem está assistindo.
          </Text>
          <Botao
            titulo="Tentar novamente"
            variante="secundario"
            onPress={() => {
              void feed.refetch();
            }}
          />
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={estilos.faixa}
        >
          {feed.itens.map((item) => (
            <ItemSala
              key={`${item.userId}-${item.mediaType}-${item.tmdbId}`}
              item={item}
              agora={new Date(feed.atualizadoEm)}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  bloco: { gap: 10 },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titulo: { fontSize: 20 },
  faixa: { gap: 12 },
  erro: { alignItems: 'flex-start', gap: 8 },
  item: { width: 104, gap: 4 },
  pessoa: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  nome: { flex: 1, fontSize: 13 },
  detalhe: { fontSize: 12 },
});
