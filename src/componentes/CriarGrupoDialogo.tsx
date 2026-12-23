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

import { useBusca } from '../dados/consultas/busca';
import type { NovoGrupo } from '../dados/consultas/conversa';
import { validarNomeGrupo } from '../dominio/conversa';
import { useTema } from '../temas/ThemeProvider';
import { useResponsivo } from '../temas/useResponsivo';
import { Botao } from './Botao';

const ENTRADAS = [
  { id: 'open', rotulo: 'Aberto', ajuda: 'Quem achar no Explorar entra direto.' },
  {
    id: 'approval',
    rotulo: 'Com aprovação',
    ajuda: 'Você aprova quem pede para entrar.',
  },
] as const;

/** Montado só quando aberto, para os campos nascerem vazios. */
export function CriarGrupoDialogo({
  aoFechar,
  aoEnviar,
}: {
  aoFechar: () => void;
  aoEnviar: (grupo: NovoGrupo) => Promise<void>;
}) {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [termo, setTermo] = useState('');
  const [escolhido, setEscolhido] = useState<
    (NonNullable<NovoGrupo['titulo']> & { rotulo: string }) | null
  >(null);
  const [entrada, setEntrada] = useState<NovoGrupo['entrada']>('open');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const busca = useBusca(termo, 'all');
  const sugestoes = escolhido
    ? []
    : (busca.data ?? []).filter((i) => i.kind !== 'person').slice(0, 5);

  const texto = { color: tema.cor.texto, fontFamily: tema.fonte.texto };
  const forte = { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi };
  const suave = { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto };
  const campo = [
    estilos.campo,
    texto,
    { borderColor: tema.cor.borda, backgroundColor: tema.cor.fundo },
  ];

  async function enviar() {
    const motivo = validarNomeGrupo(nome);
    if (motivo) {
      setErro(motivo);
      return;
    }
    setErro(null);
    setEnviando(true);
    try {
      await aoEnviar({
        nome: nome.trim(),
        descricao: descricao.trim(),
        entrada,
        titulo: escolhido
          ? { mediaType: escolhido.mediaType, tmdbId: escolhido.tmdbId }
          : null,
      });
      aoFechar();
    } catch {
      setErro('Não foi possível criar o grupo agora.');
      setEnviando(false);
    }
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={aoFechar}>
      <View style={[estilos.fundo, ehDesktop ? estilos.centro : estilos.rodape]}>
        <View
          style={[
            estilos.dialogo,
            { backgroundColor: tema.cor.superficie, borderColor: tema.cor.borda },
            ehDesktop ? estilos.dialogoDesktop : estilos.folha,
          ]}
        >
          <ScrollView
            contentContainerStyle={estilos.conteudo}
            keyboardShouldPersistTaps="handled"
          >
            <Text
              style={[
                estilos.titulo,
                { color: tema.cor.texto, fontFamily: tema.fonte.titulo },
              ]}
            >
              Criar grupo
            </Text>
            <Text style={suave}>
              O grupo aparece no Explorar depois que o Diretor aprovar.
            </Text>

            <Text style={forte}>Nome do grupo</Text>
            <TextInput
              accessibilityLabel="Nome do grupo"
              value={nome}
              onChangeText={setNome}
              maxLength={40}
              style={campo}
            />

            <Text style={forte}>Sobre o grupo (opcional)</Text>
            <TextInput
              accessibilityLabel="Sobre o grupo"
              placeholder="Do que vocês vão falar?"
              placeholderTextColor={tema.cor.textoSuave}
              value={descricao}
              onChangeText={setDescricao}
              maxLength={140}
              multiline
              style={campo}
            />

            <Text style={forte}>Ligado a um título (opcional)</Text>
            {escolhido ? (
              <View style={estilos.linha}>
                <Text style={[estilos.flex, texto]}>{escolhido.rotulo}</Text>
                <Botao
                  titulo="Trocar"
                  accessibilityLabel="Trocar filme ou série"
                  variante="fantasma"
                  onPress={() => setEscolhido(null)}
                />
              </View>
            ) : (
              <TextInput
                accessibilityLabel="Filme ou série"
                placeholder="Busque um filme ou série"
                placeholderTextColor={tema.cor.textoSuave}
                value={termo}
                onChangeText={setTermo}
                style={campo}
              />
            )}
            {sugestoes.map((item) => (
              <Botao
                key={`${item.kind}-${item.id}`}
                titulo={`${item.title}${item.year ? ` (${item.year})` : ''} · ${item.kind === 'tv' ? 'Série' : 'Filme'}`}
                accessibilityLabel={`Escolher ${item.title}`}
                variante="secundario"
                onPress={() =>
                  setEscolhido({
                    mediaType: item.kind === 'tv' ? 'tv' : 'movie',
                    tmdbId: item.id,
                    rotulo: item.title,
                  })
                }
              />
            ))}

            <Text style={forte}>Quem pode entrar</Text>
            <View style={estilos.opcoes}>
              {ENTRADAS.map((opcao) => {
                const marcada = entrada === opcao.id;
                return (
                  <Pressable
                    key={opcao.id}
                    accessibilityRole="radio"
                    accessibilityLabel={opcao.rotulo}
                    accessibilityState={{ checked: marcada }}
                    onPress={() => setEntrada(opcao.id)}
                    style={[
                      estilos.opcao,
                      {
                        borderColor: marcada ? tema.cor.destaqueTexto : tema.cor.borda,
                        backgroundColor: tema.cor.fundo,
                      },
                    ]}
                  >
                    <Text style={forte}>{opcao.rotulo}</Text>
                    <Text style={[estilos.pequeno, suave]}>{opcao.ajuda}</Text>
                  </Pressable>
                );
              })}
            </View>

            {erro ? (
              <Text accessibilityRole="alert" style={forte}>
                {erro}
              </Text>
            ) : null}
            <View style={estilos.botoes}>
              <Botao titulo="Cancelar" variante="secundario" onPress={aoFechar} />
              <Botao
                titulo="Enviar para aprovação"
                carregando={enviando}
                onPress={() => {
                  void enviar();
                }}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  fundo: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.56)' },
  centro: { alignItems: 'center', justifyContent: 'center', padding: 40 },
  rodape: { justifyContent: 'flex-end' },
  dialogo: { borderWidth: 1, maxHeight: '92%' },
  dialogoDesktop: { width: 640, maxWidth: '100%', borderRadius: 20 },
  folha: { borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  conteudo: { padding: 20, gap: 10 },
  titulo: { fontSize: 26 },
  campo: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flex: { flex: 1 },
  opcoes: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  opcao: {
    flexGrow: 1,
    flexBasis: 220,
    borderWidth: 2,
    borderRadius: 12,
    padding: 14,
    gap: 2,
  },
  pequeno: { fontSize: 13 },
  botoes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 10,
    paddingTop: 6,
  },
});
