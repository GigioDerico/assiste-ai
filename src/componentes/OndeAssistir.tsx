import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';

import type { OndeAssistirBrasil, ProvedorStreaming } from '../dados/consultas/titulo';
import { estiloSombraWeb } from '../temas/estiloWeb';
import { useTema } from '../temas/ThemeProvider';
import { IconeCinema } from './Icones';

const BASE_URL_LOGO_PROVEDOR = 'https://image.tmdb.org/t/p/w92';

export interface OndeAssistirProps {
  mediaType: 'movie' | 'tv';
  dados: OndeAssistirBrasil | null | undefined;
}

interface GrupoStreaming {
  chave: 'flatrate' | 'rent' | 'buy';
  titulo: string;
  subtitulo: string;
  provedores: ProvedorStreaming[];
}

function iniciaisProvedor(nome: string): string {
  const palavras = nome.trim().split(/\s+/).filter(Boolean);
  if (palavras.length === 0) return '?';
  if (palavras.length === 1) return palavras[0].slice(0, 2).toUpperCase();
  return `${palavras[0][0] ?? ''}${palavras[1][0] ?? ''}`.toUpperCase();
}

/** Bloco "Onde assistir" (No Brasil) exibindo assinatura, aluguel e compra via TMDB/JustWatch. */
export function OndeAssistir({ mediaType, dados }: OndeAssistirProps) {
  const { tema } = useTema();

  const grupos: GrupoStreaming[] = dados
    ? (
        [
          {
            chave: 'flatrate' as const,
            titulo: 'ASSINATURA',
            subtitulo: 'incluso no plano',
            provedores: dados.flatrate,
          },
          {
            chave: 'rent' as const,
            titulo: 'ALUGUEL',
            subtitulo: 'por 48 horas',
            provedores: dados.rent,
          },
          {
            chave: 'buy' as const,
            titulo: 'COMPRA',
            subtitulo: mediaType === 'tv' ? 'por temporada' : 'fica na sua conta',
            provedores: dados.buy,
          },
        ] as GrupoStreaming[]
      ).filter((g) => g.provedores.length > 0)
    : [];

  const emCartazNosCinemas = Boolean(dados?.inTheaters);
  const temAlgumaOpcao = emCartazNosCinemas || grupos.length > 0;

  return (
    <View
      testID="bloco-onde-assistir"
      style={[
        estilos.cartao,
        {
          backgroundColor: tema.cor.cartao,
          borderColor: tema.cor.borda,
          borderRadius: tema.raio.cartao,
          shadowColor: tema.extras.sombraCor,
        },
        estiloSombraWeb(tema.extras.sombraRepousoCss),
      ]}
    >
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
          Onde assistir
        </Text>
        <View
          style={[
            estilos.pilulaBrasil,
            {
              backgroundColor: tema.cor.destaqueSuave,
              borderRadius: tema.raio.botao,
            },
          ]}
        >
          <Text
            style={[
              estilos.textoPilulaBrasil,
              { color: tema.cor.sobreDestaqueSuave, fontFamily: tema.fonte.textoSemi },
            ]}
          >
            No Brasil
          </Text>
        </View>
      </View>

      {!temAlgumaOpcao ? (
        <Text
          style={[
            estilos.mensagemSemStreaming,
            { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
          ]}
        >
          Não está em streaming no Brasil agora.
        </Text>
      ) : (
        <View style={estilos.listaGrupos}>
          {emCartazNosCinemas ? (
            <View style={estilos.grupoLinha}>
              <View style={estilos.grupoRotulos}>
                <Text
                  style={[
                    estilos.grupoTitulo,
                    { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
                  ]}
                >
                  NOS CINEMAS
                </Text>
                <Text
                  style={[
                    estilos.grupoSubtitulo,
                    { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                  ]}
                >
                  em cartaz no Brasil
                </Text>
              </View>

              <View style={estilos.listaProvedores}>
                <View style={estilos.itemProvedor}>
                  <View
                    accessibilityLabel="Logo Cinemas"
                    style={[
                      estilos.logoCinema,
                      {
                        backgroundColor: tema.cor.destaque,
                        borderColor: tema.cor.destaque,
                      },
                    ]}
                  >
                    <IconeCinema cor={tema.cor.sobreDestaque} tamanho={26} />
                  </View>
                  <Text
                    numberOfLines={2}
                    style={[
                      estilos.nomeProvedor,
                      { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                    ]}
                  >
                    Cinemas
                  </Text>
                </View>
              </View>
            </View>
          ) : null}

          {grupos.map((grupo, indice) => (
            <View
              key={grupo.chave}
              style={[
                estilos.grupoLinha,
                (emCartazNosCinemas || indice > 0) && {
                  borderTopWidth: 1,
                  borderStyle: 'dashed',
                  borderTopColor: tema.cor.borda,
                  paddingTop: 14,
                },
              ]}
            >
              <View style={estilos.grupoRotulos}>
                <Text
                  style={[
                    estilos.grupoTitulo,
                    { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
                  ]}
                >
                  {grupo.titulo}
                </Text>
                <Text
                  style={[
                    estilos.grupoSubtitulo,
                    { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                  ]}
                >
                  {grupo.subtitulo}
                </Text>
              </View>

              <View style={estilos.listaProvedores}>
                {grupo.provedores.map((provedor) => (
                  <View
                    key={`${grupo.chave}-${provedor.id}`}
                    style={estilos.itemProvedor}
                  >
                    {provedor.logoPath ? (
                      <Image
                        source={{ uri: `${BASE_URL_LOGO_PROVEDOR}${provedor.logoPath}` }}
                        contentFit="cover"
                        accessibilityLabel={`Logo ${provedor.name}`}
                        style={[estilos.logoProvedor, { borderColor: tema.cor.borda }]}
                      />
                    ) : (
                      <View
                        style={[
                          estilos.logoProvedorFallback,
                          {
                            backgroundColor: tema.cor.superficie,
                            borderColor: tema.cor.borda,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            estilos.logoFallbackTexto,
                            {
                              color: tema.cor.texto,
                              fontFamily: tema.fonte.textoNegrito,
                            },
                          ]}
                        >
                          {iniciaisProvedor(provedor.name)}
                        </Text>
                      </View>
                    )}
                    <Text
                      numberOfLines={2}
                      style={[
                        estilos.nomeProvedor,
                        { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                      ]}
                    >
                      {provedor.name}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>
      )}

      {grupos.length > 0 ? (
        <View
          style={[
            estilos.rodape,
            {
              borderTopColor: tema.cor.borda,
            },
          ]}
        >
          <Text
            style={[
              estilos.textoJustWatch,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            Dados de onde assistir: JustWatch.
          </Text>
          {dados?.link ? (
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Ver todas as opções"
              onPress={() => {
                void Linking.openURL(dados.link as string);
              }}
              style={({ pressed }) => [estilos.botaoLink, pressed && estilos.pressionado]}
            >
              <Text
                style={[
                  estilos.textoLink,
                  { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                Ver todas as opções
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  cartao: {
    borderWidth: 1,
    padding: 20,
    gap: 14,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 2,
  },
  cabecalho: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
  },
  titulo: {
    fontSize: 20,
    fontWeight: '700',
  },
  pilulaBrasil: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  textoPilulaBrasil: {
    fontSize: 12,
    fontWeight: '600',
  },
  mensagemSemStreaming: {
    fontSize: 14,
    lineHeight: 20,
  },
  logoCinema: {
    width: 48,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listaGrupos: {
    gap: 14,
  },
  grupoLinha: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: 16,
  },
  grupoRotulos: {
    width: 124,
    gap: 2,
    paddingTop: 4,
  },
  grupoTitulo: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  grupoSubtitulo: {
    fontSize: 12,
  },
  listaProvedores: {
    flex: 1,
    minWidth: 180,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  itemProvedor: {
    width: 68,
    alignItems: 'center',
    gap: 6,
  },
  logoProvedor: {
    width: 48,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
  },
  logoProvedorFallback: {
    width: 48,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoFallbackTexto: {
    fontSize: 13,
    fontWeight: '700',
  },
  nomeProvedor: {
    fontSize: 12,
    lineHeight: 15,
    textAlign: 'center',
    fontWeight: '600',
  },
  rodape: {
    borderTopWidth: 1,
    borderStyle: 'dashed',
    paddingTop: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  textoJustWatch: {
    fontSize: 12,
  },
  botaoLink: {
    minHeight: 32,
    justifyContent: 'center',
  },
  textoLink: {
    fontSize: 12,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  pressionado: {
    opacity: 0.78,
  },
});
