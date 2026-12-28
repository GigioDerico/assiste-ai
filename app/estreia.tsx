import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Botao } from '../src/componentes/Botao';
import { ChipsGeneros } from '../src/componentes/ChipsGeneros';
import { IconeTema } from '../src/componentes/Icones';
import { IngressoEstreia } from '../src/componentes/IngressoEstreia';
import { TituloFocavel } from '../src/componentes/TituloFocavel';
import { useAtualizarPerfil, usePerfil } from '../src/dados/consultas/perfil';
import { MAX_GENEROS_FAVORITOS, obterGenerosSelecionados } from '../src/dominio/generos';
import { LISTA_TEMAS } from '../src/temas/indice';
import { useTema } from '../src/temas/ThemeProvider';
import type { TemaId } from '../src/temas/tokens';
import { useResponsivo } from '../src/temas/useResponsivo';

const TEXTOS = {
  1: {
    titulo: 'Boas-vindas ao Assiste Aí',
    ajuda: 'Monte seu ingresso em 2 passos curtos. Pode pular quando quiser.',
  },
  2: {
    titulo: 'Do que você gosta?',
    ajuda: `Escolha até ${MAX_GENEROS_FAVORITOS} gêneros. Deles saem as sugestões da Bilheteria.`,
  },
} as const;

/** Sessão de estreia: nome, tema e gêneros no primeiro acesso. */
export default function EstreiaScreen() {
  const { tema, temaId, definirTema } = useTema();
  const { ehDesktop } = useResponsivo();
  const router = useRouter();
  const perfil = usePerfil();
  const atualizarPerfil = useAtualizarPerfil();
  const [passo, setPasso] = useState<1 | 2>(1);
  // `null` enquanto ninguém tocou: só o que mudou é gravado.
  const [nome, setNome] = useState<string | null>(null);
  const [temaEscolhido, setTemaEscolhido] = useState<TemaId | null>(null);
  const [generos, setGeneros] = useState<string[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  if (!perfil.carregado) {
    return (
      <View style={[estilos.carregando, { backgroundColor: tema.cor.fundo }]}>
        <ActivityIndicator color={tema.cor.destaque} />
      </View>
    );
  }

  const nomeAtual = nome ?? perfil.displayName ?? '';
  const generosAtuais = generos ?? perfil.favoriteGenres;
  const ocupado = atualizarPerfil.isPending;

  async function gravar(
    dados: Parameters<typeof atualizarPerfil.mutateAsync>[0],
  ): Promise<boolean> {
    setErro(null);
    try {
      await atualizarPerfil.mutateAsync(dados);
      return true;
    } catch {
      setErro('Não foi possível salvar agora.');
      return false;
    }
  }

  async function continuar() {
    const dados = {
      ...(nome !== null ? { displayName: nome } : {}),
      ...(temaEscolhido ? { theme: temaEscolhido } : {}),
    };
    if (Object.keys(dados).length === 0 || (await gravar(dados))) {
      setPasso(2);
    }
  }

  /** Os dois campos juntos: sem o dos gêneros, a guarda mandaria para /generos. */
  async function encerrar(dados: { theme?: TemaId; favoriteGenres?: string[] }) {
    const agora = new Date().toISOString();
    if (
      await gravar({ ...dados, genresPromptedAt: agora, onboardingFinishedAt: agora })
    ) {
      router.replace('/');
    }
  }

  function pular() {
    void encerrar(passo === 1 && temaEscolhido ? { theme: temaEscolhido } : {});
  }

  const suave = { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto };
  const semi = { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi };
  const ingresso = (
    <IngressoEstreia
      nome={nomeAtual.trim()}
      papel={perfil.ehDiretor ? 'Diretor' : 'Crítico'}
      generos={
        obterGenerosSelecionados(generosAtuais)
          .map((genero) => genero.nome)
          .join(', ') || 'A escolher'
      }
      passo={passo}
      compacto={!ehDesktop}
      corAtras={ehDesktop ? tema.cor.destaque : tema.cor.fundo}
    />
  );

  return (
    <SafeAreaView style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}>
      {ehDesktop ? (
        <View style={[estilos.painel, { backgroundColor: tema.cor.destaque }]}>
          {ingresso}
        </View>
      ) : null}

      <View style={estilos.lado}>
        <View style={[estilos.barra, ehDesktop && estilos.larguraDesktop]}>
          <Text style={suave}>{`Passo ${passo} de 2`}</Text>
          <Botao
            titulo="Pular"
            variante="fantasma"
            desabilitado={ocupado}
            onPress={pular}
          />
        </View>

        <ScrollView
          key={passo}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[estilos.conteudo, ehDesktop && estilos.larguraDesktop]}
        >
          {!ehDesktop && passo === 1 ? ingresso : null}
          <View style={estilos.bloco}>
            <TituloFocavel chave={passo}>
              <Text
                style={{
                  fontSize: ehDesktop ? 40 : 28,
                  color: tema.cor.texto,
                  fontFamily: tema.fonte.titulo,
                  fontWeight: tema.fonte.tituloPeso,
                  textTransform: tema.fonte.tituloTransform,
                  letterSpacing: tema.fonte.tituloEspacamento,
                }}
              >
                {TEXTOS[passo].titulo}
              </Text>
            </TituloFocavel>
            <Text style={[estilos.ajuda, suave]}>{TEXTOS[passo].ajuda}</Text>
          </View>

          {passo === 1 ? (
            <>
              <View style={estilos.bloco}>
                <Text style={semi}>Como você quer ser chamado</Text>
                <TextInput
                  accessibilityLabel="Como você quer ser chamado"
                  value={nomeAtual}
                  onChangeText={setNome}
                  placeholder="Seu nome"
                  placeholderTextColor={tema.cor.textoSuave}
                  maxLength={80}
                  style={[
                    estilos.campo,
                    {
                      backgroundColor: tema.cor.superficie,
                      borderColor: tema.cor.textoSuave,
                      borderRadius: tema.raio.pequeno,
                      color: tema.cor.texto,
                      fontFamily: tema.fonte.texto,
                    },
                  ]}
                />
                <Text style={[estilos.dica, suave]}>
                  {nomeAtual.trim()
                    ? 'É o nome que a turma vê nos seus selos e nos grupos.'
                    : 'Se deixar em branco, você aparece como Cinéfilo.'}
                </Text>
              </View>

              <View style={estilos.bloco}>
                <Text style={semi}>Escolha a cara do app</Text>
                <View style={estilos.temas}>
                  {LISTA_TEMAS.map((opcao) => {
                    const emUso = opcao.id === temaId;
                    return (
                      <Pressable
                        key={opcao.id}
                        accessibilityRole="button"
                        accessibilityLabel={`Tema ${opcao.rotulo}`}
                        accessibilityState={{ selected: emUso }}
                        onPress={() => {
                          setTemaEscolhido(opcao.id);
                          void definirTema(opcao.id);
                        }}
                        style={[
                          estilos.tema,
                          {
                            backgroundColor: tema.cor.superficie,
                            borderColor: emUso ? tema.cor.destaqueTexto : tema.cor.borda,
                            borderRadius: tema.raio.pequeno,
                          },
                        ]}
                      >
                        <View
                          style={[
                            estilos.amostra,
                            {
                              backgroundColor: opcao.cor.fundo,
                              borderColor: tema.cor.borda,
                            },
                          ]}
                        >
                          <IconeTema temaId={opcao.id} cor={opcao.cor.destaqueTexto} />
                        </View>
                        <View style={estilos.textoTema}>
                          <Text style={semi}>{opcao.rotulo}</Text>
                          {emUso ? (
                            <Text
                              style={[
                                estilos.dica,
                                {
                                  color: tema.cor.destaqueTexto,
                                  fontFamily: tema.fonte.textoSemi,
                                },
                              ]}
                            >
                              Em uso
                            </Text>
                          ) : null}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </>
          ) : (
            <ChipsGeneros marcados={generosAtuais} aoMudar={setGeneros} />
          )}
        </ScrollView>

        <View
          style={[
            estilos.rodape,
            { borderColor: tema.cor.borda },
            ehDesktop && [estilos.larguraDesktop, estilos.rodapeDesktop],
          ]}
        >
          {erro ? (
            <Text
              accessibilityRole="alert"
              style={{ color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoSemi }}
            >
              {erro}
            </Text>
          ) : null}
          <View style={estilos.acoes}>
            {passo === 2 ? (
              <Botao
                titulo="Voltar"
                variante="fantasma"
                desabilitado={ocupado}
                onPress={() => setPasso(1)}
              />
            ) : null}
            <View style={!ehDesktop && estilos.acaoPrincipal}>
              <Botao
                titulo={passo === 1 ? 'Continuar' : 'Entrar no app'}
                carregando={ocupado}
                onPress={() => {
                  void (passo === 1
                    ? continuar()
                    : encerrar(generos ? { favoriteGenres: generos } : {}));
                }}
              />
            </View>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, flexDirection: 'row' },
  carregando: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  painel: { width: 400, paddingHorizontal: 36, paddingTop: 64 },
  lado: { flex: 1, minWidth: 0 },
  larguraDesktop: {
    width: '100%',
    maxWidth: 728,
    alignSelf: 'center',
    paddingHorizontal: 24,
  },
  barra: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 20,
    paddingRight: 4,
    paddingVertical: 8,
  },
  conteudo: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, gap: 24 },
  bloco: { gap: 8 },
  ajuda: { fontSize: 16, lineHeight: 23 },
  dica: { fontSize: 14 },
  campo: { minHeight: 52, borderWidth: 1, paddingHorizontal: 16, fontSize: 17 },
  temas: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tema: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderWidth: 2,
  },
  amostra: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoTema: { flex: 1, minWidth: 0 },
  rodape: { borderTopWidth: 1, paddingHorizontal: 20, paddingVertical: 14, gap: 10 },
  rodapeDesktop: { borderTopWidth: 0, paddingBottom: 40 },
  acoes: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  acaoPrincipal: { flex: 1 },
});
