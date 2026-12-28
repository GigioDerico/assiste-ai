import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Botao } from '../src/componentes/Botao';
import { ChipsGeneros } from '../src/componentes/ChipsGeneros';
import { useAtualizarPerfil, usePerfil } from '../src/dados/consultas/perfil';
import { MAX_GENEROS_FAVORITOS } from '../src/dominio/generos';
import { useTema } from '../src/temas/ThemeProvider';

/** Escolha dos gêneros favoritos: no primeiro acesso ou pela Carteirinha. */
export default function GenerosScreen() {
  const { tema } = useTema();
  const router = useRouter();
  const perfil = usePerfil();
  const atualizarPerfil = useAtualizarPerfil();
  // `null` enquanto ninguém tocou: mostra o que já está salvo, mesmo se chegar depois.
  const [escolha, setEscolha] = useState<string[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const marcados = escolha ?? perfil.favoriteGenres;
  const primeiroAcesso = !perfil.genresPromptedAt;

  function voltar() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/perfil');
    }
  }

  async function gravar(favoriteGenres?: string[]) {
    setErro(null);
    try {
      await atualizarPerfil.mutateAsync({
        ...(favoriteGenres ? { favoriteGenres } : {}),
        genresPromptedAt: new Date().toISOString(),
      });
    } catch {
      setErro('Não foi possível salvar agora.');
      return;
    }
    if (primeiroAcesso) {
      router.replace('/');
    } else {
      voltar();
    }
  }

  return (
    <SafeAreaView style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}>
      <ScrollView contentContainerStyle={estilos.conteudo}>
        <Text
          style={[
            estilos.titulo,
            { color: tema.cor.texto, fontFamily: tema.fonte.titulo },
          ]}
        >
          Gêneros favoritos
        </Text>
        <Text style={{ color: tema.cor.textoSuave, fontFamily: tema.fonte.texto }}>
          Escolha até {MAX_GENEROS_FAVORITOS} para receber sugestões na Bilheteria.
        </Text>
        <ChipsGeneros marcados={marcados} aoMudar={setEscolha} />

        {erro ? (
          <Text style={{ color: tema.cor.destaqueTexto, fontFamily: tema.fonte.texto }}>
            {erro}
          </Text>
        ) : null}

        <Botao
          titulo="Salvar"
          desabilitado={marcados.length === 0}
          carregando={atualizarPerfil.isPending}
          onPress={() => {
            void gravar(marcados);
          }}
        />
        <Botao
          titulo={primeiroAcesso ? 'Pular' : 'Voltar'}
          variante="fantasma"
          desabilitado={atualizarPerfil.isPending}
          onPress={() => {
            if (primeiroAcesso) {
              void gravar();
            } else {
              voltar();
            }
          }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    padding: 20,
    gap: 12,
  },
  titulo: { fontSize: 26 },
});
