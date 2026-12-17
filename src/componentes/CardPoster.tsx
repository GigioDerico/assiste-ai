import React from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTema } from '../temas/ThemeProvider';
import { IconeOlho } from './Icones';
import { PicoteHorizontal } from './Picote';
import { Poster } from './Poster';

export interface CardPosterProps {
  titulo: string;
  subtitulo?: string;
  posterPath: string | null;
  accessibilityLabel: string;
  onPress: () => void;
  /** Nota (1 a 10) ou texto compacto (ex: "T2 · 8") para o badge circular no canto do pôster. */
  badgeNota?: string | number | null;
  /** Botão ou ação sobreposta no canto superior direito do pôster (ex: botão lixeira). */
  acaoTopoDireito?: React.ReactNode;
  /** Texto de status abaixo do subtítulo (ex: "Sua nota 9", "Na lista Quero assistir"). */
  statusTexto?: string | null;
  /** Exibe ícone de olho antes de `statusTexto` quando o título já foi assistido. */
  statusAssistido?: boolean;
  /** Destaca `statusTexto` com a cor de destaque textual do tema. */
  statusDestacado?: boolean;
  /** Cor usada nos recortes semicirculares da divisória picotada (padrão `tema.cor.fundo`). */
  corFundoCorte?: string;
  /** Largura fixa opcional (útil em carrosséis ou grades pequenas). */
  style?: StyleProp<ViewStyle>;
}

/** Cartão de pôster estilo ingresso com fundo tonal `--card` e divisória picotada. */
export function CardPoster({
  titulo,
  subtitulo,
  posterPath,
  accessibilityLabel,
  onPress,
  badgeNota = null,
  acaoTopoDireito = null,
  statusTexto = null,
  statusAssistido = false,
  statusDestacado = false,
  corFundoCorte,
  style,
}: CardPosterProps) {
  const { tema } = useTema();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        estilos.cartao,
        {
          backgroundColor: tema.cor.cartao,
          borderColor: tema.cor.borda,
          borderRadius: tema.raio.pequeno,
          shadowColor: tema.extras.sombraCor,
        },
        style,
        pressed && estilos.pressionado,
      ]}
    >
      <View style={estilos.caixaPoster}>
        <Poster
          caminho={posterPath}
          largura={160}
          altura={240}
          preencher
          raio={0}
          textoAlternativo={`Pôster de ${titulo}`}
        />
        {badgeNota !== null && badgeNota !== undefined ? (
          <View
            style={[
              estilos.badgeNota,
              {
                backgroundColor: tema.cor.destaque,
                shadowColor: tema.extras.sombraCor,
              },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                estilos.badgeNotaTexto,
                {
                  color: tema.cor.sobreDestaque,
                  fontFamily: tema.fonte.titulo,
                  fontVariant: ['tabular-nums'],
                },
              ]}
            >
              {String(badgeNota)}
            </Text>
          </View>
        ) : acaoTopoDireito ? (
          <View style={estilos.acaoTopoDireito}>{acaoTopoDireito}</View>
        ) : null}
      </View>

      <PicoteHorizontal corFundoCorte={corFundoCorte} tamanhoCorte={18} />

      <View style={estilos.corpo}>
        <View style={estilos.blocoTopo}>
          <Text
            numberOfLines={2}
            style={[
              estilos.titulo,
              {
                color: tema.cor.texto,
                fontFamily: tema.fonte.textoNegrito,
              },
            ]}
          >
            {titulo}
          </Text>

          {subtitulo ? (
            <Text
              numberOfLines={1}
              style={[
                estilos.subtitulo,
                {
                  color: tema.cor.textoSuave,
                  fontFamily: tema.fonte.texto,
                  fontVariant: ['tabular-nums'],
                },
              ]}
            >
              {subtitulo}
            </Text>
          ) : null}
        </View>

        {statusTexto ? (
          <View style={estilos.linhaStatus}>
            {statusAssistido ? (
              <IconeOlho cor={tema.cor.destaqueTexto} tamanho={14} />
            ) : null}
            <Text
              numberOfLines={1}
              style={[
                estilos.status,
                {
                  color:
                    statusAssistido || statusDestacado
                      ? tema.cor.destaqueTexto
                      : tema.cor.textoSuave,
                  fontFamily:
                    statusAssistido || statusDestacado
                      ? tema.fonte.textoNegrito
                      : tema.fonte.textoSemi,
                  fontVariant: ['tabular-nums'],
                },
              ]}
            >
              {statusTexto}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  cartao: {
    flex: 1,
    width: '100%',
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 2,
  },
  caixaPoster: {
    position: 'relative',
    width: '100%',
  },
  badgeNota: {
    position: 'absolute',
    top: 10,
    right: 10,
    minWidth: 44,
    height: 44,
    paddingHorizontal: 8,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  badgeNotaTexto: {
    fontSize: 16,
    fontWeight: '700',
  },
  acaoTopoDireito: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 3,
  },
  corpo: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 14,
    justifyContent: 'space-between',
    gap: 6,
  },
  blocoTopo: {
    gap: 3,
  },
  titulo: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    minHeight: 40,
  },
  subtitulo: {
    fontSize: 13,
  },
  linhaStatus: {
    marginTop: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  status: {
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
  },
  pressionado: {
    opacity: 0.85,
  },
});
