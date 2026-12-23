import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { estadoIngresso } from '../dominio/listas';
import { estiloSombraWeb } from '../temas/estiloWeb';
import { useTema } from '../temas/ThemeProvider';
import { useResponsivo } from '../temas/useResponsivo';
import { BordaRasgada } from './BordaRasgada';
import { Botao } from './Botao';
import { CarimboVisto } from './CarimboVisto';
import { DetalhesAvaliacaoResumo } from './DetalhesAvaliacao';
import { Estrelas } from './Estrelas';
import { IconeBookmark, IconeOlho, IconeSelo } from './Icones';
import { PicoteHorizontal, PicoteVertical } from './Picote';
import { useSolturaCanhoto } from './useSolturaCanhoto';

const CANHOTO_SOLTO_LADO = { x: 16, y: 6, graus: 4 };
const CANHOTO_SOLTO_EMPILHADO = { x: 4, y: 8, graus: 2.5 };
/** Depois de gravar, prazo para o título aparecer como assistido e animar. */
const VALIDADE_MARCA_MS = 1000;

export interface IngressoTituloProps {
  mediaType: 'movie' | 'tv';
  assistido: boolean;
  /** Só visual: ingresso usado mesmo sem `assistido` (série com temporada vista). */
  visto?: boolean;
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
  /** Ação a mais no corpo do ingresso, visível em todos os estados. */
  acaoExtra?: React.ReactNode;
}

/**
 * Cartão-ingresso de ações do título com 4 estados interativos:
 * - st0: não visto / fora da lista ("Já viu esse filme/essa série?")
 * - st1: na lista Quero assistir ("Guardado na sua lista")
 * - st2: assistido sem nota (carimbo VISTO + 10 estrelas inline)
 * - st3: assistido com nota (carimbo VISTO + canhoto preenchido + comentário/editar)
 */
export function IngressoTitulo({
  mediaType,
  assistido,
  visto = assistido,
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
  acaoExtra = null,
}: IngressoTituloProps) {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();
  const [confirmandoRemover, setConfirmandoRemover] = useState(false);

  // Só quem toca em "Já assisti" vê a animação; dado carregado aparece parado.
  const [acabouDeMarcar, setAcabouDeMarcar] = useState(false);

  // Gravação que falhou não pode deixar a marca para animar mais tarde.
  useEffect(() => {
    if (!acabouDeMarcar || assistido || ocupado) {
      return undefined;
    }
    const prazo = setTimeout(() => setAcabouDeMarcar(false), VALIDADE_MARCA_MS);
    return () => clearTimeout(prazo);
  }, [acabouDeMarcar, assistido, ocupado]);

  function marcarAssistido() {
    setAcabouDeMarcar(true);
    void onMarcarAssistido();
  }

  const temNota = nota !== null && Number.isFinite(nota);
  // Só anima depois de gravar: com `visto` o ingresso já parece usado antes disso.
  const estado = estadoIngresso({
    assistido: visto || assistido,
    temNota,
    acabouDeMarcar: acabouDeMarcar && assistido,
  });
  const usado = estado !== 'normal';
  const soltura = useSolturaCanhoto(
    estado,
    ehDesktop ? CANHOTO_SOLTO_LADO : CANHOTO_SOLTO_EMPILHADO,
  );
  const raio = tema.raio.cartao;
  const estiloPeca = {
    backgroundColor: tema.cor.cartao,
    borderColor: tema.cor.borda,
  };
  const perguntaInicial =
    mediaType === 'movie' ? 'Já viu esse filme?' : 'Já viu essa série?';

  const canhotoInvertido = assistido && temNota;
  const valorCanhoto = assistido ? (temNota ? String(nota) : '?') : '–';
  const legendaCanhoto = canhotoInvertido ? 'DE 10' : 'SUA NOTA';

  const linhaCarimbo = (
    <View style={estilos.linhaCarimbo}>
      <CarimboVisto
        tamanho={76}
        animar={estado === 'visto_animando'}
        onFimAnimacao={() => setAcabouDeMarcar(false)}
      />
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
  );

  const corpoEsquerdo = (
    <View
      style={[
        estilos.corpoPrincipal,
        estiloPeca,
        ehDesktop
          ? { borderTopLeftRadius: raio, borderBottomLeftRadius: raio }
          : { borderTopLeftRadius: raio, borderTopRightRadius: raio },
        ehDesktop ? estilos.pecaEsquerda : estilos.pecaCima,
        usado && (ehDesktop ? estilos.rasgoDireita : estilos.rasgoBase),
      ]}
    >
      {usado ? <BordaRasgada lado={ehDesktop ? 'direita' : 'base'} /> : null}
      {usado ? linhaCarimbo : null}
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
                onPress={marcarAssistido}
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
              onPress={marcarAssistido}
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

      {assistido ? (
        <View style={estilos.blocoEstado}>
          {temNota ? (
            <>
              <View style={estilos.linhaLinksAcao}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    temComentario ? 'Editar comentário' : 'Escrever um comentário'
                  }
                  disabled={ocupado}
                  onPress={onAbrirNota}
                  style={({ pressed }) => [
                    estilos.acaoLink,
                    pressed && estilos.pressionado,
                  ]}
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
                  style={({ pressed }) => [
                    estilos.acaoLink,
                    pressed && estilos.pressionado,
                  ]}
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
                  style={({ pressed }) => [
                    estilos.acaoLink,
                    pressed && estilos.pressionado,
                  ]}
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
            </>
          ) : (
            <>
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
                  style={({ pressed }) => [
                    estilos.acaoLink,
                    pressed && estilos.pressionado,
                  ]}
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
                  style={({ pressed }) => [
                    estilos.acaoLink,
                    pressed && estilos.pressionado,
                  ]}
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
            </>
          )}
        </View>
      ) : null}

      {acaoExtra}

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
                setAcabouDeMarcar(false);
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
    <Animated.View
      testID="canhoto-ingresso"
      style={[
        ehDesktop ? estilos.canhotoDesktop : estilos.canhotoMobile,
        {
          backgroundColor: canhotoInvertido ? tema.cor.destaque : tema.cor.superficie,
          borderColor: tema.cor.borda,
        },
        ehDesktop
          ? { borderTopRightRadius: raio, borderBottomRightRadius: raio }
          : { borderBottomLeftRadius: raio, borderBottomRightRadius: raio },
        ehDesktop ? estilos.pecaDireita : estilos.pecaBaixo,
        usado && [ehDesktop ? estilos.rasgoEsquerda : estilos.rasgoTopo, soltura],
      ]}
    >
      {usado ? <BordaRasgada lado={ehDesktop ? 'esquerda' : 'topo'} /> : null}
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
    </Animated.View>
  );

  return (
    <View
      testID="ingresso-titulo"
      style={[
        estilos.ingresso,
        ehDesktop ? estilos.ingressoDesktop : estilos.ingressoMobile,
        usado && !ehDesktop && estilos.folgaCanhotoSolto,
        {
          borderRadius: raio,
          shadowColor: tema.extras.sombraCor,
        },
        estiloSombraWeb(tema.extras.sombraCss),
      ]}
    >
      {corpoEsquerdo}
      {usado ? null : (
        // Segura os recortes do picote dentro da largura do ingresso.
        <View
          testID="picote-ingresso"
          style={[
            ehDesktop ? estilos.faixaPicoteVertical : estilos.faixaPicoteHorizontal,
            estiloPeca,
          ]}
        >
          {ehDesktop ? (
            <PicoteVertical tamanhoCorte={20} />
          ) : (
            <PicoteHorizontal tamanhoCorte={18} />
          )}
        </View>
      )}
      {canhoto}
    </View>
  );
}

const estilos = StyleSheet.create({
  ingresso: {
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
  // O canhoto solto desce além da caixa e passaria por baixo do que vem depois.
  folgaCanhotoSolto: {
    marginBottom: 16,
  },
  corpoPrincipal: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    gap: 14,
  },
  // Cada peça tem a própria borda; na divisão ela só existe quando rasgada.
  // zIndex: o carimbo entra maior que o lugar dele e não pode ficar sob o canhoto.
  pecaEsquerda: {
    borderWidth: 1,
    borderRightWidth: 0,
    zIndex: 1,
  },
  pecaCima: {
    borderWidth: 1,
    borderBottomWidth: 0,
    zIndex: 1,
  },
  pecaDireita: {
    borderWidth: 1,
    borderLeftWidth: 0,
  },
  pecaBaixo: {
    borderWidth: 1,
    borderTopWidth: 0,
  },
  rasgoDireita: { borderRightWidth: 1 },
  rasgoBase: { borderBottomWidth: 1 },
  rasgoEsquerda: { borderLeftWidth: 1 },
  rasgoTopo: { borderTopWidth: 1 },
  faixaPicoteVertical: {
    // O picote vertical estica pelo eixo cruzado: precisa de uma linha.
    flexDirection: 'row',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    overflow: 'hidden',
  },
  faixaPicoteHorizontal: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    overflow: 'hidden',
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
    zIndex: 1,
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
