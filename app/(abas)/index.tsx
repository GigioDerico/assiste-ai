import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { useEstadoTitulosUsuario } from '../../src/dados/consultas/listas';
import {
  formatarSubtituloBusca,
  type FiltroBusca,
  type ItemBusca,
} from '../../src/dominio/busca';
import { resolverEstadoTitulo } from '../../src/dominio/listas';
import { useTema } from '../../src/temas/ThemeProvider';
import { useResponsivo } from '../../src/temas/useResponsivo';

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

function agruparEmLinhas<T>(itens: readonly T[], colunas: number): T[][] {
  const linhas: T[][] = [];
  for (let i = 0; i < itens.length; i += colunas) {
    linhas.push(itens.slice(i, i + colunas));
  }
  return linhas;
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

/** Tela 2 · Busca: campo com debounce, filtros de tipo, resultados em grade/pessoas e vistos por último (B1, B2, B4, B5). */
export default function BuscaScreen() {
  const { tema } = useTema();
  const { largura, ehDesktop, ehTelaLarga } = useResponsivo();
  const router = useRouter();
  const [termo, setTermo] = useState('');
  const [filtro, setFiltro] = useState<FiltroBusca>('all');
  const [buscaFocada, setBuscaFocada] = useState(false);

  const termoLimpo = termo.trim();
  const buscaQuery = useBusca(termo, filtro);
  const lancamentosQuery = useLancamentosSemana(filtro);
  const vistosQuery = useVistosPorUltimo();
  const estadoTitulos = useEstadoTitulosUsuario();

  const colunas = ehTelaLarga ? 5 : ehDesktop ? 4 : largura > 480 ? 3 : 2;
  const gapGrade = ehDesktop ? 20 : 12;
  const larguraCarrossel = ehDesktop ? 156 : 120;
  const alturaCarrossel = ehDesktop ? 234 : 180;

  const estiloTituloSecao = useMemo(
    () => [
      estilos.secaoTitulo,
      {
        fontSize: ehDesktop ? 16 : 15,
        color: tema.cor.textoSuave,
        fontFamily: tema.fonte.textoSemi,
      },
    ],
    [ehDesktop, tema],
  );

  function renderizarCartaoPessoa(item: ItemBusca) {
    const subtitulo = formatarSubtituloBusca(item);

    return (
      <Pressable
        key={`person-${item.id}`}
        accessibilityRole="button"
        accessibilityLabel={
          subtitulo ? `${item.title}. ${subtitulo}. Ver filmografia` : item.title
        }
        onPress={() => router.push(rotaParaItem(item))}
        style={({ pressed }) => [
          ehDesktop ? estilos.pessoaPressionavelDesktop : estilos.pessoaPressionavelMobile,
          pressed && estilos.cartaoPressionado,
        ]}
      >
        <Cartao style={estilos.pessoaCartao}>
          <Poster
            caminho={item.posterOrProfilePath}
            largura={72}
            altura={72}
            circular
            textoAlternativo={textoAlternativoItem(item)}
          />
          <View style={estilos.pessoaTexto}>
            <Text
              numberOfLines={2}
              style={[
                estilos.itemTitulo,
                {
                  color: tema.cor.texto,
                  fontFamily: tema.fonte.textoSemi,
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
                    fontVariant: ['tabular-nums'],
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
                  fontFamily: tema.fonte.textoSemi,
                },
              ]}
            >
              Ver filmografia
            </Text>
          </View>
        </Cartao>
      </Pressable>
    );
  }

  function renderizarGradePosteres(itens: ItemBusca[], chavePrefixo: string) {
    const linhas = agruparEmLinhas(itens, colunas);

    return (
      <View style={[estilos.grade, { gap: gapGrade }]}>
        {linhas.map((linha, indiceLinha) => {
          const espacosVazios = colunas - linha.length;

          return (
            <View
              key={`${chavePrefixo}-linha-${indiceLinha}`}
              style={[estilos.gradeLinha, { gap: gapGrade }]}
            >
              {linha.map((item) => {
                const subtitulo = formatarSubtituloBusca(item);
                const estadoUsuario = resolverEstadoTitulo(
                  item.kind,
                  item.id,
                  estadoTitulos.mapaEstados,
                );

                return (
                  <Pressable
                    key={`${chavePrefixo}-${item.kind}-${item.id}`}
                    accessibilityRole="button"
                    accessibilityLabel={
                      subtitulo ? `${item.title}. ${subtitulo}. Abrir página` : item.title
                    }
                    onPress={() => router.push(rotaParaItem(item))}
                    style={({ pressed }) => [
                      estilos.gradeItem,
                      pressed && estilos.cartaoPressionado,
                    ]}
                  >
                    <Poster
                      caminho={item.posterOrProfilePath}
                      largura={180}
                      altura={270}
                      preencher
                      textoAlternativo={textoAlternativoItem(item)}
                    />
                    <Text
                      numberOfLines={2}
                      style={[
                        estilos.gradeTitulo,
                        {
                          color: tema.cor.texto,
                          fontFamily: tema.fonte.textoNegrito,
                        },
                      ]}
                    >
                      {item.title}
                    </Text>
                    {subtitulo ? (
                      <Text
                        numberOfLines={2}
                        style={[
                          estilos.gradeSubtitulo,
                          {
                            color: tema.cor.textoSuave,
                            fontFamily: tema.fonte.texto,
                            fontVariant: ['tabular-nums'],
                          },
                        ]}
                      >
                        {subtitulo}
                      </Text>
                    ) : null}
                    {estadoUsuario ? (
                      <Text
                        numberOfLines={2}
                        style={[
                          estilos.gradeEstado,
                          {
                            color: tema.cor.destaqueTexto,
                            fontFamily: tema.fonte.textoSemi,
                            fontVariant: ['tabular-nums'],
                          },
                        ]}
                      >
                        {estadoUsuario}
                      </Text>
                    ) : null}
                  </Pressable>
                );
              })}

              {Array.from({ length: espacosVazios }, (_, indiceVazio) => (
                <View key={`vazio-${indiceVazio}`} style={estilos.gradeItem} />
              ))}
            </View>
          );
        })}
      </View>
    );
  }

  function renderizarCarrossel(tituloSecao: string, itens: ItemBusca[], chavePrefixo: string) {
    if (itens.length === 0) {
      return null;
    }

    return (
      <View style={estilos.blocoLancamentos}>
        <Text style={estiloTituloSecao}>{tituloSecao}</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            estilos.lancamentosLista,
            { gap: ehDesktop ? 16 : 12 },
          ]}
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
                  { width: larguraCarrossel },
                  pressed && estilos.cartaoPressionado,
                ]}
              >
                <Poster
                  caminho={item.posterOrProfilePath}
                  largura={larguraCarrossel}
                  altura={alturaCarrossel}
                  textoAlternativo={textoAlternativoItem(item)}
                />
                <Text
                  numberOfLines={2}
                  style={[
                    estilos.lancamentoTitulo,
                    {
                      color: tema.cor.texto,
                      fontFamily: tema.fonte.textoNegrito,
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
                      fontVariant: ['tabular-nums'],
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

  function renderizarVistosPorUltimo() {
    const itensVistos = vistosQuery.data ?? [];

    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={estilos.listaConteudo}
      >
        {renderizarLancamentosSemana()}

        <View style={estilos.blocoSecao}>
          <Text style={estiloTituloSecao}>Vistos por último</Text>

          {vistosQuery.isLoading ? (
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
          ) : itensVistos.length === 0 ? (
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
          ) : (
            renderizarGradePosteres(itensVistos, 'visto')
          )}
        </View>
      </ScrollView>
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

    const pessoas = resultados.filter((item) => item.kind === 'person');
    const titulos = resultados.filter((item) => item.kind !== 'person');

    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={estilos.listaConteudo}
      >
        {pessoas.length > 0 ? (
          <View style={estilos.blocoSecao}>
            <Text style={estiloTituloSecao}>Pessoas</Text>
            <View style={estilos.listaPessoas}>
              {pessoas.map((pessoa) => renderizarCartaoPessoa(pessoa))}
            </View>
          </View>
        ) : null}

        {titulos.length > 0 ? (
          <View style={estilos.blocoSecao}>
            <Text style={estiloTituloSecao}>Filmes e séries</Text>
            {renderizarGradePosteres(titulos, 'resultado')}
          </View>
        ) : null}
      </ScrollView>
    );
  }

  return (
    <SafeAreaView
      edges={['top']}
      style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
    >
      <View
        style={[
          estilos.container,
          {
            paddingHorizontal: ehDesktop ? 48 : 16,
            paddingTop: ehDesktop ? 36 : 20,
            gap: ehDesktop ? 24 : 16,
          },
        ]}
      >
        <Text
          style={[
            estilos.titulo,
            {
              fontSize: ehDesktop ? 40 : 30,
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
              minHeight: ehDesktop ? 58 : 52,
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
              style={[
                estilos.botaoLimpar,
                { backgroundColor: tema.cor.rebaixada },
              ]}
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
                    backgroundColor: ativo ? tema.cor.destaqueSuave : tema.cor.superficie,
                    borderColor: ativo ? 'transparent' : tema.cor.borda,
                  },
                ]}
              >
                <Text
                  style={[
                    estilos.chipTexto,
                    {
                      color: ativo ? tema.cor.sobreDestaqueSuave : tema.cor.texto,
                      fontFamily: tema.fonte.textoSemi,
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
    maxWidth: 1160,
    alignSelf: 'center',
  },
  titulo: {
    fontSize: 30,
  },
  campoBusca: {
    width: '100%',
    maxWidth: 760,
    borderWidth: 1,
    paddingLeft: 18,
    paddingRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  entradaBusca: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    fontSize: 16,
  },
  botaoLimpar: {
    width: 44,
    height: 44,
    borderRadius: 22,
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
    paddingHorizontal: 18,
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
  listaConteudo: {
    gap: 24,
    paddingBottom: 48,
  },
  blocoSecao: {
    gap: 14,
  },
  blocoLancamentos: {
    gap: 12,
  },
  lancamentosCarregando: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  lancamentosLista: {
    paddingRight: 4,
  },
  lancamentoCard: {
    minHeight: 44,
    gap: 8,
  },
  lancamentoTitulo: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 18,
  },
  lancamentoSubtitulo: {
    fontSize: 12,
  },
  secaoTitulo: {
    fontWeight: '600',
  },
  listaPessoas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  pessoaPressionavelDesktop: {
    minWidth: 320,
    maxWidth: 460,
    flexGrow: 1,
    minHeight: 44,
  },
  pessoaPressionavelMobile: {
    width: '100%',
    minHeight: 44,
  },
  pessoaCartao: {
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  pessoaTexto: {
    flex: 1,
    gap: 4,
  },
  grade: {
    width: '100%',
  },
  gradeLinha: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  gradeItem: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    gap: 8,
  },
  gradeTitulo: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  gradeSubtitulo: {
    fontSize: 13,
    lineHeight: 18,
  },
  gradeEstado: {
    fontSize: 13,
    lineHeight: 18,
  },
  cartaoPressionado: {
    opacity: 0.85,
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
