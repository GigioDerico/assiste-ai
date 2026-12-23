import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Botao } from '../src/componentes/Botao';
import { Cartao } from '../src/componentes/Cartao';
import { useAcoesGrupo, useGrupos, type Grupo } from '../src/dados/consultas/conversa';
import { usePerfil } from '../src/dados/consultas/perfil';
import { useSession } from '../src/dados/sessao';
import { validarNomeGrupo } from '../src/dominio/conversa';
import { useTema } from '../src/temas/ThemeProvider';

export default function GruposScreen() {
  const { tema } = useTema();
  const router = useRouter();
  const { sessao } = useSession();
  const userId = sessao?.user?.id;
  const { ehDiretor } = usePerfil();
  const { grupos, isLoading, isError, refetch } = useGrupos();
  const acoes = useAcoesGrupo();
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );

  const texto = { color: tema.cor.texto, fontFamily: tema.fonte.texto };
  const suave = { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto };

  async function tentar(acao: () => Promise<void>) {
    setErro(null);
    setConfirmar(null);
    try {
      await acao();
    } catch {
      setErro('Não foi possível concluir agora.');
    }
  }

  function criar() {
    const motivo = validarNomeGrupo(nome);
    if (motivo) {
      setErro(motivo);
      return;
    }
    void tentar(async () => {
      await acoes.criar(nome.trim());
      setNome('');
    });
  }

  function apagarEmDoisPassos(g: Grupo, rotulo: 'Recusar' | 'Apagar') {
    const confirmando = confirmar === g.id;
    const acao = rotulo === 'Recusar' ? 'recusa' : 'exclusão';
    return (
      <Botao
        titulo={confirmando ? 'Confirmar' : rotulo}
        accessibilityLabel={
          confirmando ? `Confirmar ${acao} de ${g.nome}` : `${rotulo} ${g.nome}`
        }
        variante="fantasma"
        onPress={() => {
          if (confirmando) {
            void tentar(() => acoes.apagar(g.id));
          } else {
            setConfirmar(g.id);
          }
        }}
      />
    );
  }

  return (
    <SafeAreaView style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}>
      <ScrollView
        contentContainerStyle={estilos.conteudo}
        keyboardShouldPersistTaps="handled"
      >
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
          Grupos
        </Text>
        <Text style={suave}>
          Conversa ao vivo. Um grupo novo só abre depois que o Diretor aprova.
        </Text>

        <View style={estilos.linha}>
          <TextInput
            accessibilityLabel="Nome do grupo"
            placeholder="Nome do grupo"
            placeholderTextColor={tema.cor.textoSuave}
            value={nome}
            onChangeText={setNome}
            maxLength={60}
            style={[
              estilos.campo,
              texto,
              { borderColor: tema.cor.borda, backgroundColor: tema.cor.superficie },
            ]}
          />
          <Botao titulo="Criar grupo" onPress={criar} />
        </View>
        {erro ? <Text style={texto}>{erro}</Text> : null}

        {isLoading ? <ActivityIndicator color={tema.cor.destaque} /> : null}
        {isError ? (
          <Botao
            titulo="Tentar novamente"
            variante="secundario"
            onPress={() => {
              void refetch();
            }}
          />
        ) : null}
        {!isLoading && !isError && grupos.length === 0 ? (
          <Text style={suave}>Nenhum grupo ainda.</Text>
        ) : null}

        {grupos.map((g) => {
          const meu = g.criadoPor === userId;
          return (
            <Cartao key={g.id} style={estilos.cartao}>
              <Text style={[estilos.nome, texto]}>{g.nome}</Text>
              <Text style={suave}>
                {g.aprovado
                  ? `${g.membros} ${g.membros === 1 ? 'membro' : 'membros'}`
                  : `Aguardando aprovação · criado por ${g.criador}`}
              </Text>
              <View style={estilos.linha}>
                {!g.aprovado && ehDiretor ? (
                  <>
                    <Botao
                      titulo="Aprovar"
                      accessibilityLabel={`Aprovar ${g.nome}`}
                      onPress={() => {
                        void tentar(() => acoes.aprovar(g.id));
                      }}
                    />
                    {apagarEmDoisPassos(g, 'Recusar')}
                  </>
                ) : null}
                {g.aprovado && g.souMembro ? (
                  <Botao
                    titulo="Abrir"
                    accessibilityLabel={`Abrir ${g.nome}`}
                    onPress={() => router.push(`/grupo/${g.id}` as never)}
                  />
                ) : null}
                {g.aprovado && !g.souMembro ? (
                  <Botao
                    titulo="Entrar"
                    accessibilityLabel={`Entrar em ${g.nome}`}
                    onPress={() => {
                      void tentar(() => acoes.entrar(g.id));
                    }}
                  />
                ) : null}
                {g.aprovado && g.souMembro && !meu ? (
                  <Botao
                    titulo="Sair"
                    accessibilityLabel={`Sair de ${g.nome}`}
                    variante="fantasma"
                    onPress={() => {
                      void tentar(() => acoes.sair(g.id));
                    }}
                  />
                ) : null}
                {(g.aprovado && (meu || ehDiretor)) || (!g.aprovado && meu && !ehDiretor)
                  ? apagarEmDoisPassos(g, 'Apagar')
                  : null}
              </View>
            </Cartao>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { padding: 16, gap: 12 },
  titulo: { fontSize: 26 },
  linha: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  campo: {
    flexGrow: 1,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  cartao: { gap: 8 },
  nome: { fontSize: 17 },
});
