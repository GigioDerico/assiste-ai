import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Botao } from '../src/componentes/Botao';
import { useAtualizarPerfil, usePerfil } from '../src/dados/consultas/perfil';
import {
  alternarGeneroFavorito,
  GENEROS_UNIFICADOS,
  MAX_GENEROS_FAVORITOS,
} from '../src/dominio/generos';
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
        <Text style={{ color: tema.cor.texto, fontFamily: tema.fonte.textoSemi }}>
          {`${marcados.length} de ${MAX_GENEROS_FAVORITOS}`}
        </Text>

        <View style={estilos.chips}>
          {GENEROS_UNIFICADOS.map((genero) => {
            const marcado = marcados.includes(genero.id);
            return (
              <Pressable
                key={genero.id}
                accessibilityRole="button"
                accessibilityLabel={genero.nome}
                accessibilityState={{ selected: marcado }}
                onPress={() => setEscolha(alternarGeneroFavorito(marcados, genero.id))}
                style={[
                  estilos.chip,
                  {
                    borderColor: marcado ? tema.cor.destaque : tema.cor.textoSuave,
                    backgroundColor: marcado ? tema.cor.destaque : tema.cor.superficie,
                  },
                ]}
              >
                <Text
                  style={{
                    color: marcado ? tema.cor.sobreDestaque : tema.cor.texto,
                    fontFamily: tema.fonte.textoSemi,
                  }}
                >
                  {genero.nome}
                </Text>
              </Pressable>
            );
          })}
        </View>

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
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
  },
});
