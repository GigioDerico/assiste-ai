import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { estiloSombraWeb } from '../temas/estiloWeb';
import { useTema } from '../temas/ThemeProvider';
import { useResponsivo } from '../temas/useResponsivo';
import { Botao } from './Botao';
import { DetalhesAvaliacaoResumo } from './DetalhesAvaliacao';
import { Estrelas } from './Estrelas';
import { IconeBookmark, IconeOlho, IconeSelo } from './Icones';
import { PicoteHorizontal, PicoteVertical } from './Picote';

export interface IngressoTituloProps {
  mediaType: 'movie' | 'tv';
  assistido: boolean;
  naLista: boolean;
  nota: number | null;
  scoreStory?: number | null;
  scoreActing?: number | null;
  scoreAudiovisual?: number | null;
  dataTexto: string | null;
  comentario?: string | null;
  temComentario: boolean;
  ocupado?: boolean;
  salvandoNotaRapida?: boolean;
  seloDado?: boolean;
  alternandoSelo?: boolean;
  onMarcarAssistido: () => void | Promise<void>;
  onAlternarQueroAssistir: () => void | Promise<void>;
  onDarNotaRapida: (nota: number) => void | Promise<void>;
  onAbrirNota: () => void;
  onDesmarcarAssistido: () => void | Promise<void>;
  onAlternarSelo?: () => void | Promise<void>;
}

/**
 * Cartão-ingresso de ações do título com 4 estados interativos:
 * - st0: não visto / fora da lista ("Já viu esse filme/essa série?")
 * - st1: na lista Quero assistir ("Guardado na sua lista")
 * - st2: assistido sem nota (carimbo ASSISTIDO + 10 estrelas inline)
 * - st3: assistido com nota (carimbo ASSISTIDO + canhoto preenchido + comentário/editar)
 */
export function IngressoTitulo({
  mediaType,
  assistido,
  naLista,
  nota,
  scoreStory = null,
  scoreActing = null,
  scoreAudiovisual = null,
  dataTexto,
  comentario = null,
  temComentario,
  ocupado = false,
  salvandoNotaRapida = false,
  seloDado = false,
  alternandoSelo = false,
  onMarcarAssistido,
  onAlternarQueroAssistir,
  onDarNotaRapida,
  onAbrirNota,
  onDesmarcarAssistido,
  onAlternarSelo,
}: IngressoTituloProps) {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();
  const [confirmandoRemover, setConfirmandoRemover] = useState(false);

  const temNota = nota !== null && Number.isFinite(nota);
  const perguntaInicial = mediaType === 'movie' ? 'Já viu esse filme?' : 'Já viu essa série?';

  const canhotoInvertido = assistido && temNota;
  const valorCanhoto = assistido ? (temNota ? String(nota) : '?') : '–';
  const legendaCanhoto = canhotoInvertido ? 'DE 10' : 'SUA NOTA';

  const corpoEsquerdo = (
    <View style={estilos.corpoPrincipal}>
      {!assistido && !naLista ? (
        <View style={estilos.blocoEstado}>
          <Text
            style={[
              estilos.tituloPergunta,
              {
                color: tema.cor.texto,
                fontFamily: tema.fonte.titulo,
                fontWeight: tema.fonte.tituloPeso,
                textTransform: tema.fonte.tituloTransform,
                letterSpacing: tema.fonte.tituloEspacamento,
              },
            ]}
          >
            {perguntaInicial}
          </Text>
          <View style={estilos.linhaBotoes}>
            <View style={estilos.botaoFlex}>
              <Botao
                titulo="Já assisti"
                variante="primario"
                carregando={ocupado}
                icone={<IconeOlho cor={tema.cor.sobreDestaque} tamanho={18} />}
                onPress={() => {
                  void onMarcarAssistido();
                }}
              />
            </View>
            <View style={estilos.botaoFlex}>
              <Botao
                titulo="Quero assistir"
                variante="secundario"
                desabilitado={ocupado}
                icone={<IconeBookmark cor={tema.cor.destaqueTexto} tamanho={18} />}
                onPress={() => {
                  void onAlternarQueroAssistir();
                }}
              />
            </View>
          </View>
        </View>
      ) : null}

      {!assistido && naLista ? (
        <View style={estilos.blocoEstado}>
          <View style={estilos.cabecalhoLista}>
            <IconeBookmark cor={tema.cor.destaqueTexto} tamanho={18} />
            <Text
              style={[
                estilos.tituloPergunta,
                {
                  color: tema.cor.texto,
                  fontFamily: tema.fonte.titulo,
                  fontWeight: tema.fonte.tituloPeso,
                },
              ]}
            >
              Guardado na sua lista
            </Text>
          </View>
          <Text
            style={[
              estilos.subtituloEstado,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            Quando assistir, ele sai da lista.
          </Text>
          <View style={estilos.linhaBotoes}>
            <Botao
              titulo="Já assisti"
              variante="primario"
              carregando={ocupado}
              icone={<IconeOlho cor={tema.cor.sobreDestaque} tamanho={18} />}
              onPress={() => {
                void onMarcarAssistido();
              }}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tirar da lista"
              disabled={ocupado}
              onPress={() => {
                void onAlternarQueroAssistir();
              }}
              style={({ pressed }) => [estilos.acaoLink, pressed && estilos.pressionado]}
            >
              <Text
                style={[
                  estilos.textoAcaoLink,
                  { color: tema.cor.textoSuave, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                Tirar da lista
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {assistido && !temNota ? (
        <View style={estilos.blocoEstado}>
          <View style={estilos.linhaCarimbo}>
            <View
              style={[
                estilos.carimbo,
                { borderColor: tema.cor.destaqueTexto },
              ]}
            >
              <IconeOlho cor={tema.cor.destaqueTexto} tamanho={16} />
              <Text
                style={[
                  estilos.carimboTexto,
                  {
                    color: tema.cor.destaqueTexto,
                    fontFamily: tema.fonte.titulo,
                  },
                ]}
              >
                ASSISTIDO
              </Text>
            </View>
            {dataTexto ? (
              <Text
                style={[
                  estilos.dataCarimbo,
                  { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                ]}
              >
                {dataTexto}
              </Text>
            ) : null}
          </View>

          <Text
            style={[
              estilos.subtituloEstado,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.textoSemi },
            ]}
          >
            Que nota você dá? Toque numa estrela.
          </Text>

          <View style={estilos.estrelasWrapper}>
            <Estrelas
              valor={null}
              desabilitado={ocupado || salvandoNotaRapida}
              aoSelecionar={(novaNota) => {
                void onDarNotaRapida(novaNota);
              }}
            />
            {salvandoNotaRapida ? (
              <ActivityIndicator size="small" color={tema.cor.destaqueTexto} />
            ) : null}
          </View>

          <View style={estilos.linhaLinksAcao}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Escrever um comentário"
              disabled={ocupado}
              onPress={onAbrirNota}
              style={({ pressed }) => [estilos.acaoLink, pressed && estilos.pressionado]}
            >
              <Text
                style={[
                  estilos.textoAcaoLink,
                  { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                Escrever um comentário
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Desmarcar"
              disabled={ocupado}
              onPress={() => setConfirmandoRemover(true)}
              style={({ pressed }) => [estilos.acaoLink, pressed && estilos.pressionado]}
            >
              <Text
                style={[
                  estilos.textoAcaoLink,
                  { color: tema.cor.textoSuave, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                Desmarcar
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {assistido && temNota ? (
        <View style={estilos.blocoEstado}>
          <View style={estilos.linhaCarimbo}>
            <View
              style={[
                estilos.carimbo,
                { borderColor: tema.cor.destaqueTexto },
              ]}
            >
              <IconeOlho cor={tema.cor.destaqueTexto} tamanho={16} />
              <Text
                style={[
                  estilos.carimboTexto,
                  {
                    color: tema.cor.destaqueTexto,
                    fontFamily: tema.fonte.titulo,
                  },
                ]}
              >
                ASSISTIDO
              </Text>
            </View>
            {dataTexto ? (
              <Text
                style={[
                  estilos.dataCarimbo,
                  { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                ]}
              >
                {dataTexto}
              </Text>
            ) : null}
          </View>

          <View style={estilos.linhaLinksAcao}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                temComentario ? 'Editar comentário' : 'Escrever um comentário'
              }
              disabled={ocupado}
              onPress={onAbrirNota}
              style={({ pressed }) => [estilos.acaoLink, pressed && estilos.pressionado]}
            >
              <Text
                style={[
                  estilos.textoAcaoLink,
                  { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                {temComentario ? 'Editar comentário' : 'Escrever um comentário'}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Editar nota"
              disabled={ocupado}
              onPress={onAbrirNota}
              style={({ pressed }) => [estilos.acaoLink, pressed && estilos.pressionado]}
            >
              <Text
                style={[
                  estilos.textoAcaoLink,
                  { color: tema.cor.textoSuave, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                Editar nota
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Desmarcar"
              disabled={ocupado}
              onPress={() => setConfirmandoRemover(true)}
              style={({ pressed }) => [estilos.acaoLink, pressed && estilos.pressionado]}
            >
              <Text
                style={[
                  estilos.textoAcaoLink,
                  { color: tema.cor.textoSuave, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                Desmarcar
              </Text>
            </Pressable>
          </View>
          <DetalhesAvaliacaoResumo
            scoreStory={scoreStory}
            scoreActing={scoreActing}
            scoreAudiovisual={scoreAudiovisual}
          />
          {comentario ? (
            <Text
              style={[
                estilos.comentarioTexto,
                { color: tema.cor.texto, fontFamily: tema.fonte.texto },
              ]}
            >
              {comentario}
            </Text>
          ) : null}
        </View>
      ) : null}

      {confirmandoRemover ? (
        <View
          style={[
            estilos.confirmacao,
            {
              backgroundColor: tema.cor.superficie,
              borderColor: tema.cor.borda,
              borderRadius: tema.raio.pequeno,
            },
          ]}
        >
          <Text
            style={[
              estilos.confirmacaoTitulo,
              { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
            ]}
          >
            Remover de Assistidos?
          </Text>
          <View style={estilos.confirmacaoBotoes}>
            <Botao
              titulo="Cancelar"
              variante="fantasma"
              desabilitado={ocupado}
              onPress={() => setConfirmandoRemover(false)}
            />
            <Botao
              titulo="Confirmar"
              variante="primario"
              carregando={ocupado}
              onPress={async () => {
                await onDesmarcarAssistido();
                setConfirmandoRemover(false);
              }}
            />
          </View>
        </View>
      ) : null}
    </View>
  );

  const mostrarSeloFilme = mediaType === 'movie';

  const canhoto = (
    <View
      style={[
        ehDesktop ? estilos.canhotoDesktop : estilos.canhotoMobile,
        {
          backgroundColor: canhotoInvertido ? tema.cor.destaque : tema.cor.superficie,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          temNota ? `Sua nota é ${nota} de 10. Toque para editar` : 'Dar sua nota'
        }
        disabled={ocupado}
        onPress={onAbrirNota}
        style={({ pressed }) => [
          ehDesktop ? estilos.areaNotaDesktop : estilos.areaNotaMobile,
          pressed && estilos.pressionado,
        ]}
      >
        <Text
          style={[
            ehDesktop ? estilos.valorCanhotoDesktop : estilos.valorCanhotoMobile,
            {
              color: canhotoInvertido
                ? tema.cor.sobreDestaque
                : assistido
                  ? tema.cor.destaqueTexto
                  : tema.cor.textoSuave,
              fontFamily: tema.fonte.titulo,
              fontVariant: ['tabular-nums'],
            },
          ]}
        >
          {valorCanhoto}
        </Text>
        <Text
          style={[
            estilos.legendaCanhoto,
            {
              color: canhotoInvertido ? tema.cor.sobreDestaque : tema.cor.textoSuave,
              fontFamily: tema.fonte.textoNegrito,
            },
          ]}
        >
          {legendaCanhoto}
        </Text>
      </Pressable>

      {mostrarSeloFilme ? (
        assistido && onAlternarSelo ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              seloDado ? 'Tirar o selo Assiste Aí' : 'Dar o selo Assiste Aí'
            }
            accessibilityState={{ selected: seloDado }}
            aria-pressed={seloDado}
            disabled={ocupado || alternandoSelo}
            onPress={() => {
              void onAlternarSelo();
            }}
            style={({ pressed }) => [
              estilos.botaoSelo,
              {
                backgroundColor: tema.cor.cartao,
                borderColor: tema.cor.destaqueTexto,
                borderStyle: seloDado ? 'solid' : 'dashed',
                transform: [{ rotate: seloDado ? '-6deg' : '0deg' }],
              },
              pressed && estilos.pressionado,
            ]}
          >
            <IconeSelo cor={tema.cor.destaqueTexto} tamanho={18} />
            <Text
              numberOfLines={1}
              style={[
                estilos.textoBotaoSelo,
                {
                  color: tema.cor.destaqueTexto,
                  fontFamily: tema.fonte.textoNegrito,
                },
              ]}
            >
              {seloDado ? 'SELO DADO' : 'DAR SELO'}
            </Text>
          </Pressable>
        ) : (
          <Text
            style={[
              estilos.avisoSeloDepois,
              {
                color: canhotoInvertido ? tema.cor.sobreDestaque : tema.cor.textoSuave,
                fontFamily: tema.fonte.texto,
              },
            ]}
          >
            Selo Assiste Aí depois de assistir
          </Text>
        )
      ) : null}
    </View>
  );

  return (
    <View
      testID="ingresso-titulo"
      style={[
        estilos.ingresso,
        ehDesktop ? estilos.ingressoDesktop : estilos.ingressoMobile,
        {
          backgroundColor: tema.cor.cartao,
          borderColor: tema.cor.borda,
          borderRadius: tema.raio.cartao,
          shadowColor: tema.extras.sombraCor,
        },
        estiloSombraWeb(tema.extras.sombraCss),
      ]}
    >
      {corpoEsquerdo}
      {ehDesktop ? (
        <>
          <PicoteVertical tamanhoCorte={20} />
          {canhoto}
        </>
      ) : (
        <>
          <PicoteHorizontal tamanhoCorte={18} />
          {canhoto}
        </>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  ingresso: {
    borderWidth: 1,
    overflow: 'hidden',
    maxWidth: 760,
    width: '100%',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 2,
  },
  ingressoDesktop: {
    flexDirection: 'row',
    minHeight: 168,
  },
  ingressoMobile: {
    flexDirection: 'column',
  },
  corpoPrincipal: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    gap: 14,
  },
  blocoEstado: {
    gap: 12,
  },
  tituloPergunta: {
    fontSize: 20,
  },
  cabecalhoLista: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subtituloEstado: {
    fontSize: 14,
    lineHeight: 20,
  },
  linhaBotoes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
  },
  botaoFlex: {
    minWidth: 148,
  },
  linhaCarimbo: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  carimbo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderWidth: 2.5,
    borderRadius: 6,
    transform: [{ rotate: '-3deg' }],
  },
  carimboTexto: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  dataCarimbo: {
    fontSize: 14,
  },
  estrelasWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  linhaLinksAcao: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 18,
  },
  acaoLink: {
    minHeight: 40,
    justifyContent: 'center',
    paddingVertical: 4,
  },
  textoAcaoLink: {
    fontSize: 14,
    fontWeight: '600',
  },
  comentarioTexto: {
    fontSize: 15,
    lineHeight: 22,
  },
  confirmacao: {
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  confirmacaoTitulo: {
    fontSize: 15,
    fontWeight: '600',
  },
  confirmacaoBotoes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  canhotoDesktop: {
    width: 152,
    paddingHorizontal: 10,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  canhotoMobile: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  areaNotaDesktop: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  areaNotaMobile: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  botaoSelo: {
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  textoBotaoSelo: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  avisoSeloDepois: {
    fontSize: 11,
    lineHeight: 14,
    textAlign: 'center',
    maxWidth: 126,
  },
  valorCanhotoDesktop: {
    fontSize: 48,
    fontWeight: '700',
    lineHeight: 52,
  },
  valorCanhotoMobile: {
    fontSize: 38,
    fontWeight: '700',
    lineHeight: 42,
  },
  legendaCanhoto: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  pressionado: {
    opacity: 0.84,
  },
});
