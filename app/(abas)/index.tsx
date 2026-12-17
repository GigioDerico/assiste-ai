import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextStyle,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { Botao } from '../../src/componentes/Botao';
import { Cartao } from '../../src/componentes/Cartao';
import { Poster } from '../../src/componentes/Poster';
import {
  useBusca,
  useLancamentosSemana,
  useVistosPorUltimo,
} from '../../src/dados/consultas/busca';
import {
  formatarSubtituloBusca,
  type FiltroBusca,
  type ItemBusca,
} from '../../src/dominio/busca';
import { useTema } from '../../src/temas/ThemeProvider';

const FILTROS: ReadonlyArray<{ id: FiltroBusca; rotulo: string }> = [
  { id: 'all', rotulo: 'Tudo' },
  { id: 'movie', rotulo: 'Filmes' },
  { id: 'tv', rotulo: 'Séries' },
  { id: 'person', rotulo: 'Pessoas' },
];

function rotaParaItem(item: ItemBusca): string {
  switch (item.kind) {
    case 'movie':
      return `/titulo/filme/${item.id}`;
    case 'tv':
      return `/titulo/serie/${item.id}`;
    case 'person':
      return `/pessoa/${item.id}`;
  }
}

function textoAlternativoItem(item: ItemBusca): string {
  return item.kind === 'person' ? `Foto de ${item.title}` : `Capa de ${item.title}`;
}

function dicaAcaoItem(item: ItemBusca): string {
  return item.kind === 'person' ? 'Ver filmografia' : 'Abrir página';
}

function IconeLupa({ cor }: { cor: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Circle cx={11} cy={11} r={7} stroke={cor} strokeWidth={2} />
      <Path d="m20 20-3.5-3.5" stroke={cor} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

function IconeLimpar({ cor }: { cor: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 6l12 12M18 6 6 18"
        stroke={cor}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** Tela 2 · Busca: campo com debounce, filtros de tipo, resultados e vistos por último (B1, B2, B4, B5). */
export default function BuscaScreen() {
  const { tema } = useTema();
  const router = useRouter();
  const [termo, setTermo] = useState('');
  const [filtro, setFiltro] = useState<FiltroBusca>('all');
  const [buscaFocada, setBuscaFocada] = useState(false);

  const termoLimpo = termo.trim();
  const buscaQuery = useBusca(termo, filtro);
  const lancamentosQuery = useLancamentosSemana(filtro);
  const vistosQuery = useVistosPorUltimo();

  const renderizarItem = useCallback(
    ({ item }: { item: ItemBusca }) => {
      const subtitulo = formatarSubtituloBusca(item);
      const acao = dicaAcaoItem(item);
      const ehPessoa = item.kind === 'person';

      return (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={subtitulo ? `${item.title}. ${subtitulo}. ${acao}` : item.title}
          onPress={() => router.push(rotaParaItem(item))}
          style={({ pressed }) => [
            estilos.cartaoPressionavel,
            pressed && estilos.cartaoPressionado,
          ]}
        >
          <Cartao style={estilos.cartao}>
            <Poster
              caminho={item.posterOrProfilePath}
              largura={52}
              altura={ehPessoa ? 52 : 78}
              circular={ehPessoa}
              textoAlternativo={textoAlternativoItem(item)}
            />
            <View style={estilos.cartaoTexto}>
              <Text
                numberOfLines={2}
                style={[
                  estilos.itemTitulo,
                  {
                    color: tema.cor.texto,
                    fontFamily: tema.fonte.texto,
                  },
                ]}
              >
                {item.title}
              </Text>
              {subtitulo ? (
                <Text
                  numberOfLines={2}
                  style={[
                    estilos.itemSubtitulo,
                    {
                      color: tema.cor.textoSuave,
                      fontFamily: tema.fonte.texto,
                    },
                  ]}
                >
                  {subtitulo}
                </Text>
              ) : null}
              <Text
                style={[
                  estilos.itemAcao,
                  {
                    color: tema.cor.destaqueTexto,
                    fontFamily: tema.fonte.texto,
                  },
                ]}
              >
                {acao}
              </Text>
            </View>
          </Cartao>
        </Pressable>
      );
    },
    [router, tema],
  );

  function renderizarCarrossel(tituloSecao: string, itens: ItemBusca[], chavePrefixo: string) {
    if (itens.length === 0) {
      return null;
    }

    return (
      <View style={estilos.blocoLancamentos}>
        <Text
          style={[
            estilos.secaoTitulo,
            {
              color: tema.cor.textoSuave,
              fontFamily: tema.fonte.texto,
            },
          ]}
        >
          {tituloSecao}
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={estilos.lancamentosLista}
        >
          {itens.map((item) => {
            const tipoRotulo = item.kind === 'tv' ? 'Série' : 'Filme';
            const subtituloCurto = item.year ? `${tipoRotulo} · ${item.year}` : tipoRotulo;

            return (
              <Pressable
                key={`${chavePrefixo}-${item.kind}-${item.id}`}
                accessibilityRole="button"
                accessibilityLabel={`${item.title}. ${subtituloCurto}`}
                onPress={() => router.push(rotaParaItem(item))}
                style={({ pressed }) => [
                  estilos.lancamentoCard,
                  pressed && estilos.cartaoPressionado,
                ]}
              >
                <Poster
                  caminho={item.posterOrProfilePath}
                  largura={112}
                  altura={168}
                  textoAlternativo={textoAlternativoItem(item)}
                />
                <Text
                  numberOfLines={2}
                  style={[
                    estilos.lancamentoTitulo,
                    {
                      color: tema.cor.texto,
                      fontFamily: tema.fonte.texto,
                    },
                  ]}
                >
                  {item.title}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[
                    estilos.lancamentoSubtitulo,
                    {
                      color: tema.cor.textoSuave,
                      fontFamily: tema.fonte.texto,
                    },
                  ]}
                >
                  {subtituloCurto}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    );
  }

  function renderizarLancamentosSemana() {
    if (lancamentosQuery.isLoading) {
      return (
        <View style={estilos.lancamentosCarregando}>
          <ActivityIndicator size="small" color={tema.cor.destaque} />
          <Text
            style={[
              estilos.mensagemSuave,
              {
                color: tema.cor.textoSuave,
                fontFamily: tema.fonte.texto,
              },
            ]}
          >
            Carregando destaques da semana...
          </Text>
        </View>
      );
    }

    const destaques = lancamentosQuery.data;
    if (!destaques) {
      return null;
    }

    return (
      <>
        {renderizarCarrossel('Lançamentos de filmes', destaques.filmes, 'filmes')}
        {renderizarCarrossel('Lançamentos de séries', destaques.series, 'series')}
        {renderizarCarrossel(
          'Mais bem avaliados da semana',
          destaques.maisBemAvaliados,
          'top-semana',
        )}
      </>
    );
  }

  function renderizarCabecalhoInicial() {
    return (
      <View style={estilos.cabecalhoInicial}>
        {renderizarLancamentosSemana()}
        <Text
          style={[
            estilos.secaoTitulo,
            {
              color: tema.cor.textoSuave,
              fontFamily: tema.fonte.texto,
            },
          ]}
        >
          Vistos por último
        </Text>
      </View>
    );
  }

  function renderizarVistosPorUltimo() {
    const itensVistos = vistosQuery.data ?? [];

    return (
      <FlatList
        data={itensVistos}
        keyExtractor={(item) => `${item.kind}-${item.id}`}
        renderItem={renderizarItem}
        ListHeaderComponent={renderizarCabecalhoInicial}
        ListEmptyComponent={
          vistosQuery.isLoading ? (
            <View style={estilos.estadoCentral}>
              <ActivityIndicator size="small" color={tema.cor.destaque} />
              <Text
                style={[
                  estilos.mensagemSuave,
                  {
                    color: tema.cor.textoSuave,
                    fontFamily: tema.fonte.texto,
                  },
                ]}
              >
                Carregando histórico...
              </Text>
            </View>
          ) : vistosQuery.isError ? (
            <View style={estilos.estadoCentral}>
              <Text
                style={[
                  estilos.mensagemSuave,
                  {
                    color: tema.cor.textoSuave,
                    fontFamily: tema.fonte.texto,
                  },
                ]}
              >
                Não foi possível carregar os vistos por último.
              </Text>
              <Botao
                titulo="Tentar novamente"
                variante="secundario"
                onPress={() => {
                  void vistosQuery.refetch();
                }}
              />
            </View>
          ) : (
            <Text
              style={[
                estilos.mensagemSuave,
                {
                  color: tema.cor.textoSuave,
                  fontFamily: tema.fonte.texto,
                },
              ]}
            >
              Os títulos que você abrir aparecerão aqui.
            </Text>
          )
        }
        contentContainerStyle={estilos.listaConteudo}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />
    );
  }

  function renderizarCorpo() {
    if (termoLimpo.length === 0) {
      return renderizarVistosPorUltimo();
    }

    if (termoLimpo.length === 1) {
      return (
        <View style={estilos.estadoCentral}>
          <Text
            style={[
              estilos.mensagemSuave,
              {
                color: tema.cor.textoSuave,
                fontFamily: tema.fonte.texto,
              },
            ]}
          >
            Digite ao menos 2 letras para buscar.
          </Text>
        </View>
      );
    }

    if (buscaQuery.isError) {
      return (
        <View style={estilos.estadoCentral}>
          <Text
            style={[
              estilos.mensagemErro,
              {
                color: tema.cor.texto,
                fontFamily: tema.fonte.texto,
              },
            ]}
          >
            Não foi possível buscar agora
          </Text>
          <Botao
            titulo="Tentar novamente"
            onPress={() => {
              void buscaQuery.refetch();
            }}
          />
        </View>
      );
    }

    if (buscaQuery.isLoading || buscaQuery.isPending) {
      return (
        <View style={estilos.estadoCentral}>
          <ActivityIndicator size="small" color={tema.cor.destaque} />
          <Text
            style={[
              estilos.mensagemSuave,
              {
                color: tema.cor.textoSuave,
                fontFamily: tema.fonte.texto,
              },
            ]}
          >
            Buscando...
          </Text>
        </View>
      );
    }

    const resultados = buscaQuery.data ?? [];

    if (resultados.length === 0) {
      return (
        <View style={estilos.estadoCentral}>
          <Text
            style={[
              estilos.mensagemSuave,
              {
                color: tema.cor.textoSuave,
                fontFamily: tema.fonte.texto,
              },
            ]}
          >
            Nenhum resultado encontrado
          </Text>
        </View>
      );
    }

    return (
      <FlatList
        data={resultados}
        keyExtractor={(item) => `${item.kind}-${item.id}`}
        renderItem={renderizarItem}
        contentContainerStyle={estilos.listaConteudo}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />
    );
  }

  return (
    <SafeAreaView
      edges={['top']}
      style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
    >
      <View style={estilos.container}>
        <Text
          style={[
            estilos.titulo,
            {
              color: tema.cor.texto,
              fontFamily: tema.fonte.titulo,
              fontWeight: tema.fonte.tituloPeso,
              textTransform: tema.fonte.tituloTransform,
              letterSpacing: tema.fonte.tituloEspacamento,
            },
          ]}
        >
          Buscar
        </Text>

        <View
          testID="campo-busca"
          style={[
            estilos.campoBusca,
            {
              backgroundColor: tema.cor.superficie,
              borderColor: buscaFocada ? tema.cor.destaque : tema.cor.borda,
              borderWidth: buscaFocada ? 2 : 1,
              borderRadius: tema.raio.botao,
            },
          ]}
        >
          <IconeLupa cor={buscaFocada ? tema.cor.destaqueTexto : tema.cor.textoSuave} />
          <TextInput
            value={termo}
            onChangeText={setTermo}
            onFocus={() => setBuscaFocada(true)}
            onBlur={() => setBuscaFocada(false)}
            placeholder="Filmes, séries e pessoas"
            placeholderTextColor={tema.cor.textoSuave}
            accessibilityLabel="Buscar filmes, séries e pessoas"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            style={[
              estilos.entradaBusca,
              Platform.OS === 'web'
                ? ({ outlineWidth: 0, outlineStyle: 'none' } as unknown as TextStyle)
                : undefined,
              {
                color: tema.cor.texto,
                fontFamily: tema.fonte.texto,
              },
            ]}
          />
          {termo.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Limpar busca"
              onPress={() => setTermo('')}
              style={estilos.botaoLimpar}
            >
              <IconeLimpar cor={tema.cor.textoSuave} />
            </Pressable>
          ) : null}
        </View>

        <View style={estilos.filtros}>
          {FILTROS.map((opcao) => {
            const ativo = filtro === opcao.id;

            return (
              <Pressable
                key={opcao.id}
                accessibilityRole="button"
                accessibilityState={{ selected: ativo }}
                onPress={() => setFiltro(opcao.id)}
                style={[
                  estilos.chip,
                  {
                    borderRadius: tema.raio.botao,
                    backgroundColor: ativo ? tema.cor.destaque : tema.cor.superficie,
                    borderColor: ativo ? tema.cor.destaque : tema.cor.borda,
                  },
                ]}
              >
                <Text
                  style={[
                    estilos.chipTexto,
                    {
                      color: ativo ? tema.cor.sobreDestaque : tema.cor.texto,
                      fontFamily: tema.fonte.texto,
                    },
                  ]}
                >
                  {opcao.rotulo}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={estilos.corpo}>{renderizarCorpo()}</View>
      </View>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: {
    flex: 1,
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    gap: 16,
  },
  titulo: {
    fontSize: 30,
  },
  campoBusca: {
    minHeight: 52,
    borderWidth: 1,
    paddingLeft: 16,
    paddingRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  entradaBusca: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    fontSize: 16,
  },
  botaoLimpar: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filtros: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipTexto: {
    fontSize: 15,
    fontWeight: '600',
  },
  corpo: {
    flex: 1,
  },
  secao: {
    flex: 1,
    gap: 12,
  },
  cabecalhoInicial: {
    gap: 14,
    marginBottom: 4,
  },
  blocoLancamentos: {
    gap: 10,
  },
  lancamentosCarregando: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  lancamentosLista: {
    gap: 12,
    paddingRight: 4,
  },
  lancamentoCard: {
    width: 112,
    minHeight: 44,
    gap: 6,
  },
  lancamentoTitulo: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 18,
  },
  lancamentoSubtitulo: {
    fontSize: 12,
  },
  secaoTitulo: {
    fontSize: 15,
    fontWeight: '600',
  },
  listaConteudo: {
    gap: 10,
    paddingBottom: 24,
  },
  cartaoPressionavel: {
    minHeight: 44,
  },
  cartaoPressionado: {
    opacity: 0.85,
  },
  cartao: {
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  cartaoTexto: {
    flex: 1,
    gap: 4,
  },
  itemTitulo: {
    fontSize: 16,
    fontWeight: '600',
  },
  itemSubtitulo: {
    fontSize: 14,
  },
  itemAcao: {
    fontSize: 13,
    fontWeight: '600',
  },
  estadoCentral: {
    paddingVertical: 24,
    alignItems: 'center',
    gap: 12,
  },
  mensagemSuave: {
    fontSize: 15,
    textAlign: 'center',
  },
  mensagemErro: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});
