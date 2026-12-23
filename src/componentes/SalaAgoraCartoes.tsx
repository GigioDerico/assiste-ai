import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import type { ItemFeed } from '../dados/consultas/assistindo';
import { rotuloEpisodio, tempoRelativo } from '../dominio/assistindo';
import { useTema } from '../temas/ThemeProvider';
import { useResponsivo } from '../temas/useResponsivo';
import { AvatarUsuario } from './AvatarUsuario';
import { Poster } from './Poster';

/** Ingressos de quem está assistindo: deitados no desktop, faixa rolável no celular. */
export function SalaAgoraCartoes({ itens, agora }: { itens: ItemFeed[]; agora: Date }) {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();
  const router = useRouter();
  const texto = { color: tema.cor.texto, fontFamily: tema.fonte.texto };
  const forte = { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi };
  const suave = { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto };

  const cartoes = itens.map((item) => (
    <Pressable
      key={`${item.userId}-${item.mediaType}-${item.tmdbId}`}
      accessibilityRole="button"
      accessibilityLabel={`Abrir ${item.title}`}
      onPress={() =>
        router.push(
          item.mediaType === 'tv'
            ? `/titulo/serie/${item.tmdbId}`
            : `/titulo/filme/${item.tmdbId}`,
        )
      }
      style={[
        estilos.cartao,
        ehDesktop ? estilos.deitado : estilos.emPe,
        {
          backgroundColor: tema.cor.cartao,
          borderColor: tema.cor.borda,
          borderRadius: tema.raio.cartao,
        },
      ]}
    >
      {ehDesktop ? (
        <>
          <Poster
            caminho={item.posterPath}
            largura={88}
            altura={132}
            textoAlternativo={`Capa de ${item.title}`}
          />
          <View style={[estilos.perfuracao, { borderColor: tema.cor.borda }]} />
        </>
      ) : null}
      <View style={[estilos.dados, ehDesktop && estilos.dadosDeitado]}>
        <View style={estilos.linha}>
          <View style={[estilos.ponto, { backgroundColor: tema.cor.destaqueTexto }]} />
          <Text
            style={[
              estilos.aoVivo,
              { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoNegrito },
            ]}
          >
            NA SALA
          </Text>
        </View>
        <View style={estilos.linha}>
          <AvatarUsuario
            nome={item.nome}
            avatarUrl={item.avatarUrl}
            tamanho={ehDesktop ? 30 : 24}
          />
          <Text numberOfLines={1} style={[estilos.nome, forte]}>
            {item.nome}
          </Text>
          {ehDesktop ? (
            <Text style={[estilos.pequeno, suave]}>
              {tempoRelativo(item.updatedAt, agora)}
            </Text>
          ) : null}
        </View>
        <Text numberOfLines={1} style={[estilos.titulo, forte]}>
          {item.title}
        </Text>
        <Text numberOfLines={2} style={[estilos.pequeno, ehDesktop ? texto : suave]}>
          {ehDesktop
            ? [
                item.ponto
                  ? `Série · ${rotuloEpisodio(item.ponto.temporada, item.ponto.episodio)}`
                  : 'Filme',
                item.grupo ? `em ${item.grupo}` : null,
              ]
                .filter(Boolean)
                .join(' · ')
            : tempoRelativo(item.updatedAt, agora)}
        </Text>
      </View>
    </Pressable>
  ));

  return ehDesktop ? (
    <View style={estilos.coluna}>{cartoes}</View>
  ) : (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={estilos.faixa}
    >
      {cartoes}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  coluna: { gap: 12 },
  faixa: { gap: 10, paddingBottom: 4 },
  cartao: { borderWidth: 1, overflow: 'hidden' },
  deitado: { flexDirection: 'row' },
  emPe: { width: 150 },
  perfuracao: { borderLeftWidth: 2, borderStyle: 'dashed' },
  dados: { padding: 10, gap: 6 },
  dadosDeitado: { flex: 1, paddingHorizontal: 14, justifyContent: 'center' },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ponto: { width: 9, height: 9, borderRadius: 5 },
  aoVivo: { fontSize: 11, letterSpacing: 0.7 },
  nome: { flexShrink: 1, fontSize: 14 },
  titulo: { fontSize: 14 },
  pequeno: { fontSize: 12 },
});
