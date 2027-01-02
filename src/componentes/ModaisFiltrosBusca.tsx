import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { FiltroBusca } from '../dominio/busca';
import {
  FILTROS_DURACAO_FILME,
  FILTROS_IDIOMA_ORIGEM,
  FILTROS_MEU_STATUS,
  FILTROS_NOTA_PUBLICA,
  FILTROS_STATUS_SERIE,
  ORDENACOES_BUSCA,
  PROVEDORES_STREAMING_BR,
  type FiltroDuracaoFilme,
  type FiltroIdiomaOrigem,
  type FiltroMeuStatus,
  type FiltroNotaPublica,
  type FiltroStatusSerie,
  type ModoGeneros,
  type OpcaoFiltro,
  type OrdenacaoBusca,
} from '../dominio/filtrosBusca';
import {
  GENEROS_UNIFICADOS,
  PERIODOS_LANCAMENTO,
  type PeriodoLancamentoId,
} from '../dominio/generos';
import { useTema } from '../temas/ThemeProvider';
import { Botao } from './Botao';
import { CampoDataBr } from './CampoDataBr';

function IconeFechar({ cor }: { cor: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 6l12 12M18 6 6 18"
        stroke={cor}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function GrupoChipsRadio<T extends string>({
  titulo,
  opcoes,
  valor,
  aoSelecionar,
  desabilitado = false,
  ajuda,
}: {
  titulo: string;
  opcoes: readonly OpcaoFiltro<T>[];
  valor: T;
  aoSelecionar: (novo: T) => void;
  desabilitado?: boolean;
  ajuda?: string;
}) {
  const { tema } = useTema();

  return (
    <View style={[estilos.secaoModal, desabilitado && estilos.desabilitado]}>
      <Text
        style={[
          estilos.rotuloSecao,
          { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
        ]}
      >
        {titulo}
      </Text>
      {ajuda ? (
        <Text
          style={[
            estilos.ajudaSecao,
            { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
          ]}
        >
          {ajuda}
        </Text>
      ) : null}
      <View style={estilos.gradeOpcoes}>
        {opcoes.map((opcao) => {
          const selecionado = valor === opcao.id;
          return (
            <Pressable
              key={opcao.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: selecionado, disabled: desabilitado }}
              disabled={desabilitado}
              onPress={() => aoSelecionar(opcao.id)}
              style={[
                estilos.chipOpcao,
                {
                  backgroundColor: selecionado ? tema.cor.destaqueSuave : tema.cor.fundo,
                  borderColor: selecionado ? tema.cor.destaque : tema.cor.borda,
                  borderRadius: tema.raio.pequeno,
                },
              ]}
            >
              <Text
                style={[
                  estilos.textoChip,
                  {
                    color: selecionado ? tema.cor.sobreDestaqueSuave : tema.cor.texto,
                    fontFamily: selecionado ? tema.fonte.textoNegrito : tema.fonte.texto,
                  },
                ]}
              >
                {opcao.rotulo}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function ModalGenerosBusca({
  visivel,
  generosSelecionados,
  modoGeneros,
  aoAlternarGenero,
  aoMudarModoGeneros,
  aoLimpar,
  aoFechar,
}: {
  visivel: boolean;
  generosSelecionados: readonly string[];
  modoGeneros: ModoGeneros;
  aoAlternarGenero: (id: string) => void;
  aoMudarModoGeneros: (modo: ModoGeneros) => void;
  aoLimpar: () => void;
  aoFechar: () => void;
}) {
  const { tema } = useTema();

  return (
    <Modal visible={visivel} transparent animationType="fade" onRequestClose={aoFechar}>
      <View style={estilos.modalFundo}>
        <View
          style={[
            estilos.modalCartao,
            {
              backgroundColor: tema.cor.superficie,
              borderColor: tema.cor.borda,
              borderRadius: tema.raio.cartao,
            },
          ]}
        >
          <View style={estilos.modalCabecalho}>
            <Text
              style={[
                estilos.modalTitulo,
                { color: tema.cor.texto, fontFamily: tema.fonte.titulo },
              ]}
            >
              Escolher gêneros
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar gêneros"
              onPress={aoFechar}
              style={estilos.botaoFecharModal}
            >
              <IconeFechar cor={tema.cor.texto} />
            </Pressable>
          </View>

          <ScrollView style={estilos.modalLista}>
            {generosSelecionados.length > 1 ? (
              <View style={estilos.secaoModal}>
                <Text
                  style={[
                    estilos.ajudaSecao,
                    { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                  ]}
                >
                  Como combinar os gêneros marcados:
                </Text>
                <View style={estilos.gradeOpcoes}>
                  {(
                    [
                      { id: 'all', rotulo: 'Todos juntos (E)' },
                      { id: 'any', rotulo: 'Qualquer um (OU)' },
                    ] as const
                  ).map((op) => {
                    const ativo = modoGeneros === op.id;
                    return (
                      <Pressable
                        key={op.id}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: ativo }}
                        onPress={() => aoMudarModoGeneros(op.id)}
                        style={[
                          estilos.chipOpcao,
                          {
                            backgroundColor: ativo
                              ? tema.cor.destaqueSuave
                              : tema.cor.fundo,
                            borderColor: ativo ? tema.cor.destaque : tema.cor.borda,
                            borderRadius: tema.raio.pequeno,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            estilos.textoChip,
                            {
                              color: ativo ? tema.cor.sobreDestaqueSuave : tema.cor.texto,
                              fontFamily: ativo
                                ? tema.fonte.textoNegrito
                                : tema.fonte.texto,
                            },
                          ]}
                        >
                          {op.rotulo}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}

            <View style={estilos.gradeOpcoes}>
              {GENEROS_UNIFICADOS.map((genero) => {
                const marcado = generosSelecionados.includes(genero.id);
                return (
                  <Pressable
                    key={genero.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: marcado }}
                    onPress={() => aoAlternarGenero(genero.id)}
                    style={[
                      estilos.chipOpcao,
                      {
                        backgroundColor: marcado
                          ? tema.cor.destaqueSuave
                          : tema.cor.fundo,
                        borderColor: marcado ? tema.cor.destaque : tema.cor.borda,
                        borderRadius: tema.raio.pequeno,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        estilos.textoChip,
                        {
                          color: marcado ? tema.cor.sobreDestaqueSuave : tema.cor.texto,
                          fontFamily: marcado
                            ? tema.fonte.textoNegrito
                            : tema.fonte.texto,
                        },
                      ]}
                    >
                      {marcado ? `✓ ${genero.nome}` : genero.nome}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <View style={estilos.modalRodape}>
            <Botao titulo="Limpar" variante="secundario" onPress={aoLimpar} />
            <Botao titulo="Aplicar" onPress={aoFechar} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function ModalStreamingBusca({
  visivel,
  streamingIds,
  aoAlternarStreaming,
  aoLimpar,
  aoFechar,
}: {
  visivel: boolean;
  streamingIds: readonly number[];
  aoAlternarStreaming: (id: number) => void;
  aoLimpar: () => void;
  aoFechar: () => void;
}) {
  const { tema } = useTema();

  return (
    <Modal visible={visivel} transparent animationType="fade" onRequestClose={aoFechar}>
      <View style={estilos.modalFundo}>
        <View
          style={[
            estilos.modalCartao,
            {
              backgroundColor: tema.cor.superficie,
              borderColor: tema.cor.borda,
              borderRadius: tema.raio.cartao,
            },
          ]}
        >
          <View style={estilos.modalCabecalho}>
            <Text
              style={[
                estilos.modalTitulo,
                { color: tema.cor.texto, fontFamily: tema.fonte.titulo },
              ]}
            >
              Onde assistir (Brasil)
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar streamings"
              onPress={aoFechar}
              style={estilos.botaoFecharModal}
            >
              <IconeFechar cor={tema.cor.texto} />
            </Pressable>
          </View>

          <Text
            style={[
              estilos.ajudaSecao,
              { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
            ]}
          >
            Mostra títulos incluídos na assinatura de qualquer uma das plataformas
            escolhidas.
          </Text>

          <ScrollView style={estilos.modalLista}>
            <View style={estilos.gradeOpcoes}>
              {PROVEDORES_STREAMING_BR.map((provedor) => {
                const marcado = streamingIds.includes(provedor.id);
                return (
                  <Pressable
                    key={provedor.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: marcado }}
                    onPress={() => aoAlternarStreaming(provedor.id)}
                    style={[
                      estilos.chipOpcao,
                      {
                        backgroundColor: marcado
                          ? tema.cor.destaqueSuave
                          : tema.cor.fundo,
                        borderColor: marcado ? tema.cor.destaque : tema.cor.borda,
                        borderRadius: tema.raio.pequeno,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        estilos.textoChip,
                        {
                          color: marcado ? tema.cor.sobreDestaqueSuave : tema.cor.texto,
                          fontFamily: marcado
                            ? tema.fonte.textoNegrito
                            : tema.fonte.texto,
                        },
                      ]}
                    >
                      {marcado ? `✓ ${provedor.nome}` : provedor.nome}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <View style={estilos.modalRodape}>
            <Botao titulo="Limpar" variante="secundario" onPress={aoLimpar} />
            <Botao titulo="Aplicar" onPress={aoFechar} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function ModalOrdenacaoBusca({
  visivel,
  ordenacao,
  aoSelecionar,
  aoFechar,
}: {
  visivel: boolean;
  ordenacao: OrdenacaoBusca;
  aoSelecionar: (nova: OrdenacaoBusca) => void;
  aoFechar: () => void;
}) {
  const { tema } = useTema();

  return (
    <Modal visible={visivel} transparent animationType="fade" onRequestClose={aoFechar}>
      <View style={estilos.modalFundo}>
        <View
          style={[
            estilos.modalCartao,
            {
              backgroundColor: tema.cor.superficie,
              borderColor: tema.cor.borda,
              borderRadius: tema.raio.cartao,
            },
          ]}
        >
          <View style={estilos.modalCabecalho}>
            <Text
              style={[
                estilos.modalTitulo,
                { color: tema.cor.texto, fontFamily: tema.fonte.titulo },
              ]}
            >
              Ordenar por
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar ordenação"
              onPress={aoFechar}
              style={estilos.botaoFecharModal}
            >
              <IconeFechar cor={tema.cor.texto} />
            </Pressable>
          </View>

          <View style={estilos.gradeOpcoes}>
            {ORDENACOES_BUSCA.map((opcao) => {
              const marcado = ordenacao === opcao.id;
              return (
                <Pressable
                  key={opcao.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: marcado }}
                  onPress={() => {
                    aoSelecionar(opcao.id);
                    aoFechar();
                  }}
                  style={[
                    estilos.chipOpcao,
                    {
                      backgroundColor: marcado ? tema.cor.destaqueSuave : tema.cor.fundo,
                      borderColor: marcado ? tema.cor.destaque : tema.cor.borda,
                      borderRadius: tema.raio.pequeno,
                    },
                  ]}
                >
                  <Text
                    style={[
                      estilos.textoChip,
                      {
                        color: marcado ? tema.cor.sobreDestaqueSuave : tema.cor.texto,
                        fontFamily: marcado ? tema.fonte.textoNegrito : tema.fonte.texto,
                      },
                    ]}
                  >
                    {opcao.rotulo}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function ModalMaisFiltrosBusca({
  visivel,
  filtroTipo,
  periodo,
  dataDeIso,
  dataAteIso,
  chaveResetDatas,
  notaPublica,
  meuStatus,
  idioma,
  duracaoFilme,
  statusSerie,
  generosIncluidosIds,
  generosExcluidosIds,
  aoMudarPeriodo,
  aoMudarDataDe,
  aoMudarDataAte,
  aoMudarNotaPublica,
  aoMudarMeuStatus,
  aoMudarIdioma,
  aoMudarDuracaoFilme,
  aoMudarStatusSerie,
  aoAlternarGeneroExcluido,
  aoLimparAvancados,
  aoFechar,
}: {
  visivel: boolean;
  filtroTipo: FiltroBusca;
  periodo: PeriodoLancamentoId;
  dataDeIso: string;
  dataAteIso: string;
  chaveResetDatas: number;
  notaPublica: FiltroNotaPublica;
  meuStatus: FiltroMeuStatus;
  idioma: FiltroIdiomaOrigem;
  duracaoFilme: FiltroDuracaoFilme;
  statusSerie: FiltroStatusSerie;
  generosIncluidosIds: readonly string[];
  generosExcluidosIds: readonly string[];
  aoMudarPeriodo: (p: PeriodoLancamentoId) => void;
  aoMudarDataDe: (iso: string) => void;
  aoMudarDataAte: (iso: string) => void;
  aoMudarNotaPublica: (n: FiltroNotaPublica) => void;
  aoMudarMeuStatus: (s: FiltroMeuStatus) => void;
  aoMudarIdioma: (i: FiltroIdiomaOrigem) => void;
  aoMudarDuracaoFilme: (d: FiltroDuracaoFilme) => void;
  aoMudarStatusSerie: (s: FiltroStatusSerie) => void;
  aoAlternarGeneroExcluido: (id: string) => void;
  aoLimparAvancados: () => void;
  aoFechar: () => void;
}) {
  const { tema } = useTema();
  const mostrarDuracao = filtroTipo !== 'tv';
  const mostrarStatusSerie = filtroTipo !== 'movie';

  return (
    <Modal visible={visivel} transparent animationType="fade" onRequestClose={aoFechar}>
      <View style={estilos.modalFundo}>
        <View
          style={[
            estilos.modalCartao,
            estilos.modalCartaoLargo,
            {
              backgroundColor: tema.cor.superficie,
              borderColor: tema.cor.borda,
              borderRadius: tema.raio.cartao,
            },
          ]}
        >
          <View style={estilos.modalCabecalho}>
            <Text
              style={[
                estilos.modalTitulo,
                { color: tema.cor.texto, fontFamily: tema.fonte.titulo },
              ]}
            >
              Mais filtros
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar mais filtros"
              onPress={aoFechar}
              style={estilos.botaoFecharModal}
            >
              <IconeFechar cor={tema.cor.texto} />
            </Pressable>
          </View>

          <ScrollView style={estilos.modalListaGrande}>
            <View style={estilos.pilhaSecoes}>
              <GrupoChipsRadio
                titulo="Nota pública (TMDB)"
                opcoes={FILTROS_NOTA_PUBLICA}
                valor={notaPublica}
                aoSelecionar={aoMudarNotaPublica}
                ajuda="Use “Sem nota ainda” para encontrar estreias novas ou títulos sem avaliação."
              />

              <GrupoChipsRadio
                titulo="Meu histórico no Assiste Aí"
                opcoes={FILTROS_MEU_STATUS}
                valor={meuStatus}
                aoSelecionar={aoMudarMeuStatus}
              />

              <View style={estilos.secaoModal}>
                <Text
                  style={[
                    estilos.rotuloSecao,
                    { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
                  ]}
                >
                  Período de lançamento
                </Text>
                <View style={estilos.gradeOpcoes}>
                  {PERIODOS_LANCAMENTO.map((opcao) => {
                    const marcado = periodo === opcao.id;
                    return (
                      <Pressable
                        key={opcao.id}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: marcado }}
                        onPress={() => aoMudarPeriodo(opcao.id)}
                        style={[
                          estilos.chipOpcao,
                          {
                            backgroundColor: marcado
                              ? tema.cor.destaqueSuave
                              : tema.cor.fundo,
                            borderColor: marcado ? tema.cor.destaque : tema.cor.borda,
                            borderRadius: tema.raio.pequeno,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            estilos.textoChip,
                            {
                              color: marcado
                                ? tema.cor.sobreDestaqueSuave
                                : tema.cor.texto,
                              fontFamily: marcado
                                ? tema.fonte.textoNegrito
                                : tema.fonte.texto,
                            },
                          ]}
                        >
                          {opcao.rotulo}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {periodo === 'personalizado' ? (
                  <View style={estilos.camposDatasPersonalizadas}>
                    <View style={estilos.campoDataItem}>
                      <Text
                        style={[
                          estilos.rotuloDataCampo,
                          { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                        ]}
                      >
                        De
                      </Text>
                      <CampoDataBr
                        key={`de-${chaveResetDatas}`}
                        valorIso={dataDeIso}
                        aoMudarIso={aoMudarDataDe}
                        aoMudarTextoInvalido={(texto) => {
                          if (!texto.trim()) aoMudarDataDe('');
                        }}
                        accessibilityLabel="Data inicial (DD/MM/AAAA)"
                      />
                    </View>

                    <View style={estilos.campoDataItem}>
                      <Text
                        style={[
                          estilos.rotuloDataCampo,
                          { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
                        ]}
                      >
                        Até
                      </Text>
                      <CampoDataBr
                        key={`ate-${chaveResetDatas}`}
                        valorIso={dataAteIso}
                        aoMudarIso={aoMudarDataAte}
                        aoMudarTextoInvalido={(texto) => {
                          if (!texto.trim()) aoMudarDataAte('');
                        }}
                        accessibilityLabel="Data final (DD/MM/AAAA)"
                      />
                    </View>
                  </View>
                ) : null}
              </View>

              <GrupoChipsRadio
                titulo="Idioma original"
                opcoes={FILTROS_IDIOMA_ORIGEM}
                valor={idioma}
                aoSelecionar={aoMudarIdioma}
              />

              {mostrarDuracao ? (
                <GrupoChipsRadio
                  titulo="Duração (filmes)"
                  opcoes={FILTROS_DURACAO_FILME}
                  valor={duracaoFilme}
                  aoSelecionar={aoMudarDuracaoFilme}
                />
              ) : null}

              {mostrarStatusSerie ? (
                <GrupoChipsRadio
                  titulo="Status da série"
                  opcoes={FILTROS_STATUS_SERIE}
                  valor={statusSerie}
                  aoSelecionar={aoMudarStatusSerie}
                />
              ) : null}

              <View style={estilos.secaoModal}>
                <Text
                  style={[
                    estilos.rotuloSecao,
                    { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
                  ]}
                >
                  Excluir gêneros
                </Text>
                <Text
                  style={[
                    estilos.ajudaSecao,
                    { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
                  ]}
                >
                  Títulos com qualquer um destes gêneros ficam de fora.
                </Text>
                <View style={estilos.gradeOpcoes}>
                  {GENEROS_UNIFICADOS.filter(
                    (g) => !generosIncluidosIds.includes(g.id),
                  ).map((genero) => {
                    const marcado = generosExcluidosIds.includes(genero.id);
                    return (
                      <Pressable
                        key={genero.id}
                        accessibilityRole="checkbox"
                        accessibilityLabel={`Excluir ${genero.nome}`}
                        accessibilityState={{ checked: marcado }}
                        onPress={() => aoAlternarGeneroExcluido(genero.id)}
                        style={[
                          estilos.chipOpcao,
                          {
                            backgroundColor: marcado
                              ? tema.cor.destaqueSuave
                              : tema.cor.fundo,
                            borderColor: marcado ? tema.cor.destaque : tema.cor.borda,
                            borderRadius: tema.raio.pequeno,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            estilos.textoChip,
                            {
                              color: marcado
                                ? tema.cor.sobreDestaqueSuave
                                : tema.cor.texto,
                              fontFamily: marcado
                                ? tema.fonte.textoNegrito
                                : tema.fonte.texto,
                            },
                          ]}
                        >
                          {marcado ? `✕ ${genero.nome}` : genero.nome}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>
          </ScrollView>

          <View style={estilos.modalRodape}>
            <Botao
              titulo="Limpar estes"
              variante="secundario"
              onPress={aoLimparAvancados}
            />
            <Botao titulo="Aplicar" onPress={aoFechar} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  modalFundo: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCartao: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '84%',
    borderWidth: 1,
    padding: 18,
    gap: 14,
  },
  modalCartaoLargo: {
    maxWidth: 620,
  },
  modalCabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalTitulo: {
    fontSize: 20,
  },
  botaoFecharModal: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalLista: {
    maxHeight: 380,
  },
  modalListaGrande: {
    maxHeight: 460,
  },
  pilhaSecoes: {
    gap: 20,
    paddingBottom: 8,
  },
  secaoModal: {
    gap: 8,
  },
  desabilitado: {
    opacity: 0.45,
  },
  rotuloSecao: {
    fontSize: 14,
  },
  ajudaSecao: {
    fontSize: 13,
    lineHeight: 18,
  },
  gradeOpcoes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chipOpcao: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoChip: {
    fontSize: 14,
  },
  camposDatasPersonalizadas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 8,
  },
  campoDataItem: {
    flex: 1,
    minWidth: 160,
    gap: 6,
  },
  rotuloDataCampo: {
    fontSize: 13,
  },
  modalRodape: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
});
