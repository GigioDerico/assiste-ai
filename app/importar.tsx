import React, { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Botao } from '../src/componentes/Botao';
import { ShellWeb } from '../src/componentes/ShellWeb';
import { Cartao } from '../src/componentes/Cartao';
import {
  useHistoricoImportacoes,
  useImportarImdb,
} from '../src/dados/consultas/importacao';
import { lerArquivo } from '../src/dados/lerArquivo';
import {
  lerCsvImdb,
  resumirPrevia,
  type TipoImportacao,
} from '../src/dominio/importacaoImdb';
import { useTema } from '../src/temas/ThemeProvider';

const TIPOS: { id: TipoImportacao; rotulo: string }[] = [
  { id: 'ratings', rotulo: 'Notas' },
  { id: 'watchlist', rotulo: 'Watchlist' },
  { id: 'list', rotulo: 'Lista' },
];
const DESTINOS = [
  { id: 'watchlist' as const, rotulo: 'Quero assistir' },
  { id: 'watched' as const, rotulo: 'Assistidos sem nota' },
];
const NOME_TIPO: Record<string, string> = {
  ratings: 'Notas',
  watchlist: 'Watchlist',
  list: 'Lista',
};

export default function ImportarScreen() {
  const { tema } = useTema();
  const router = useRouter();
  const imdb = useImportarImdb();
  const historico = useHistoricoImportacoes();
  const [tipo, setTipo] = useState<TipoImportacao>('ratings');
  const [destinoLista, setDestinoLista] = useState<'watched' | 'watchlist'>('watchlist');
  const [substituir, setSubstituir] = useState(false);
  const [arquivo, setArquivo] = useState<{ nome: string; texto: string } | null>(null);
  const [erroArquivo, setErroArquivo] = useState<string | null>(null);

  const texto = { color: tema.cor.texto, fontFamily: tema.fonte.texto };
  const suave = { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto };
  const lido = arquivo ? lerCsvImdb(arquivo.texto, tipo) : null;
  const previa = lido ? resumirPrevia(lido.linhas) : null;

  async function escolher() {
    setErroArquivo(null);
    try {
      const escolha = await DocumentPicker.getDocumentAsync({ type: '*/*' });
      const asset = escolha.canceled ? null : escolha.assets[0];
      if (asset) {
        setArquivo({ nome: asset.name, texto: await lerArquivo(asset) });
      }
    } catch {
      setErroArquivo('Não consegui ler esse arquivo.');
    }
  }

  function importar() {
    if (!arquivo || !lido) {
      return;
    }
    const destino =
      tipo === 'ratings' ? 'watched' : tipo === 'watchlist' ? 'watchlist' : destinoLista;
    void imdb.importar(
      {
        linhas: lido.linhas,
        tipo,
        destino,
        nomeArquivo: arquivo.nome,
        substituir: tipo === 'ratings' && substituir,
      },
      lido.erros.map(({ titulo, motivo }) => ({ titulo, motivo })),
    );
  }

  return (
    <ShellWeb abaAtiva="ajustes">
      <SafeAreaView style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}>
        <ScrollView contentContainerStyle={[estilos.conteudo, estilos.largura]}>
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
            Importar do IMDb
          </Text>
          <Text style={suave}>
            No site do IMDb, use Export nas suas notas, na Watchlist ou numa lista. Depois
            escolha o arquivo .csv aqui.
          </Text>

          <View style={estilos.linha}>
            {TIPOS.map((t) => (
              <Botao
                key={t.id}
                titulo={t.rotulo}
                variante={tipo === t.id ? 'primario' : 'secundario'}
                desabilitado={imdb.importando}
                onPress={() => setTipo(t.id)}
              />
            ))}
          </View>
          <Botao
            titulo="Escolher arquivo"
            variante="secundario"
            desabilitado={imdb.importando}
            onPress={() => {
              void escolher();
            }}
          />
          {erroArquivo ? <Text style={texto}>{erroArquivo}</Text> : null}

          {arquivo ? (
            <Cartao style={estilos.cartao}>
              <Text style={suave}>{arquivo.nome}</Text>
              {!previa ? (
                <Text style={texto}>Não achei a coluna de id do IMDb neste arquivo</Text>
              ) : (
                <>
                  <Text style={texto}>{previa.titulos} filmes e séries</Text>
                  <Text style={texto}>{previa.episodios} episódios ignorados</Text>
                  {lido && lido.erros.length > 0 ? (
                    <Text style={texto}>{lido.erros.length} linhas com erro</Text>
                  ) : null}
                  {tipo === 'list' ? (
                    <View style={estilos.linha}>
                      {DESTINOS.map((d) => (
                        <Botao
                          key={d.id}
                          titulo={d.rotulo}
                          variante={destinoLista === d.id ? 'primario' : 'secundario'}
                          desabilitado={imdb.importando}
                          onPress={() => setDestinoLista(d.id)}
                        />
                      ))}
                    </View>
                  ) : null}
                  {tipo === 'ratings' ? (
                    <View style={estilos.opcao}>
                      <Text style={[estilos.rotuloOpcao, texto]}>
                        Trocar pelas notas do IMDb
                      </Text>
                      <Switch
                        accessibilityRole="switch"
                        accessibilityLabel="Trocar pelas notas do IMDb"
                        value={substituir}
                        onValueChange={setSubstituir}
                        trackColor={{ false: tema.cor.borda, true: tema.cor.destaque }}
                        thumbColor={tema.cor.superficie}
                      />
                    </View>
                  ) : null}
                  <Botao
                    titulo="Importar"
                    carregando={imdb.importando}
                    desabilitado={imdb.importando || previa.titulos === 0}
                    onPress={importar}
                  />
                </>
              )}
            </Cartao>
          ) : null}

          {imdb.importando && imdb.progresso ? (
            <View style={estilos.bloco}>
              <ActivityIndicator color={tema.cor.destaque} />
              <Text style={texto}>
                {imdb.progresso.feitos} de {imdb.progresso.total}
              </Text>
              <View style={[estilos.barra, { backgroundColor: tema.cor.borda }]}>
                <View
                  style={[
                    estilos.preenchimento,
                    {
                      backgroundColor: tema.cor.destaque,
                      width: `${(imdb.progresso.feitos / Math.max(1, imdb.progresso.total)) * 100}%`,
                    },
                  ]}
                />
              </View>
            </View>
          ) : null}

          {imdb.erro ? (
            <View style={estilos.bloco}>
              <Text style={texto}>{imdb.erro}</Text>
              {imdb.podeRetomar ? (
                <Botao
                  titulo="Tentar de novo"
                  variante="secundario"
                  onPress={() => {
                    void imdb.tentarDeNovo();
                  }}
                />
              ) : null}
            </View>
          ) : null}

          {imdb.resumo ? (
            <Cartao style={estilos.cartao}>
              <Text style={texto}>{imdb.resumo.importados} importados</Text>
              <Text style={texto}>{imdb.resumo.pulados} já no app ou pulados</Text>
              {imdb.resumo.episodios > 0 ? (
                <Text style={texto}>{imdb.resumo.episodios} episódios ignorados</Text>
              ) : null}
              {imdb.resumo.falhas.map((f, i) => (
                <Text key={`${f.titulo}-${i}`} style={suave}>
                  {f.titulo}: {f.motivo}
                </Text>
              ))}
            </Cartao>
          ) : null}

          {historico.data && historico.data.length > 0 ? (
            <View style={estilos.bloco}>
              <Text style={[estilos.rotuloOpcao, texto]}>Últimas importações</Text>
              {historico.data.map((h) => (
                <Text key={h.id} style={suave}>
                  {new Date(h.created_at).toLocaleDateString('pt-BR')} ·{' '}
                  {NOME_TIPO[h.kind] ?? h.kind} · {h.imported} de {h.total}
                  {h.status === 'done' ? '' : ' (incompleta)'}
                </Text>
              ))}
            </View>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </ShellWeb>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { padding: 16, gap: 12 },
  titulo: { fontSize: 26 },
  largura: { width: '100%', maxWidth: 760, alignSelf: 'center' },
  linha: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cartao: { gap: 8 },
  opcao: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  rotuloOpcao: { flex: 1 },
  bloco: { gap: 8 },
  barra: { height: 8, borderRadius: 4, overflow: 'hidden' },
  preenchimento: { height: 8 },
});
