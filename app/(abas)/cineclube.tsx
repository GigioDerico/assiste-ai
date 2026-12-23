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

import { Botao } from '../../src/componentes/Botao';
import { NaSalaAgora } from '../../src/componentes/NaSalaAgora';
import { Cartao } from '../../src/componentes/Cartao';
import { Poster } from '../../src/componentes/Poster';
import { useBusca } from '../../src/dados/consultas/busca';
import { useAcoesGrupo, useGrupos, type Grupo } from '../../src/dados/consultas/conversa';
import { usePerfil } from '../../src/dados/consultas/perfil';
import { useSession } from '../../src/dados/sessao';
import { tempoRelativo } from '../../src/dominio/assistindo';
import { separarGrupos, validarNomeGrupo } from '../../src/dominio/conversa';
import { useTema } from '../../src/temas/ThemeProvider';
import { useResponsivo } from '../../src/temas/useResponsivo';

interface TituloEscolhido {
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  titulo: string;
}

export default function CineclubeScreen() {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();
  const router = useRouter();
  const { sessao } = useSession();
  const userId = sessao?.user?.id;
  const { ehDiretor } = usePerfil();
  const { grupos, atualizadoEm, isLoading, isError, refetch } = useGrupos();
  const acoes = useAcoesGrupo();
  const [nome, setNome] = useState('');
  const [termo, setTermo] = useState('');
  const [escolhido, setEscolhido] = useState<TituloEscolhido | null>(null);
  const busca = useBusca(termo, 'all');
  const sugestoes = escolhido
    ? []
    : (busca.data ?? []).filter((i) => i.kind !== 'person').slice(0, 5);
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
    const motivo = escolhido
      ? validarNomeGrupo(nome)
      : 'Escolha o filme ou a série do grupo.';
    if (motivo || !escolhido) {
      setErro(motivo);
      return;
    }
    void tentar(async () => {
      await acoes.criar({
        nome: nome.trim(),
        mediaType: escolhido.mediaType,
        tmdbId: escolhido.tmdbId,
      });
      setNome('');
      setTermo('');
      setEscolhido(null);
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

  const { pendentes, meus, explorar } = separarGrupos(grupos, userId, ehDiretor);
  const titulo = {
    color: tema.cor.texto,
    fontFamily: tema.fonte.titulo,
    fontWeight: tema.fonte.tituloPeso,
    textTransform: tema.fonte.tituloTransform,
    letterSpacing: tema.fonte.tituloEspacamento,
  };

  function cartaoDoGrupo(g: Grupo) {
    const meu = g.criadoPor === userId;
    return (
      <Cartao key={g.id} style={[estilos.cartao, ehDesktop && estilos.cartaoGrade]}>
        <View style={estilos.cabecalho}>
          {g.titulo ? (
            <Poster
              caminho={g.posterPath}
              largura={ehDesktop ? 80 : 56}
              altura={ehDesktop ? 120 : 84}
              textoAlternativo={`Capa de ${g.titulo}`}
            />
          ) : null}
          <View style={estilos.dados}>
            <Text style={[estilos.nome, texto]}>{g.nome}</Text>
            {g.titulo ? <Text style={texto}>{g.titulo}</Text> : null}
            <Text style={suave}>
              {g.aprovado
                ? `${g.membros} ${g.membros === 1 ? 'membro' : 'membros'}`
                : `Aguardando aprovação · criado por ${g.criador}`}
            </Text>
            {g.ultimaTexto && g.ultimaEm ? (
              <Text style={suave} numberOfLines={2}>
                {g.ultimaAutor}: {g.ultimaTexto} ·{' '}
                {tempoRelativo(g.ultimaEm, new Date(atualizadoEm))}
              </Text>
            ) : null}
          </View>
        </View>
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
  }

  function secao(nomeDaSecao: string, lista: Grupo[], vazio?: string) {
    if (lista.length === 0 && !vazio) {
      return null;
    }
    return (
      <View style={estilos.secao}>
        <Text style={[estilos.subtitulo, titulo]}>{nomeDaSecao}</Text>
        {lista.length === 0 ? <Text style={suave}>{vazio}</Text> : null}
        <View style={ehDesktop ? estilos.grade : estilos.pilha}>
          {lista.map(cartaoDoGrupo)}
        </View>
      </View>
    );
  }

  const formulario = (
    <Cartao style={[estilos.cartao, ehDesktop && estilos.colunaForm]}>
      <Text style={[estilos.nome, texto]}>Novo grupo</Text>
      {escolhido ? (
        <View style={estilos.linha}>
          <Text style={[estilos.escolhido, texto]}>{escolhido.titulo}</Text>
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
          placeholder="Filme ou série do grupo"
          placeholderTextColor={tema.cor.textoSuave}
          value={termo}
          onChangeText={setTermo}
          style={[
            estilos.campoTitulo,
            texto,
            { borderColor: tema.cor.borda, backgroundColor: tema.cor.superficie },
          ]}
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
              titulo: item.title,
            })
          }
        />
      ))}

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
    </Cartao>
  );

  const listas = (
    <View style={[estilos.lista, ehDesktop && estilos.colunaLista]}>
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
      {isLoading || isError ? null : (
        <>
          {secao('Pendentes de aprovação', pendentes)}
          {secao('Meus grupos', meus, 'Você ainda não está em nenhum grupo.')}
          {secao('Explorar grupos', explorar)}
        </>
      )}
    </View>
  );

  return (
    <SafeAreaView style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}>
      <ScrollView
        contentContainerStyle={[estilos.conteudo, ehDesktop && estilos.conteudoDesktop]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[estilos.titulo, titulo]}>Cineclube</Text>
        <Text style={suave}>
          Quem está assistindo e os grupos de conversa. Um grupo novo só abre depois que o
          Diretor aprova.
        </Text>
        <NaSalaAgora />
        {ehDesktop ? (
          <View style={estilos.colunas}>
            {formulario}
            {listas}
          </View>
        ) : (
          <View style={estilos.pilha}>
            {listas}
            {formulario}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { padding: 16, gap: 12 },
  titulo: { fontSize: 26 },
  conteudoDesktop: { width: '100%', maxWidth: 1160, alignSelf: 'center', padding: 32 },
  colunas: { flexDirection: 'row', alignItems: 'flex-start', gap: 24 },
  pilha: { gap: 12 },
  colunaForm: { width: 340 },
  lista: { gap: 12 },
  colunaLista: { flex: 1 },
  secao: { gap: 8 },
  subtitulo: { fontSize: 20 },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  cartaoGrade: { width: 340 },
  linha: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  campo: {
    flexGrow: 1,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  campoTitulo: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  escolhido: { flex: 1, fontSize: 16 },
  cartao: { gap: 8 },
  cabecalho: { flexDirection: 'row', gap: 12 },
  dados: { flex: 1, gap: 4 },
  nome: { fontSize: 17 },
});
