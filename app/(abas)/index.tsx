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
  type ViewStyle,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { Botao } from '../../src/componentes/Botao';
import { CardPoster } from '../../src/componentes/CardPoster';
import {
  FaixaEmCartaz,
  MOSTRAR_FAIXA_EM_CARTAZ,
} from '../../src/componentes/FaixaEmCartaz';
import { IconeOlho } from '../../src/componentes/Icones';
import { ModalClassificarRapido } from '../../src/componentes/ModalClassificarRapido';
import { PicoteVertical } from '../../src/componentes/Picote';
import { Poster } from '../../src/componentes/Poster';
import { useAcoesCardTitulo } from '../../src/dados/consultas/acoesCard';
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
import { resolverEstadoTitulo } from '../../src/dominio/listas';
import { estiloHoverCardWeb, estiloSombraWeb } from '../../src/temas/estiloWeb';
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
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 6l12 12M18 6 6 18"
        stroke={cor}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function CartaoPessoaItem({
  item,
  ehDesktop,
  onPress,
}: {
  item: ItemBusca;
  ehDesktop: boolean;
  onPress: () => void;
}) {
  const { tema } = useTema();
  const [emHover, setEmHover] = useState(false);
  const subtitulo = formatarSubtituloBusca(item);
  const tamanhoFoto = ehDesktop ? 72 : 52;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        subtitulo ? `${item.title}. ${subtitulo}. Ver filmografia` : item.title
      }
      onPress={onPress}
      onHoverIn={() => setEmHover(true)}
      onHoverOut={() => setEmHover(false)}
      style={({ pressed }) => [
        ehDesktop ? estilos.pessoaPressionavelDesktop : estilos.pessoaPressionavelMobile,
        estilos.pessoaCartao,
        {
          backgroundColor: tema.cor.superficie,
          borderColor: emHover ? tema.cor.textoSuave : tema.cor.borda,
          borderRadius: tema.raio.cartao,
          shadowColor: tema.extras.sombraCor,
        },
        estiloHoverCardWeb(tema, emHover, -4),
        pressed && estilos.cartaoPressionado,
      ]}
    >
      <View style={estilos.pessoaFotoEnvoltorio}>
        <Poster
          caminho={item.posterOrProfilePath}
          largura={tamanhoFoto}
          altura={tamanhoFoto}
          circular
          textoAlternativo={textoAlternativoItem(item)}
        />
      </View>
      <PicoteVertical tamanhoCorte={14} />
      <View style={estilos.pessoaTexto}>
        <View style={estilos.pessoaTopo}>
          <Text
            numberOfLines={2}
            style={[
              estilos.itemTitulo,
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
        </View>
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
    </Pressable>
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
  const acoesCard = useAcoesCardTitulo();
  const { estadoTitulos } = acoesCard;

  const colunas = ehTelaLarga ? 5 : ehDesktop ? 4 : largura > 480 ? 3 : 2;
  const gapGrade = ehDesktop ? 20 : 12;
  const larguraCarrossel = ehDesktop ? 156 : 120;
  const alturaCarrossel = ehDesktop ? 234 : 180;

  const estiloTituloSecao = useMemo(
    () => [
      estilos.secaoTitulo,
      {
        fontSize: ehDesktop ? 22 : 18,
        color: tema.cor.texto,
        fontFamily: tema.fonte.titulo,
        fontWeight: tema.fonte.tituloPeso,
        textTransform: tema.fonte.tituloTransform,
        letterSpacing: tema.fonte.tituloEspacamento,
      },
    ],
    [ehDesktop, tema],
  );

  function renderizarCartaoPessoa(item: ItemBusca) {
    return (
      <CartaoPessoaItem
        key={`person-${item.id}`}
        item={item}
        ehDesktop={ehDesktop}
        onPress={() => router.push(rotaParaItem(item))}
      />
    );
  }

  function renderizarGradePosteres(itens: ItemBusca[], chavePrefixo: string) {
    if (!ehDesktop && chavePrefixo === 'resultado') {
      return (
        <View style={estilos.listaResultadosMobile}>
          {itens.map((item) => {
            const subtitulo = formatarSubtituloBusca(item);
            const estadoUsuario = resolverEstadoTitulo(
              item.kind,
              item.id,
              estadoTitulos.mapaEstados,
            );
            const statusAssistido = Boolean(
              estadoUsuario && estadoUsuario !== 'Em Próximas atrações',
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
                  estilos.ingressoResultadoMobile,
                  {
                    backgroundColor: tema.cor.cartao,
                    borderColor: tema.cor.borda,
                    borderRadius: tema.raio.cartao,
                    shadowColor: tema.extras.sombraCor,
                  },
                  pressed && estilos.cartaoPressionado,
                ]}
              >
                <View style={estilos.ingressoPosterMobile}>
                  <Poster
                    caminho={item.posterOrProfilePath}
                    largura={52}
                    altura={78}
                    raio={8}
                    textoAlternativo={textoAlternativoItem(item)}
                  />
                </View>

                <PicoteVertical tamanhoCorte={14} />

                <View style={estilos.ingressoCorpoMobile}>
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
                      numberOfLines={1}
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
                    <View style={estilos.linhaStatusResultado}>
                      {statusAssistido ? (
                        <IconeOlho cor={tema.cor.destaqueTexto} tamanho={14} />
                      ) : null}
                      <Text
                        numberOfLines={1}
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
                    </View>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      );
    }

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
                const acoesItem =
                  item.kind === 'movie' || item.kind === 'tv'
                    ? acoesCard.construirAcoesCard({
                        mediaType: item.kind,
                        tmdbId: item.id,
                        title: item.title,
                        year: item.year,
                        posterPath: item.posterOrProfilePath,
                      })
                    : null;

                return (
                  <View
                    key={`${chavePrefixo}-${item.kind}-${item.id}`}
                    style={estilos.gradeItem}
                  >
                    <CardPoster
                      titulo={item.title}
                      subtitulo={subtitulo}
                      posterPath={item.posterOrProfilePath}
                      acoesCard={acoesItem}
                      accessibilityLabel={
                        subtitulo ? `${item.title}. ${subtitulo}. Abrir página` : item.title
                      }
                      onPress={() => router.push(rotaParaItem(item))}
                    />
                  </View>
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
            const acoesItem =
              item.kind === 'movie' || item.kind === 'tv'
                ? acoesCard.construirAcoesCard({
                    mediaType: item.kind,
                    tmdbId: item.id,
                    title: item.title,
                    year: item.year,
                    posterPath: item.posterOrProfilePath,
                  })
                : null;

            return (
              <View
                key={`${chavePrefixo}-${item.kind}-${item.id}`}
                style={{ width: larguraCarrossel, alignSelf: 'stretch' }}
              >
                <CardPoster
                  titulo={item.title}
                  subtitulo={subtituloCurto}
                  posterPath={item.posterOrProfilePath}
                  acoesCard={acoesItem}
                  accessibilityLabel={`${item.title}. ${subtituloCurto}`}
                  onPress={() => router.push(rotaParaItem(item))}
                />
              </View>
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
        {destaques.pessoas && destaques.pessoas.length > 0 ? (
          <View style={estilos.blocoLancamentos}>
            <Text style={estiloTituloSecao}>Pessoas em destaque</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={[
                estilos.lancamentosLista,
                { gap: ehDesktop ? 16 : 12 },
              ]}
            >
              {destaques.pessoas.map((pessoa) => (
                <View key={`destaque-pessoa-${pessoa.id}`} style={estilos.destaquePessoaCard}>
                  {renderizarCartaoPessoa(pessoa)}
                </View>
              ))}
            </ScrollView>
          </View>
        ) : null}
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
        {MOSTRAR_FAIXA_EM_CARTAZ ? <FaixaEmCartaz /> : null}
        {renderizarLancamentosSemana()}

        <View style={estilos.blocoSecao}>
          <View style={estilos.cabecalhoVistos}>
            <Text style={estiloTituloSecao}>Vistos por último</Text>
            {itensVistos.length > 0 ? (
              <Text
                style={[
                  estilos.subtituloSecao,
                  { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                ]}
              >
                Os títulos que você abriu, do mais recente para o mais antigo. Guarda até
                20.
              </Text>
            ) : null}
          </View>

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
        <View style={estilos.cabecalhoPagina}>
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
            Bilheteria
          </Text>
          <Text
            style={[
              estilos.subtituloPagina,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            Busque filmes, séries e pessoas.
          </Text>
        </View>

        <View
          testID="campo-busca"
          style={[
            estilos.campoBusca,
            {
              minHeight: ehDesktop ? 58 : 52,
              backgroundColor: tema.cor.superficie,
              borderColor: buscaFocada ? tema.cor.destaque : tema.cor.textoSuave,
              borderWidth: buscaFocada ? 2 : 1,
              borderRadius: tema.raio.botao,
              shadowColor: tema.extras.sombraCor,
            },
            estiloSombraWeb(tema.extras.sombraCss),
          ]}
        >
          <IconeLupa cor={buscaFocada ? tema.cor.destaqueTexto : tema.cor.texto} />
          <TextInput
            value={termo}
            onChangeText={setTermo}
            onFocus={() => setBuscaFocada(true)}
            onBlur={() => setBuscaFocada(false)}
            placeholder="Filme, série ou pessoa"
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
                fontSize: ehDesktop ? 18 : 16,
                color: tema.cor.texto,
                fontFamily: tema.fonte.texto,
              },
            ]}
          />
          {termo.length > 0 ? (
            <Pressable
              testID="botao-limpar-busca"
              accessibilityRole="button"
              accessibilityLabel="Limpar busca"
              hitSlop={6}
              onPress={() => setTermo('')}
              style={({ pressed }) => [
                estilos.botaoLimpar,
                { backgroundColor: tema.cor.rebaixada },
                Platform.OS === 'web'
                  ? ({ cursor: 'pointer' } as unknown as ViewStyle)
                  : undefined,
                pressed && estilos.cartaoPressionado,
              ]}
            >
              <IconeLimpar cor={tema.cor.texto} />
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
                    backgroundColor: ativo ? tema.cor.destaqueSuave : 'transparent',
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

      <ModalClassificarRapido
        item={acoesCard.itemClassificar}
        seloDado={
          acoesCard.itemClassificar
            ? acoesCard.meusSelos.temSelo(
                acoesCard.itemClassificar.mediaType,
                acoesCard.itemClassificar.tmdbId,
              )
            : false
        }
        aoFechar={acoesCard.fecharClassificar}
      />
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
  cabecalhoPagina: {
    gap: 4,
  },
  subtituloPagina: {
    fontSize: 15,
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
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 3,
  },
  destaquePessoaCard: {
    width: 310,
    alignSelf: 'stretch',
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
    flexShrink: 0,
    zIndex: 2,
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
    paddingTop: 6,
    paddingBottom: 14,
    paddingRight: 4,
    alignItems: 'stretch',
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
    alignItems: 'stretch',
    gap: 14,
  },
  pessoaPressionavelDesktop: {
    minWidth: 320,
    maxWidth: 480,
    flexGrow: 1,
    alignSelf: 'stretch',
    minHeight: 44,
  },
  pessoaPressionavelMobile: {
    width: '100%',
    flexGrow: 1,
    alignSelf: 'stretch',
    minHeight: 44,
  },
  pessoaCartao: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 2,
  },
  pessoaFotoEnvoltorio: {
    paddingRight: 2,
  },
  pessoaTexto: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    justifyContent: 'space-between',
    paddingLeft: 6,
    gap: 6,
  },
  pessoaTopo: {
    gap: 3,
  },
  cabecalhoVistos: {
    gap: 4,
  },
  subtituloSecao: {
    fontSize: 14,
  },
  listaResultadosMobile: {
    gap: 12,
  },
  ingressoResultadoMobile: {
    borderWidth: 1,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 2,
  },
  ingressoPosterMobile: {
    paddingRight: 2,
  },
  ingressoCorpoMobile: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 6,
    gap: 3,
  },
  linhaStatusResultado: {
    marginTop: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  grade: {
    width: '100%',
  },
  gradeLinha: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  gradeItem: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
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
