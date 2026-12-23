import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvatarUsuario } from '../../src/componentes/AvatarUsuario';
import { Botao } from '../../src/componentes/Botao';
import { IconeLapis, IconeLixeira } from '../../src/componentes/Icones';
import { ShellWeb } from '../../src/componentes/ShellWeb';
import { Poster } from '../../src/componentes/Poster';
import {
  useGrupos,
  useMembrosGrupo,
  useSalaGrupo,
} from '../../src/dados/consultas/conversa';
import { usePerfil } from '../../src/dados/consultas/perfil';
import { useSession } from '../../src/dados/sessao';
import { MAX_TEXTO, podeEditar } from '../../src/dominio/conversa';
import { useTema } from '../../src/temas/ThemeProvider';
import { useResponsivo } from '../../src/temas/useResponsivo';

export default function GrupoScreen() {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { grupos, isLoading } = useGrupos();
  const grupo = grupos.find((g) => g.id === id && g.aprovado && g.souMembro);
  const sala = useSalaGrupo(grupo?.id ?? null);
  const { membros, refetch } = useMembrosGrupo(grupo?.id ?? null);
  // Alguém que acabou de entrar aparece na presença antes de estar na lista.
  useEffect(() => {
    if (sala.presentes > 0) {
      void refetch();
    }
  }, [sala.presentes, refetch]);
  const [rascunho, setRascunho] = useState('');
  const [confirmar, setConfirmar] = useState<string | null>(null);
  const { sessao } = useSession();
  const { ehDiretor } = usePerfil();
  const [editando, setEditando] = useState<string | null>(null);
  // Relógio do prazo de edição: o ícone some sozinho.
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const relogio = setInterval(() => setAgora(Date.now()), 30_000);
    return () => clearInterval(relogio);
  }, []);
  const [aviso, setAviso] = useState<string | null>(null);
  // Lista invertida: a mais nova vem primeiro.
  const invertidas = useMemo(() => [...sala.mensagens].reverse(), [sala.mensagens]);

  const texto = { color: tema.cor.texto, fontFamily: tema.fonte.texto };
  const suave = { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto };

  function cancelarEdicao() {
    setEditando(null);
    setRascunho('');
  }

  async function enviar() {
    setAviso(null);
    if (editando) {
      if (await sala.editar(editando, rascunho)) {
        cancelarEdicao();
      } else {
        setAviso('Não deu para editar. O prazo é de 15 minutos.');
      }
      return;
    }
    const resultado = await sala.enviar(rascunho);
    if (resultado === 'ok') {
      setRascunho('');
    } else if (resultado === 'limite') {
      setAviso('Espere um pouco para mandar outra');
    } else if (resultado === 'offline') {
      setAviso('Sem conexão. A mensagem não foi enviada.');
    }
  }

  async function apagar(mensagemId: string) {
    setConfirmar(null);
    if (editando === mensagemId) {
      cancelarEdicao();
    }
    if (!(await sala.apagar(mensagemId))) {
      setAviso('Não foi possível apagar agora.');
    }
  }

  return (
    <ShellWeb abaAtiva="cineclube">
      <SafeAreaView style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}>
        <KeyboardAvoidingView
          style={[estilos.tela, ehDesktop && estilos.salaDesktop]}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            style={ehDesktop ? estilos.lateral : estilos.cabecalho}
            contentContainerStyle={estilos.topo}
          >
            <Botao
              titulo="Voltar"
              variante="fantasma"
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace('/cineclube' as never)
              }
            />
            <Text
              style={[
                estilos.titulo,
                { color: tema.cor.texto, fontFamily: tema.fonte.titulo },
              ]}
            >
              {grupo?.nome ?? 'Grupo'}
            </Text>
            {grupo?.titulo ? (
              <View style={ehDesktop ? estilos.tituloColuna : estilos.blocoTitulo}>
                <Poster
                  caminho={grupo.posterPath}
                  largura={ehDesktop ? 200 : 64}
                  altura={ehDesktop ? 300 : 96}
                  textoAlternativo={`Capa de ${grupo.titulo}`}
                />
                <Text style={[estilos.nomeTitulo, texto]}>{grupo.titulo}</Text>
              </View>
            ) : null}
            {grupo ? (
              <Text style={suave}>
                {sala.conectado ? `${sala.presentes} na sala agora` : 'Reconectando…'} ·
                As mensagens ficam 15 dias
              </Text>
            ) : isLoading ? null : (
              <Text style={suave}>Você não está neste grupo.</Text>
            )}
            {grupo ? (
              <View style={estilos.pessoas}>
                <Text style={suave}>
                  {membros.length} {membros.length === 1 ? 'pessoa' : 'pessoas'} no grupo
                </Text>
                <ScrollView
                  horizontal={!ehDesktop}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={ehDesktop ? estilos.listaPessoas : estilos.faixa}
                >
                  {membros.map((m) => (
                    <View
                      key={m.userId}
                      style={ehDesktop ? estilos.pessoaLinha : estilos.pessoa}
                    >
                      <AvatarUsuario nome={m.nome} avatarUrl={m.avatarUrl} tamanho={32} />
                      <Text numberOfLines={1} style={[estilos.nomePessoa, texto]}>
                        {m.nome}
                      </Text>
                    </View>
                  ))}
                </ScrollView>
              </View>
            ) : null}
          </ScrollView>

          {grupo ? (
            <View
              style={[
                estilos.tela,
                ehDesktop && [
                  estilos.painel,
                  { borderColor: tema.cor.borda, backgroundColor: tema.cor.superficie },
                ],
              ]}
            >
              <FlatList
                inverted
                data={invertidas}
                keyExtractor={(m) => m.id}
                contentContainerStyle={estilos.lista}
                keyboardShouldPersistTaps="handled"
                onEndReached={sala.carregarAnteriores}
                renderItem={({ item }) => (
                  <View style={estilos.mensagem}>
                    <AvatarUsuario
                      nome={item.nome}
                      avatarUrl={item.avatarUrl}
                      tamanho={28}
                    />
                    <View style={estilos.corpo}>
                      <Text style={suave}>
                        {item.nome}
                        {item.editada && !item.apagada ? ' · editada' : ''}
                      </Text>
                      <Text style={item.apagada ? suave : texto}>
                        {item.apagada ? 'Mensagem apagada' : item.texto}
                      </Text>
                    </View>
                    {podeEditar(item, sessao?.user?.id, agora) ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Editar mensagem"
                        style={estilos.icone}
                        onPress={() => {
                          setEditando(item.id);
                          setRascunho(item.texto);
                          setConfirmar(null);
                        }}
                      >
                        <IconeLapis cor={tema.cor.textoSuave} tamanho={18} />
                      </Pressable>
                    ) : null}
                    {!item.apagada && (ehDiretor || item.userId === sessao?.user?.id) ? (
                      confirmar === item.id ? (
                        <Botao
                          titulo="Excluir?"
                          accessibilityLabel="Confirmar exclusão"
                          variante="fantasma"
                          onPress={() => {
                            void apagar(item.id);
                          }}
                        />
                      ) : (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Excluir mensagem"
                          style={estilos.icone}
                          onPress={() => setConfirmar(item.id)}
                        >
                          <IconeLixeira cor={tema.cor.textoSuave} tamanho={18} />
                        </Pressable>
                      )
                    ) : null}
                  </View>
                )}
              />
              {aviso ? <Text style={[estilos.aviso, texto]}>{aviso}</Text> : null}
              {editando ? (
                <View style={estilos.faixaEdicao}>
                  <Text style={[estilos.corpo, suave]}>Editando mensagem</Text>
                  <Botao titulo="Cancelar" variante="fantasma" onPress={cancelarEdicao} />
                </View>
              ) : null}
              <View style={estilos.envio}>
                <TextInput
                  accessibilityLabel="Mensagem"
                  placeholder="Mensagem"
                  placeholderTextColor={tema.cor.textoSuave}
                  value={rascunho}
                  onChangeText={setRascunho}
                  maxLength={MAX_TEXTO}
                  multiline
                  style={[
                    estilos.campo,
                    texto,
                    { borderColor: tema.cor.borda, backgroundColor: tema.cor.superficie },
                  ]}
                />
                <Botao
                  titulo={editando ? 'Salvar' : 'Enviar'}
                  desabilitado={!sala.conectado}
                  onPress={() => {
                    void enviar();
                  }}
                />
              </View>
            </View>
          ) : null}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ShellWeb>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  topo: { paddingHorizontal: 16, paddingTop: 8, gap: 8 },
  cabecalho: { flexGrow: 0 },
  salaDesktop: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: 1160,
    alignSelf: 'center',
    gap: 24,
    padding: 24,
  },
  lateral: { width: 260, flexGrow: 0 },
  painel: { borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  tituloColuna: { gap: 8 },
  listaPessoas: { gap: 8 },
  pessoaLinha: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  titulo: { fontSize: 22 },
  blocoTitulo: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  nomeTitulo: { flexShrink: 1, fontSize: 16 },
  pessoas: { paddingTop: 8, gap: 6 },
  faixa: { gap: 12 },
  pessoa: { width: 56, alignItems: 'center', gap: 2 },
  nomePessoa: { fontSize: 12 },
  lista: { padding: 16, gap: 12 },
  icone: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  faixaEdicao: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  mensagem: { flexDirection: 'row', gap: 8 },
  corpo: { flex: 1 },
  aviso: { paddingHorizontal: 16 },
  envio: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 12 },
  campo: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
});
