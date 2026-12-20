import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  formatarInteiroNota,
  formatarNotaDecimal,
  formatarPorcentagem,
  formatarVotosImdb,
} from '../dominio/notas';
import { useTema } from '../temas/ThemeProvider';
import { useResponsivo } from '../temas/useResponsivo';

/** Propriedades aceitas pelo componente `FaixaDeNotas`. */
export interface FaixaDeNotasProps {
  imdbRating: number | null;
  imdbVotes: number | null;
  rottenTomatoes: number | null;
  metacritic: number | null;
  tmdbVoteAverage: number | null;
  assisteAiRating?: number | null;
  assisteAiVotes?: number;
  minhaNota: number | null;
  mediaType?: 'movie' | 'tv';
}

interface ItemNota {
  chave: string;
  valor: string;
  rotulo: string;
  ehMinhaNota?: boolean;
  destacarValor?: boolean;
}

/** Grade de 6 cards com notas externas, média da comunidade Assiste Aí e nota pessoal. */
export function FaixaDeNotas({
  imdbRating,
  imdbVotes,
  rottenTomatoes,
  metacritic,
  tmdbVoteAverage,
  assisteAiRating = null,
  assisteAiVotes = 0,
  minhaNota,
  mediaType = 'movie',
}: FaixaDeNotasProps) {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();

  const temAssisteAi =
    typeof assisteAiRating === 'number' &&
    Number.isFinite(assisteAiRating) &&
    assisteAiRating > 0;
  const rotuloAssisteAi =
    assisteAiVotes > 0
      ? assisteAiVotes === 1
        ? 'Assiste Aí · 1 avaliação'
        : `Assiste Aí · ${assisteAiVotes} avaliações`
      : 'Assiste Aí · sem avaliações';

  const itens: ItemNota[] = [
    {
      chave: 'imdb',
      valor: formatarNotaDecimal(imdbRating),
      rotulo: `IMDb · ${formatarVotosImdb(imdbVotes)}`,
    },
    {
      chave: 'rotten',
      valor: formatarPorcentagem(rottenTomatoes),
      rotulo:
        rottenTomatoes === null
          ? 'Rotten Tomatoes · sem nota na fonte'
          : 'Rotten Tomatoes',
    },
    {
      chave: 'metacritic',
      valor: formatarInteiroNota(metacritic),
      rotulo: metacritic === null ? 'Metacritic · sem nota na fonte' : 'Metacritic',
    },
    {
      chave: 'tmdb',
      valor: formatarNotaDecimal(tmdbVoteAverage),
      rotulo: 'TMDB',
    },
    {
      chave: 'assiste-ai',
      valor: formatarNotaDecimal(temAssisteAi ? assisteAiRating : null),
      rotulo: rotuloAssisteAi,
      destacarValor: temAssisteAi,
    },
    {
      chave: 'minha-nota',
      valor: formatarInteiroNota(minhaNota),
      rotulo: mediaType === 'tv' ? 'Sua nota · série inteira' : 'Sua nota',
      ehMinhaNota: true,
      destacarValor: minhaNota !== null && Number.isFinite(minhaNota),
    },
  ];

  return (
    <View style={[estilos.grade, ehDesktop ? estilos.gradeDesktop : estilos.gradeMobile]}>
      {itens.map((item) => {
        const destacarCard = Boolean(item.ehMinhaNota);

        return (
          <View
            key={item.chave}
            testID="cartao-nota"
            style={[
              estilos.cartao,
              ehDesktop ? estilos.cartaoDesktop : estilos.cartaoMobile,
              {
                backgroundColor: tema.cor.superficie,
                borderColor: destacarCard ? tema.cor.destaqueTexto : tema.cor.borda,
                borderWidth: destacarCard ? 2 : 1,
                borderRadius: tema.raio.pequeno,
              },
            ]}
          >
            <Text
              style={[
                estilos.valor,
                {
                  fontSize: ehDesktop ? 28 : 22,
                  color:
                    item.destacarValor || destacarCard
                      ? tema.cor.destaqueTexto
                      : tema.cor.texto,
                  fontFamily: tema.fonte.titulo,
                  fontWeight: '700',
                  fontVariant: ['tabular-nums'],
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
                  fontVariant: ['tabular-nums'],
                },
              ]}
            >
              {item.rotulo}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  grade: {
    flexDirection: 'row',
  },
  gradeDesktop: {
    flexWrap: 'nowrap',
    gap: 12,
  },
  gradeMobile: {
    flexWrap: 'wrap',
    gap: 8,
  },
  cartao: {
    gap: 2,
  },
  cartaoDesktop: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  cartaoMobile: {
    flexBasis: '47%',
    flexGrow: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  valor: {
    fontSize: 22,
  },
  rotulo: {
    fontSize: 13,
  },
});
