import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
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
import { Poster } from '../../src/componentes/Poster';
import {
  useGrupos,
  useMembrosGrupo,
  useSalaGrupo,
} from '../../src/dados/consultas/conversa';
import { MAX_TEXTO } from '../../src/dominio/conversa';
import { useTema } from '../../src/temas/ThemeProvider';

export default function GrupoScreen() {
  const { tema } = useTema();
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
  const [aviso, setAviso] = useState<string | null>(null);
  // Lista invertida: a mais nova vem primeiro.
  const invertidas = useMemo(() => [...sala.mensagens].reverse(), [sala.mensagens]);

  const texto = { color: tema.cor.texto, fontFamily: tema.fonte.texto };
  const suave = { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto };

  async function enviar() {
    setAviso(null);
    const resultado = await sala.enviar(rascunho);
    if (resultado === 'ok') {
      setRascunho('');
    } else if (resultado === 'limite') {
      setAviso('Espere um pouco para mandar outra');
    } else if (resultado === 'offline') {
      setAviso('Sem conexão. A mensagem não foi enviada.');
    }
  }

  return (
    <SafeAreaView style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}>
      <KeyboardAvoidingView
        style={estilos.tela}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={estilos.topo}>
          <Botao
            titulo="Voltar"
            variante="fantasma"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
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
            <View style={estilos.blocoTitulo}>
              <Poster
                caminho={grupo.posterPath}
                largura={64}
                altura={96}
                textoAlternativo={`Capa de ${grupo.titulo}`}
              />
              <Text style={[estilos.nomeTitulo, texto]}>{grupo.titulo}</Text>
            </View>
          ) : null}
          {grupo ? (
            <Text style={suave}>
              {sala.conectado ? `${sala.presentes} na sala agora` : 'Reconectando…'} · As
              mensagens não ficam guardadas
            </Text>
          ) : isLoading ? null : (
            <Text style={suave}>Você não está neste grupo.</Text>
          )}
        </View>

        {grupo ? (
          <>
            <View style={estilos.pessoas}>
              <Text style={suave}>
                {membros.length} {membros.length === 1 ? 'pessoa' : 'pessoas'} no grupo
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={estilos.faixa}
              >
                {membros.map((m) => (
                  <View key={m.userId} style={estilos.pessoa}>
                    <AvatarUsuario nome={m.nome} avatarUrl={m.avatarUrl} tamanho={32} />
                    <Text numberOfLines={1} style={[estilos.nomePessoa, texto]}>
                      {m.nome}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            </View>
            <FlatList
              inverted
              data={invertidas}
              keyExtractor={(m) => m.id}
              contentContainerStyle={estilos.lista}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <View style={estilos.mensagem}>
                  <AvatarUsuario
                    nome={item.nome}
                    avatarUrl={item.avatarUrl}
                    tamanho={28}
                  />
                  <View style={estilos.corpo}>
                    <Text style={suave}>{item.nome}</Text>
                    <Text style={texto}>{item.texto}</Text>
                  </View>
                </View>
              )}
            />
            {aviso ? <Text style={[estilos.aviso, texto]}>{aviso}</Text> : null}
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
                titulo="Enviar"
                desabilitado={!sala.conectado}
                onPress={() => {
                  void enviar();
                }}
              />
            </View>
          </>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  topo: { paddingHorizontal: 16, paddingTop: 8, gap: 4, alignItems: 'flex-start' },
  titulo: { fontSize: 22 },
  blocoTitulo: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  nomeTitulo: { flexShrink: 1, fontSize: 16 },
  pessoas: { paddingHorizontal: 16, paddingTop: 8, gap: 6 },
  faixa: { gap: 12 },
  pessoa: { width: 56, alignItems: 'center', gap: 2 },
  nomePessoa: { fontSize: 12 },
  lista: { padding: 16, gap: 12 },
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
