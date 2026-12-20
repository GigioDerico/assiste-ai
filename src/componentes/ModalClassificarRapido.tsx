import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import {
  useSalvarNota,
} from '../dados/consultas/avaliacoes';
import type { ItemAcaoCard } from '../dados/consultas/acoesCard';
import { useToggleSelo } from '../dados/consultas/selos';
import { dataHojeIso, MAX_COMENTARIO_CARACTERES } from '../dominio/avaliacoes';
import { useTema } from '../temas/ThemeProvider';
import { Botao } from './Botao';
import { CampoDataBr } from './CampoDataBr';
import {
  DetalhesAvaliacaoEditor,
  type ValoresDetalhesAvaliacao,
} from './DetalhesAvaliacao';
import { Estrelas } from './Estrelas';
import { IconeSelo } from './Icones';
import { Poster } from './Poster';

export interface ModalClassificarRapidoProps {
  item: ItemAcaoCard | null;
  seloDado?: boolean;
  aoFechar: () => void;
}

/** Popup rápido exibido logo após marcar um título como assistido pelo ícone do card. */
export function ModalClassificarRapido({
  item,
  seloDado = false,
  aoFechar,
}: ModalClassificarRapidoProps) {
  const { tema } = useTema();
  const router = useRouter();
  const salvarNota = useSalvarNota();
  const toggleSelo = useToggleSelo();

  const [nota, setNota] = useState<number | null>(null);
  const [detalhes, setDetalhes] = useState<ValoresDetalhesAvaliacao>({
    scoreStory: null,
    scoreActing: null,
    scoreAudiovisual: null,
  });
  const [dataIso, setDataIso] = useState<string>(() => dataHojeIso());
  const [textoDataInvalido, setTextoDataInvalido] = useState('');
  const [comentario, setComentario] = useState('');
  const [seloLocal, setSeloLocal] = useState(seloDado);
  const [erro, setErro] = useState<string | null>(null);

  const [itemAnterior, setItemAnterior] = useState(item);
  const [seloDadoAnterior, setSeloDadoAnterior] = useState(seloDado);
  if (itemAnterior !== item || seloDadoAnterior !== seloDado) {
    setItemAnterior(item);
    setSeloDadoAnterior(seloDado);
    if (item) {
      setNota(null);
      setDetalhes({
        scoreStory: null,
        scoreActing: null,
        scoreAudiovisual: null,
      });
      setDataIso(dataHojeIso());
      setTextoDataInvalido('');
      setComentario('');
      setSeloLocal(seloDado);
      setErro(null);
    }
  }

  if (!item) {
    return null;
  }

  const tipoRotulo = item.mediaType === 'tv' ? 'Série' : 'Filme';
  const subtitulo = item.year ? `${tipoRotulo} · ${item.year}` : tipoRotulo;

  async function aoSalvar() {
    if (!item) {
      return;
    }

    if (nota === null) {
      aoFechar();
      return;
    }

    if (textoDataInvalido) {
      setErro('Informe uma data válida no formato DD/MM/AAAA (não futura).');
      return;
    }

    setErro(null);
    try {
      await salvarNota.mutateAsync({
        mediaType: item.mediaType,
        tmdbId: item.tmdbId,
        temporada: null,
        nota,
        comentario,
        dataIso: dataIso.trim(),
        scoreStory: detalhes.scoreStory,
        scoreActing: detalhes.scoreActing,
        scoreAudiovisual: detalhes.scoreAudiovisual,
      });
      aoFechar();
    } catch (e) {
      setErro(
        e instanceof Error
          ? e.message
          : 'Não foi possível salvar sua nota agora.',
      );
    }
  }

  async function aoAlternarSeloModal() {
    if (!item || item.mediaType !== 'movie') {
      return;
    }
    setErro(null);
    const anterior = seloLocal;
    setSeloLocal(!anterior);
    try {
      await toggleSelo.mutateAsync({
        tipo: 'filme',
        tmdbId: item.tmdbId,
        temporada: null,
        seloAtual: anterior,
      });
    } catch {
      setSeloLocal(anterior);
      setErro('Não foi possível atualizar o selo agora.');
    }
  }

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={aoFechar}
    >
      <View style={estilos.overlay}>
        <View
          style={[
            estilos.cartao,
            {
              backgroundColor: tema.cor.cartao,
              borderColor: tema.cor.borda,
              borderRadius: tema.raio.cartao,
              shadowColor: tema.extras.sombraCor,
            },
          ]}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={estilos.conteudoScroll}
          >
            <View style={estilos.cabecalho}>
              <Poster
                caminho={item.posterPath}
                largura={52}
                altura={78}
                raio={8}
                textoAlternativo={`Capa de ${item.title}`}
              />
              <View style={estilos.cabecalhoTextos}>
                <Text
                  style={[
                    estilos.sobretitulo,
                    { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoNegrito },
                  ]}
                >
                  MARCADO COMO ASSISTIDO
                </Text>
                <Text
                  numberOfLines={2}
                  style={[
                    estilos.titulo,
                    { color: tema.cor.texto, fontFamily: tema.fonte.titulo },
                  ]}
                >
                  {item.title}
                </Text>
                <Text
                  style={[
                    estilos.subtitulo,
                    { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                  ]}
                >
                  {subtitulo}
                </Text>
              </View>
            </View>

            <View style={estilos.blocoCampo}>
              <Text
                style={[
                  estilos.rotuloCampo,
                  { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                {nota !== null ? `Sua nota: ${nota} de 10` : 'Que nota você dá?'}
              </Text>
              <Estrelas
                valor={nota}
                desabilitado={salvarNota.isPending}
                aoSelecionar={setNota}
              />
            </View>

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
                  setErro(null);
                }}
                aoMudarTextoInvalido={(textoIncompleto) => {
                  setTextoDataInvalido(textoIncompleto);
                  setErro(null);
                }}
              />
            </View>

            <View style={estilos.blocoCampo}>
              <Text
                style={[
                  estilos.rotuloCampo,
                  { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                Comentário geral (opcional)
              </Text>
              <TextInput
                value={comentario}
                onChangeText={setComentario}
                placeholder="O que você achou, no geral?"
                placeholderTextColor={tema.cor.textoSuave}
                multiline
                maxLength={MAX_COMENTARIO_CARACTERES}
                style={[
                  estilos.inputComentario,
                  {
                    backgroundColor: tema.cor.fundo,
                    borderColor: tema.cor.borda,
                    borderRadius: tema.raio.pequeno,
                    color: tema.cor.texto,
                    fontFamily: tema.fonte.texto,
                  },
                ]}
              />
            </View>

            {item.mediaType === 'movie' ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  seloLocal ? 'Tirar o selo Assiste Aí' : 'Dar o selo Assiste Aí'
                }
                accessibilityState={{ selected: seloLocal }}
                disabled={toggleSelo.isPending}
                onPress={() => {
                  void aoAlternarSeloModal();
                }}
                style={({ pressed }) => [
                  estilos.botaoSeloModal,
                  {
                    backgroundColor: seloLocal ? tema.cor.destaque : tema.cor.superficie,
                    borderColor: tema.cor.destaqueTexto,
                    borderStyle: seloLocal ? 'solid' : 'dashed',
                    borderRadius: tema.raio.botao,
                  },
                  pressed && estilos.pressionado,
                ]}
              >
                <IconeSelo
                  cor={seloLocal ? tema.cor.sobreDestaque : tema.cor.destaqueTexto}
                  tamanho={20}
                />
                <Text
                  style={[
                    estilos.textoBotaoSelo,
                    {
                      color: seloLocal ? tema.cor.sobreDestaque : tema.cor.destaqueTexto,
                      fontFamily: tema.fonte.textoNegrito,
                    },
                  ]}
                >
                  {seloLocal ? 'Selo Assiste Aí dado' : 'Dar selo Assiste Aí'}
                </Text>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Avaliar por temporada"
                onPress={() => {
                  const id = item.tmdbId;
                  aoFechar();
                  router.push(`/titulo/serie/${id}`);
                }}
                style={({ pressed }) => [
                  estilos.linkTemporada,
                  pressed && estilos.pressionado,
                ]}
              >
                <Text
                  style={[
                    estilos.textoLinkTemporada,
                    { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoSemi },
                  ]}
                >
                  Abrir página da série para avaliar por temporada
                </Text>
              </Pressable>
            )}

            {erro ? (
              <Text
                accessibilityRole="alert"
                style={[
                  estilos.erroTexto,
                  { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoSemi },
                ]}
              >
                {erro}
              </Text>
            ) : null}

            <View style={estilos.acoesRodape}>
              <View style={estilos.acaoFlex}>
                <Botao
                  titulo="Agora não"
                  variante="fantasma"
                  desabilitado={salvarNota.isPending}
                  onPress={aoFechar}
                />
              </View>
              <View style={estilos.acaoFlex}>
                <Botao
                  titulo={nota !== null ? 'Salvar nota' : 'Concluir'}
                  variante="primario"
                  carregando={salvarNota.isPending}
                  onPress={() => {
                    void aoSalvar();
                  }}
                />
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  cartao: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '90%',
    borderWidth: 1,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 24,
    elevation: 8,
  },
  conteudoScroll: {
    padding: 20,
    gap: 16,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  cabecalhoTextos: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  sobretitulo: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  titulo: {
    fontSize: 20,
    lineHeight: 24,
  },
  subtitulo: {
    fontSize: 13,
  },
  blocoCampo: {
    gap: 8,
  },
  divisorTracejado: {
    borderTopWidth: 1,
    borderStyle: 'dashed',
  },
  rotuloCampo: {
    fontSize: 14,
    fontWeight: '600',
  },
  inputComentario: {
    minHeight: 74,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    textAlignVertical: 'top',
  },
  botaoSeloModal: {
    minHeight: 46,
    borderWidth: 2,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  textoBotaoSelo: {
    fontSize: 14,
    fontWeight: '700',
  },
  linkTemporada: {
    minHeight: 40,
    justifyContent: 'center',
  },
  textoLinkTemporada: {
    fontSize: 14,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  erroTexto: {
    fontSize: 13,
    fontWeight: '600',
  },
  acoesRodape: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  acaoFlex: {
    flex: 1,
  },
  pressionado: {
    opacity: 0.85,
  },
});
