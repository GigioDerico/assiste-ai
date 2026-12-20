import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { formatarNotaDecimal } from '../dominio/notas';
import { estiloHoverCardWeb } from '../temas/estiloWeb';
import { useTema } from '../temas/ThemeProvider';
import { IconeBookmark, IconeOlho, IconeSelo } from './Icones';
import { PicoteHorizontal } from './Picote';
import { Poster } from './Poster';

/** Estado e callbacks dos 3 ícones de ação rápida exibidos na parte superior do card. */
export interface AcoesCardPoster {
  mediaType: 'movie' | 'tv';
  naLista: boolean;
  assistido: boolean;
  seloDado: boolean;
  ocupado?: boolean;
  onAlternarQueroAssistir: () => void | Promise<void>;
  onAlternarAssistido: () => void | Promise<void>;
  onAlternarSelo: () => void | Promise<void>;
}

export interface CardPosterProps {
  titulo: string;
  subtitulo?: string;
  posterPath: string | null;
  accessibilityLabel: string;
  onPress: () => void;
  /** Nota (1 a 10) ou texto compacto (ex: "T2 · 8") para o badge circular no canto do pôster. */
  badgeNota?: string | number | null;
  /** Botão ou ação sobreposta no canto superior direito do pôster (legado quando `acoesCard` não é usado). */
  acaoTopoDireito?: React.ReactNode;
  /** Barra superior com 3 ícones de ação rápida (Quero assistir, Assistido/Classificar e Selo). */
  acoesCard?: AcoesCardPoster | null;
  /** Texto de status abaixo do subtítulo (ignorado quando `acoesCard` está ativo). */
  statusTexto?: string | null;
  /** Nota do TMDB (ex.: `8.1`) exibida em pílula no rodapé do card. */
  notaTmdb?: number | null;
  /** Nota do IMDb em cache (ex.: `8.3`) exibida em pílula no rodapé do card. */
  notaImdb?: number | null;
  /** Nota média da comunidade Assiste Aí (ex.: `8.5`) exibida em pílula no rodapé do card. */
  notaAssisteAi?: number | null;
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
  acoesCard = null,
  statusTexto = null,
  notaTmdb = null,
  notaImdb = null,
  notaAssisteAi = null,
  statusAssistido = false,
  statusDestacado = false,
  corFundoCorte,
  style,
}: CardPosterProps) {
  const { tema } = useTema();
  const [emHover, setEmHover] = useState(false);
  const [iconeHover, setIconeHover] = useState<'lista' | 'assistido' | 'selo' | null>(
    null,
  );
  const mostrarStatusRodape = Boolean(statusTexto && !acoesCard);
  const temNotaTmdb =
    typeof notaTmdb === 'number' && Number.isFinite(notaTmdb) && notaTmdb > 0;
  const temNotaImdb =
    typeof notaImdb === 'number' && Number.isFinite(notaImdb) && notaImdb > 0;
  const temNotaAssisteAi =
    typeof notaAssisteAi === 'number' &&
    Number.isFinite(notaAssisteAi) &&
    notaAssisteAi > 0;
  const mostrarNotasRodape = temNotaTmdb || temNotaImdb || temNotaAssisteAi;
  const seloDesabilitado = Boolean(
    acoesCard && acoesCard.mediaType === 'movie' && !acoesCard.assistido,
  );
  const queroAssistirDesabilitado = Boolean(acoesCard?.assistido);

  function opacidadeIcone(
    id: 'lista' | 'assistido' | 'selo',
    ativo: boolean,
    desabilitado: boolean,
    pressionado: boolean,
  ): number {
    const aproximado = emHover || iconeHover === id || pressionado;
    if (desabilitado) {
      return aproximado ? 0.36 : 0.22;
    }
    if (aproximado) {
      return 0.98;
    }
    return ativo ? 0.68 : 0.42;
  }

  const estiloTransicaoIconeWeb =
    Platform.OS === 'web'
      ? ({
          transitionProperty: 'opacity, transform',
          transitionDuration: '150ms',
          transitionTimingFunction: 'ease',
        } as unknown as ViewStyle)
      : undefined;

  return (
    <View
      style={[
        estilos.cartao,
        {
          backgroundColor: tema.cor.cartao,
          borderColor: emHover ? tema.cor.textoSuave : tema.cor.borda,
          borderRadius: tema.raio.pequeno,
          shadowColor: tema.extras.sombraCor,
        },
        estiloHoverCardWeb(tema, emHover, -4),
        style,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        onHoverIn={() => setEmHover(true)}
        onHoverOut={() => setEmHover(false)}
        style={({ pressed }) => [
          estilos.areaClicavelCard,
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
                acoesCard ? estilos.badgeNotaInferior : estilos.badgeNotaSuperior,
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

            {mostrarNotasRodape ? (
              <View style={estilos.linhaNotasRodape}>
                {temNotaTmdb ? (
                  <View
                    style={[
                      estilos.pilulaNota,
                      {
                        backgroundColor: tema.cor.superficie,
                        borderColor: tema.cor.borda,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        estilos.pilulaNotaRotulo,
                        { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                      ]}
                    >
                      TMDB
                    </Text>
                    <Text
                      style={[
                        estilos.pilulaNotaValor,
                        {
                          color: tema.cor.texto,
                          fontFamily: tema.fonte.textoNegrito,
                          fontVariant: ['tabular-nums'],
                        },
                      ]}
                    >
                      {formatarNotaDecimal(notaTmdb)}
                    </Text>
                  </View>
                ) : null}

                {temNotaImdb ? (
                  <View
                    style={[
                      estilos.pilulaNota,
                      {
                        backgroundColor: tema.cor.superficie,
                        borderColor: tema.cor.borda,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        estilos.pilulaNotaRotulo,
                        { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                      ]}
                    >
                      IMDb
                    </Text>
                    <Text
                      style={[
                        estilos.pilulaNotaValor,
                        {
                          color: tema.cor.texto,
                          fontFamily: tema.fonte.textoNegrito,
                          fontVariant: ['tabular-nums'],
                        },
                      ]}
                    >
                      {formatarNotaDecimal(notaImdb)}
                    </Text>
                  </View>
                ) : null}

                {temNotaAssisteAi ? (
                  <View
                    style={[
                      estilos.pilulaNota,
                      {
                        backgroundColor: tema.cor.destaqueSuave,
                        borderColor: tema.cor.destaque,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        estilos.pilulaNotaRotulo,
                        {
                          color: tema.cor.sobreDestaqueSuave,
                          fontFamily: tema.fonte.textoSemi,
                        },
                      ]}
                    >
                      Assiste Aí
                    </Text>
                    <Text
                      style={[
                        estilos.pilulaNotaValor,
                        {
                          color: tema.cor.sobreDestaqueSuave,
                          fontFamily: tema.fonte.textoNegrito,
                          fontVariant: ['tabular-nums'],
                        },
                      ]}
                    >
                      {formatarNotaDecimal(notaAssisteAi)}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>

          {mostrarStatusRodape ? (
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

      {acoesCard ? (
        <View style={estilos.barraAcoesTopo}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              acoesCard.naLista
                ? `Tirar ${titulo} de Próximas atrações`
                : `Adicionar ${titulo} em Próximas atrações`
            }
            accessibilityState={{
              selected: acoesCard.naLista,
              disabled: Boolean(acoesCard.ocupado || queroAssistirDesabilitado),
            }}
            disabled={Boolean(acoesCard.ocupado || queroAssistirDesabilitado)}
            hitSlop={8}
            onHoverIn={() => {
              setEmHover(true);
              setIconeHover('lista');
            }}
            onHoverOut={() => {
              setEmHover(false);
              setIconeHover((atual) => (atual === 'lista' ? null : atual));
            }}
            onPress={(evento) => {
              evento?.stopPropagation?.();
              void acoesCard.onAlternarQueroAssistir();
            }}
            style={({ pressed }) => [
              estilos.botaoIconeTopo,
              estiloTransicaoIconeWeb,
              {
                backgroundColor: acoesCard.naLista
                  ? tema.cor.destaque
                  : tema.cor.superficie,
                borderColor: acoesCard.naLista ? tema.cor.destaque : tema.cor.borda,
                shadowColor: tema.extras.sombraCor,
                opacity: opacidadeIcone(
                  'lista',
                  acoesCard.naLista,
                  queroAssistirDesabilitado,
                  pressed,
                ),
              },
            ]}
          >
            <IconeBookmark
              cor={acoesCard.naLista ? tema.cor.sobreDestaque : tema.cor.texto}
              tamanho={16}
            />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              acoesCard.assistido
                ? `Desmarcar ${titulo} como assistido`
                : `Marcar ${titulo} como assistido e classificar`
            }
            accessibilityState={{
              selected: acoesCard.assistido,
              disabled: Boolean(acoesCard.ocupado),
            }}
            disabled={Boolean(acoesCard.ocupado)}
            hitSlop={8}
            onHoverIn={() => {
              setEmHover(true);
              setIconeHover('assistido');
            }}
            onHoverOut={() => {
              setEmHover(false);
              setIconeHover((atual) => (atual === 'assistido' ? null : atual));
            }}
            onPress={(evento) => {
              evento?.stopPropagation?.();
              void acoesCard.onAlternarAssistido();
            }}
            style={({ pressed }) => [
              estilos.botaoIconeTopo,
              estiloTransicaoIconeWeb,
              {
                backgroundColor: acoesCard.assistido
                  ? tema.cor.destaque
                  : tema.cor.superficie,
                borderColor: acoesCard.assistido ? tema.cor.destaque : tema.cor.borda,
                shadowColor: tema.extras.sombraCor,
                opacity: opacidadeIcone('assistido', acoesCard.assistido, false, pressed),
              },
            ]}
          >
            <IconeOlho
              cor={acoesCard.assistido ? tema.cor.sobreDestaque : tema.cor.texto}
              tamanho={16}
            />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              acoesCard.mediaType === 'tv'
                ? `Escolher temporada de ${titulo} para o selo Assiste Aí`
                : acoesCard.seloDado
                  ? `Tirar o selo Assiste Aí de ${titulo}`
                  : `Dar o selo Assiste Aí para ${titulo}`
            }
            accessibilityState={{
              selected: acoesCard.seloDado,
              disabled: Boolean(acoesCard.ocupado || seloDesabilitado),
            }}
            disabled={Boolean(acoesCard.ocupado || seloDesabilitado)}
            hitSlop={8}
            onHoverIn={() => {
              setEmHover(true);
              setIconeHover('selo');
            }}
            onHoverOut={() => {
              setEmHover(false);
              setIconeHover((atual) => (atual === 'selo' ? null : atual));
            }}
            onPress={(evento) => {
              evento?.stopPropagation?.();
              void acoesCard.onAlternarSelo();
            }}
            style={({ pressed }) => [
              estilos.botaoIconeTopo,
              estiloTransicaoIconeWeb,
              {
                backgroundColor: acoesCard.seloDado
                  ? tema.cor.destaque
                  : tema.cor.superficie,
                borderColor: acoesCard.seloDado ? tema.cor.destaque : tema.cor.borda,
                shadowColor: tema.extras.sombraCor,
                opacity: opacidadeIcone(
                  'selo',
                  acoesCard.seloDado,
                  seloDesabilitado,
                  pressed,
                ),
              },
            ]}
          >
            <IconeSelo
              cor={acoesCard.seloDado ? tema.cor.sobreDestaque : tema.cor.texto}
              tamanho={16}
            />
          </Pressable>
        </View>
      ) : acaoTopoDireito ? (
        <View style={estilos.acaoTopoDireito}>{acaoTopoDireito}</View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  cartao: {
    flex: 1,
    width: '100%',
    position: 'relative',
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 2,
  },
  areaClicavelCard: {
    flex: 1,
    width: '100%',
  },
  caixaPoster: {
    position: 'relative',
    width: '100%',
  },
  badgeNota: {
    position: 'absolute',
    right: 8,
    minWidth: 40,
    height: 40,
    paddingHorizontal: 8,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  badgeNotaSuperior: {
    top: 10,
  },
  badgeNotaInferior: {
    bottom: 8,
  },
  badgeNotaTexto: {
    fontSize: 15,
    fontWeight: '700',
  },
  barraAcoesTopo: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 8,
    zIndex: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  botaoIconeTopo: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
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
  linhaNotasRodape: {
    marginTop: 6,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 5,
  },
  pilulaNota: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  pilulaNotaRotulo: {
    fontSize: 10,
    fontWeight: '600',
  },
  pilulaNotaValor: {
    fontSize: 11,
    fontWeight: '700',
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
