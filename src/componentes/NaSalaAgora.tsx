import React, { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';

import { useAssistindoAgoraFeed, type ItemFeed } from '../dados/consultas/assistindo';
import { useGrupos } from '../dados/consultas/conversa';
import { rotuloEpisodio, tempoRelativo } from '../dominio/assistindo';
import { soDosMeusGrupos } from '../dominio/salaAgora';
import { useTema } from '../temas/ThemeProvider';
import { AvatarUsuario } from './AvatarUsuario';
import { Botao } from './Botao';
import { Poster } from './Poster';
import { SalaAgoraCartoes } from './SalaAgoraCartoes';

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

const MAX_CARTOES = 20;

/** Coluna do Cineclube: quem está vendo agora o título de um grupo meu. */
export function NaSalaAgora() {
  const { tema } = useTema();
  // Pede o máximo ao banco: o corte por grupo acontece aqui.
  const feed = useAssistindoAgoraFeed(100);
  const { grupos, ...consultaGrupos } = useGrupos();
  const itens = soDosMeusGrupos(feed.itens, grupos).slice(0, MAX_CARTOES);
  const carregando = feed.isLoading || consultaGrupos.isLoading;
  useRecarregarAoFocar(feed.refetch);
  const suave = { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto };

  return (
    <View style={estilos.bloco}>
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
      <Text style={suave}>Quem está assistindo aos títulos dos seus grupos.</Text>
      {feed.isError || consultaGrupos.isError ? (
        <View style={estilos.erro}>
          <Text style={suave}>Não foi possível carregar quem está assistindo.</Text>
          <Botao
            titulo="Tentar novamente"
            variante="secundario"
            onPress={() => {
              void feed.refetch();
              void consultaGrupos.refetch();
            }}
          />
        </View>
      ) : !carregando && itens.length === 0 ? (
        <Text style={suave}>Ninguém dos seus grupos está assistindo agora.</Text>
      ) : (
        <SalaAgoraCartoes itens={itens} agora={new Date(feed.atualizadoEm)} />
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  bloco: { gap: 10 },
  titulo: { fontSize: 20 },
  erro: { alignItems: 'flex-start', gap: 8 },
  item: { width: 104, gap: 4 },
  pessoa: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  nome: { flex: 1, fontSize: 13 },
  detalhe: { fontSize: 12 },
});
