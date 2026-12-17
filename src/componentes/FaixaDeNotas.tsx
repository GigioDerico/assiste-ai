import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  formatarInteiroNota,
  formatarNotaDecimal,
  formatarPorcentagem,
  formatarVotosImdb,
} from '../dominio/notas';
import { useTema } from '../temas/ThemeProvider';

/** Propriedades aceitas pelo componente `FaixaDeNotas`. */
export interface FaixaDeNotasProps {
  imdbRating: number | null;
  imdbVotes: number | null;
  rottenTomatoes: number | null;
  metacritic: number | null;
  tmdbVoteAverage: number | null;
  minhaNota: number | null;
}

interface ItemNota {
  chave: string;
  valor: string;
  rotulo: string;
  destacar?: boolean;
}

/** Grade de 5 cards com notas externas e a nota pessoal do usuário. */
export function FaixaDeNotas({
  imdbRating,
  imdbVotes,
  rottenTomatoes,
  metacritic,
  tmdbVoteAverage,
  minhaNota,
}: FaixaDeNotasProps) {
  const { tema } = useTema();

  const itens: ItemNota[] = [
    {
      chave: 'imdb',
      valor: formatarNotaDecimal(imdbRating),
      rotulo: `IMDb · ${formatarVotosImdb(imdbVotes)}`,
    },
    {
      chave: 'rotten',
      valor: formatarPorcentagem(rottenTomatoes),
      rotulo: 'Rotten Tomatoes',
    },
    {
      chave: 'metacritic',
      valor: formatarInteiroNota(metacritic),
      rotulo: 'Metacritic',
    },
    {
      chave: 'tmdb',
      valor: formatarNotaDecimal(tmdbVoteAverage),
      rotulo: 'TMDB',
    },
    {
      chave: 'minha-nota',
      valor: formatarInteiroNota(minhaNota),
      rotulo: 'Sua nota',
      destacar: minhaNota !== null && Number.isFinite(minhaNota),
    },
  ];

  return (
    <View style={estilos.grade}>
      {itens.map((item) => (
        <View
          key={item.chave}
          testID="cartao-nota"
          style={[
            estilos.cartao,
            {
              backgroundColor: tema.cor.superficie,
              borderColor: tema.cor.borda,
              borderRadius: tema.raio.pequeno,
            },
          ]}
        >
          <Text
            style={[
              estilos.valor,
              {
                color: item.destacar ? tema.cor.destaqueTexto : tema.cor.texto,
                fontFamily: tema.fonte.titulo,
                fontWeight: tema.fonte.tituloPeso,
              },
            ]}
          >
            {item.valor}
          </Text>
          <Text
            style={[
              estilos.rotulo,
              {
                color: tema.cor.textoSuave,
                fontFamily: tema.fonte.texto,
              },
            ]}
          >
            {item.rotulo}
          </Text>
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  grade: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cartao: {
    flexBasis: '47%',
    flexGrow: 1,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 2,
  },
  valor: {
    fontSize: 22,
  },
  rotulo: {
    fontSize: 13,
  },
});
