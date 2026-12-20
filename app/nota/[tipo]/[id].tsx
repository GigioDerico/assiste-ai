import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextStyle,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Botao } from '../../../src/componentes/Botao';
import { CampoDataBr } from '../../../src/componentes/CampoDataBr';
import { Cartao } from '../../../src/componentes/Cartao';
import {
  DetalhesAvaliacaoEditor,
  type ValoresDetalhesAvaliacao,
} from '../../../src/componentes/DetalhesAvaliacao';
import { Estrelas } from '../../../src/componentes/Estrelas';
import {
  useEstadoTitulo,
  useSalvarNota,
} from '../../../src/dados/consultas/avaliacoes';
import {
  converterTipoRotaParaMedia,
  useTituloDetalhes,
} from '../../../src/dados/consultas/titulo';
import {
  dataHojeIso,
  MAX_COMENTARIO_CARACTERES,
  validarEntradaNota,
} from '../../../src/dominio/avaliacoes';
import { useTema } from '../../../src/temas/ThemeProvider';
import { useResponsivo } from '../../../src/temas/useResponsivo';

function normalizarParametro(valor: string | string[] | undefined): string | undefined {
  return Array.isArray(valor) ? valor[0] : valor;
}

function parseInteiroPositivo(valor: string | undefined): number | null {
  if (!valor || !/^\d+$/.test(valor.trim())) {
    return null;
  }
  const parsed = Number.parseInt(valor.trim(), 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function IconeFechar({ cor }: { cor: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 6l12 12M18 6 6 18"
        stroke={cor}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** Tela 5 · Dar nota: modal para avaliar filme, série inteira ou temporada (N1–N5). */
export default function NotaScreen() {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();
  const router = useRouter();
  const params = useLocalSearchParams<{
    tipo?: string;
    id?: string;
    temporada?: string;
  }>();

  const tipoParam = normalizarParametro(params.tipo);
  const idParam = normalizarParametro(params.id);
  const temporadaParam = normalizarParametro(params.temporada);

  const mediaType = converterTipoRotaParaMedia(tipoParam);
  const tmdbId = parseInteiroPositivo(idParam);
  const temporadaInicial =
    mediaType === 'tv' ? parseInteiroPositivo(temporadaParam) : null;

  const [temporadaSelecionada, setTemporadaSelecionada] = useState<number | null>(
    temporadaInicial,
  );
  const [nota, setNota] = useState<number | null>(null);
  const [detalhes, setDetalhes] = useState<ValoresDetalhesAvaliacao>({
    scoreStory: null,
    scoreActing: null,
    scoreAudiovisual: null,
  });
  const [dataIso, setDataIso] = useState<string>(() => dataHojeIso());
  const [textoDataInvalido, setTextoDataInvalido] = useState('');
  const [comentario, setComentario] = useState('');
  const [comentarioFocado, setComentarioFocado] = useState(false);
  const [mensagemErro, setMensagemErro] = useState<string | null>(null);

  const [temporadaInicialAnterior, setTemporadaInicialAnterior] =
    useState(temporadaInicial);
  if (temporadaInicialAnterior !== temporadaInicial) {
    setTemporadaInicialAnterior(temporadaInicial);
    setTemporadaSelecionada(temporadaInicial);
  }

  const tituloQuery = useTituloDetalhes(tipoParam, mediaType ? tmdbId : null);
  const estadoTitulo = useEstadoTitulo(mediaType, tmdbId);
  const salvarNota = useSalvarNota();
  const titulo = tituloQuery.data;

  const registroAtual = useMemo(
    () =>
      estadoTitulo.registros.find(
        (r) => (r.season_number ?? null) === temporadaSelecionada,
      ) ?? null,
    [estadoTitulo.registros, temporadaSelecionada],
  );

  const chaveRegistro = JSON.stringify([
    temporadaSelecionada,
    registroAtual?.id,
    registroAtual?.score,
    registroAtual?.score_story,
    registroAtual?.score_acting,
    registroAtual?.score_audiovisual,
    registroAtual?.comment,
    registroAtual?.watched_on,
  ]);
  // Começa em null para também preencher o formulário na primeira renderização.
  const [chaveRegistroAnterior, setChaveRegistroAnterior] = useState<string | null>(null);
  if (chaveRegistroAnterior !== chaveRegistro) {
    setChaveRegistroAnterior(chaveRegistro);
    if (registroAtual) {
      setNota(registroAtual.score ?? null);
      setDetalhes({
        scoreStory: registroAtual.score_story ?? null,
        scoreActing: registroAtual.score_acting ?? null,
        scoreAudiovisual: registroAtual.score_audiovisual ?? null,
      });
      setComentario(registroAtual.comment ?? '');
      setDataIso(registroAtual.watched_on || dataHojeIso());
    } else {
      setNota(null);
      setDetalhes({
        scoreStory: null,
        scoreActing: null,
        scoreAudiovisual: null,
      });
      setComentario('');
      setDataIso(dataHojeIso());
    }
    setTextoDataInvalido('');
    setMensagemErro(null);
  }

  function fecharModal() {
    if (typeof router.canGoBack === 'function' && router.canGoBack()) {
      router.back();
      return;
    }
    if (tipoParam && tmdbId) {
      router.replace(`/titulo/${tipoParam}/${tmdbId}`);
      return;
    }
    router.replace('/');
  }

  async function aoSalvar() {
    if (!mediaType || !tmdbId || salvarNota.isPending) {
      return;
    }

    const dataParaValidar = textoDataInvalido ? textoDataInvalido : dataIso;

    const validacao = validarEntradaNota({
      nota,
      comentario,
      dataIso: dataParaValidar,
      mediaType,
      temporada: mediaType === 'tv' ? temporadaSelecionada : null,
      scoreStory: detalhes.scoreStory,
      scoreActing: detalhes.scoreActing,
      scoreAudiovisual: detalhes.scoreAudiovisual,
    });

    if (!validacao.ok) {
      setMensagemErro(validacao.erro);
      return;
    }

    setMensagemErro(null);

    try {
      await salvarNota.mutateAsync({
        mediaType,
        tmdbId,
        temporada: mediaType === 'tv' ? temporadaSelecionada : null,
        nota,
        comentario,
        dataIso: dataIso.trim(),
        scoreStory: detalhes.scoreStory,
        scoreActing: detalhes.scoreActing,
        scoreAudiovisual: detalhes.scoreAudiovisual,
      });
      fecharModal();
    } catch (erro) {
      setMensagemErro(
        erro instanceof Error
          ? erro.message
          : 'Não foi possível salvar sua nota agora.',
      );
    }
  }

  const estiloSemOutlineWeb =
    Platform.OS === 'web'
      ? ({ outlineWidth: 0, outlineStyle: 'none' } as unknown as TextStyle)
      : undefined;

  if (!mediaType || !tmdbId) {
    return (
      <SafeAreaView
        edges={['top', 'bottom']}
        style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
      >
        <View style={estilos.estadoCentral}>
          <Text
            style={[
              estilos.mensagemErro,
              { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
            ]}
          >
            Título inválido para avaliação.
          </Text>
          <Botao titulo="Voltar" onPress={fecharModal} />
        </View>
      </SafeAreaView>
    );
  }

  const nomeTitulo = titulo?.title ?? (mediaType === 'tv' ? 'Série' : 'Filme');
  const subtitulo =
    mediaType === 'tv'
      ? temporadaSelecionada === null
        ? `${nomeTitulo} · série inteira`
        : `${nomeTitulo} · temporada ${temporadaSelecionada}`
      : titulo?.year
        ? `${nomeTitulo} · filme de ${titulo.year}`
        : `${nomeTitulo} · filme`;

  const opcoesTemporada: readonly { valor: number | null; rotulo: string }[] = [
    { valor: null, rotulo: 'Série inteira' },
    ...(titulo?.seasons.map((s) => ({
      valor: s.seasonNumber,
      rotulo: `T${s.seasonNumber}`,
    })) ?? []),
  ];

  const conteudoDialogo = (
    <Cartao
      style={[
        estilos.dialogo,
        ehDesktop ? estilos.dialogoDesktop : estilos.dialogoMobile,
        { borderRadius: tema.raio.cartao },
      ]}
    >
      <View style={estilos.cabecalho}>
        <View style={estilos.cabecalhoTexto}>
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
            Sua nota
          </Text>
          <Text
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
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar"
          onPress={fecharModal}
          style={({ pressed }) => [
            estilos.botaoFechar,
            {
              backgroundColor: tema.cor.fundo,
              borderColor: tema.cor.borda,
            },
            pressed && estilos.pressionado,
          ]}
        >
          <IconeFechar cor={tema.cor.texto} />
        </Pressable>
      </View>

      {tituloQuery.isLoading ? (
        <View style={estilos.carregandoInline}>
          <ActivityIndicator size="small" color={tema.cor.destaque} />
        </View>
      ) : null}

      {mediaType === 'tv' && opcoesTemporada.length > 1 ? (
        <View
          accessibilityLabel="O que você está avaliando"
          style={estilos.grupoTemporadas}
        >
          {opcoesTemporada.map((opcao) => {
            const selecionada = temporadaSelecionada === opcao.valor;

            return (
              <Pressable
                key={opcao.rotulo}
                accessibilityRole="button"
                accessibilityState={{ selected: selecionada }}
                onPress={() => setTemporadaSelecionada(opcao.valor)}
                style={({ pressed }) => [
                  estilos.pilulaTemporada,
                  {
                    borderRadius: tema.raio.botao,
                    backgroundColor: selecionada
                      ? tema.cor.destaqueSuave
                      : 'transparent',
                    borderColor: selecionada
                      ? tema.cor.destaqueSuave
                      : tema.cor.borda,
                  },
                  pressed && estilos.pressionado,
                ]}
              >
                <Text
                  style={[
                    estilos.pilulaTemporadaTexto,
                    {
                      color: selecionada
                        ? tema.cor.sobreDestaqueSuave
                        : tema.cor.texto,
                      fontFamily: tema.fonte.textoSemi,
                      fontVariant: ['tabular-nums'],
                    },
                  ]}
                >
                  {opcao.rotulo}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <View style={estilos.placarLinha}>
        <Text
          style={[
            estilos.placarNumero,
            {
              fontSize: ehDesktop ? 64 : 56,
              lineHeight: ehDesktop ? 68 : 60,
              color: tema.cor.destaqueTexto,
              fontFamily: tema.fonte.titulo,
              fontWeight: '700',
              fontVariant: ['tabular-nums'],
            },
          ]}
        >
          {nota !== null ? String(nota) : '–'}
        </Text>
        <Text
          style={[
            estilos.placarBase,
            { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
          ]}
        >
          de 10
        </Text>
      </View>

      <Estrelas
        valor={nota}
        aoSelecionar={(novaNota) => {
          setNota(novaNota);
          if (mensagemErro) {
            setMensagemErro(null);
          }
        }}
        desabilitado={salvarNota.isPending}
      />

      <View
        style={[
          estilos.divisorTracejado,
          { borderTopColor: tema.cor.borda },
        ]}
      />

      <DetalhesAvaliacaoEditor
        valores={detalhes}
        desabilitado={salvarNota.isPending}
        aoMudar={(chave, valor) =>
          setDetalhes((atual) => ({ ...atual, [chave]: valor }))
        }
      />

      <View style={estilos.blocoCampo}>
        <Text
          nativeID="label-data-assistido"
          style={[
            estilos.rotuloCampo,
            { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
          ]}
        >
          Assistido em
        </Text>
        <CampoDataBr
          valorIso={dataIso}
          accessibilityLabel="Assistido em"
          desabilitado={salvarNota.isPending}
          aoMudarIso={(novoIso) => {
            setDataIso(novoIso);
            setTextoDataInvalido('');
            if (mensagemErro) {
              setMensagemErro(null);
            }
          }}
          aoMudarTextoInvalido={(textoIncompleto) => {
            setTextoDataInvalido(textoIncompleto);
            if (mensagemErro) {
              setMensagemErro(null);
            }
          }}
        />
      </View>

      <View style={estilos.blocoCampo}>
        <Text
          nativeID="label-comentario"
          style={[
            estilos.rotuloCampo,
            { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
          ]}
        >
          Comentário geral (opcional)
        </Text>
        <TextInput
          value={comentario}
          onChangeText={(texto) => {
            setComentario(texto);
            if (mensagemErro) {
              setMensagemErro(null);
            }
          }}
          onFocus={() => setComentarioFocado(true)}
          onBlur={() => setComentarioFocado(false)}
          placeholder="O que você achou, no geral?"
          placeholderTextColor={tema.cor.textoSuave}
          accessibilityLabel="Comentário geral (opcional)"
          multiline
          textAlignVertical="top"
          style={[
            estilos.campoComentario,
            estiloSemOutlineWeb,
            {
              backgroundColor: tema.cor.fundo,
              borderColor: comentarioFocado
                ? tema.cor.destaque
                : tema.cor.textoSuave,
              borderWidth: comentarioFocado ? 2 : 1,
              borderRadius: tema.raio.pequeno,
              color: tema.cor.texto,
              fontFamily: tema.fonte.texto,
            },
          ]}
        />
        <Text
          style={[
            estilos.contador,
            {
              color:
                comentario.trim().length > MAX_COMENTARIO_CARACTERES
                  ? tema.cor.destaqueTexto
                  : tema.cor.textoSuave,
              fontFamily: tema.fonte.texto,
              fontVariant: ['tabular-nums'],
            },
          ]}
        >
          {`${comentario.length}/${MAX_COMENTARIO_CARACTERES}`}
        </Text>
      </View>

      {mensagemErro ? (
        <Text
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={[
            estilos.mensagemErroInline,
            { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoSemi },
          ]}
        >
          {mensagemErro}
        </Text>
      ) : null}

      <View style={ehDesktop ? estilos.acoesDesktop : estilos.acoesMobile}>
        <View style={ehDesktop ? undefined : estilos.acaoFlex}>
          <Botao
            titulo="Cancelar"
            variante="secundario"
            onPress={fecharModal}
            desabilitado={salvarNota.isPending}
          />
        </View>
        <View style={ehDesktop ? undefined : estilos.acaoSalvarMobile}>
          <Botao
            titulo="Salvar nota"
            variante="primario"
            onPress={() => {
              void aoSalvar();
            }}
            desabilitado={nota === null}
            carregando={salvarNota.isPending}
          />
        </View>
      </View>
    </Cartao>
  );

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[
        estilos.tela,
        { backgroundColor: ehDesktop ? tema.cor.fundoPagina : tema.cor.fundo },
      ]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={estilos.tela}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            estilos.scrollConteudo,
            ehDesktop ? estilos.scrollDesktop : estilos.scrollMobile,
          ]}
        >
          {conteudoDialogo}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: {
    flex: 1,
  },
  scrollConteudo: {
    flexGrow: 1,
  },
  scrollDesktop: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 36,
  },
  scrollMobile: {
    padding: 16,
    paddingBottom: 32,
  },
  dialogo: {
    width: '100%',
    gap: 20,
  },
  dialogoDesktop: {
    maxWidth: 600,
    padding: 32,
  },
  dialogoMobile: {
    padding: 20,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16,
  },
  cabecalhoTexto: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  titulo: {
    fontSize: 28,
    lineHeight: 32,
  },
  subtitulo: {
    fontSize: 15,
  },
  botaoFechar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressionado: {
    opacity: 0.8,
  },
  carregandoInline: {
    alignItems: 'flex-start',
  },
  grupoTemporadas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pilulaTemporada: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pilulaTemporadaTexto: {
    fontSize: 14,
  },
  placarLinha: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  placarNumero: {
    fontSize: 56,
    lineHeight: 60,
  },
  placarBase: {
    fontSize: 18,
  },
  blocoCampo: {
    gap: 8,
  },
  divisorTracejado: {
    borderTopWidth: 1,
    borderStyle: 'dashed',
  },
  rotuloCampo: {
    fontSize: 15,
  },
  campoData: {
    minHeight: 48,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  campoComentario: {
    minHeight: 132,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    lineHeight: 22,
  },
  contador: {
    fontSize: 12,
    textAlign: 'right',
  },
  mensagemErroInline: {
    fontSize: 14,
    lineHeight: 20,
  },
  acoesDesktop: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  acoesMobile: {
    flexDirection: 'row',
    gap: 10,
  },
  acaoFlex: {
    flex: 1,
  },
  acaoSalvarMobile: {
    flex: 2,
  },
  estadoCentral: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
  },
  mensagemErro: {
    fontSize: 16,
    textAlign: 'center',
  },
});
