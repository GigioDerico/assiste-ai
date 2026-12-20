import React, { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextStyle,
  View,
} from 'react-native';

import {
  aplicarMascaraDataBr,
  dataHojeIso,
  formatarIsoParaBr,
  parseBrParaIso,
} from '../dominio/avaliacoes';
import { useTema } from '../temas/ThemeProvider';
import { Botao } from './Botao';
import { IconeCalendario } from './Icones';

const NOMES_MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;

const DIAS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'] as const;

export interface CampoDataBrProps {
  valorIso: string;
  aoMudarIso: (novoIso: string) => void;
  aoMudarTextoInvalido?: (textoIncompleto: string) => void;
  desabilitado?: boolean;
  accessibilityLabel?: string;
}

function extrairAnoMes(iso: string): { ano: number; mes: number } {
  const m = /^(\d{4})-(\d{2})-\d{2}$/.exec(iso.trim());
  if (m) {
    const ano = Number.parseInt(m[1], 10);
    const mes = Number.parseInt(m[2], 10);
    if (ano >= 1888 && mes >= 1 && mes <= 12) {
      return { ano, mes };
    }
  }
  const agora = new Date();
  return { ano: agora.getFullYear(), mes: agora.getMonth() + 1 };
}

function montarCelulasMes(ano: number, mes: number): (string | null)[] {
  const primeiroDiaSemana = new Date(Date.UTC(ano, mes - 1, 1)).getUTCDay();
  const totalDias = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  const celulas: (string | null)[] = [];

  for (let i = 0; i < primeiroDiaSemana; i += 1) {
    celulas.push(null);
  }
  for (let dia = 1; dia <= totalDias; dia += 1) {
    const mesStr = String(mes).padStart(2, '0');
    const diaStr = String(dia).padStart(2, '0');
    celulas.push(`${ano}-${mesStr}-${diaStr}`);
  }
  while (celulas.length % 7 !== 0) {
    celulas.push(null);
  }
  return celulas;
}

/** Campo de data no formato brasileiro (`DD/MM/AAAA`) com Date Picker mensal integrado. */
export function CampoDataBr({
  valorIso,
  aoMudarIso,
  aoMudarTextoInvalido,
  desabilitado = false,
  accessibilityLabel = 'Data em que assistiu (DD/MM/AAAA)',
}: CampoDataBrProps) {
  const { tema } = useTema();
  const hojeIso = dataHojeIso();

  const [textoBr, setTextoBr] = useState(() => formatarIsoParaBr(valorIso));
  const [focado, setFocado] = useState(false);
  const [pickerAberto, setPickerAberto] = useState(false);

  const inicialMes = extrairAnoMes(valorIso || hojeIso);
  const [anoVisivel, setAnoVisivel] = useState(inicialMes.ano);
  const [mesVisivel, setMesVisivel] = useState(inicialMes.mes);

  const [valorIsoAnterior, setValorIsoAnterior] = useState(valorIso);
  if (valorIsoAnterior !== valorIso) {
    setValorIsoAnterior(valorIso);
    const formatado = formatarIsoParaBr(valorIso);
    if (formatado) {
      setTextoBr(formatado);
    }
  }

  function aoDigitar(novoTexto: string) {
    const mascarado = aplicarMascaraDataBr(novoTexto);
    setTextoBr(mascarado);
    const iso = parseBrParaIso(mascarado);
    if (iso) {
      aoMudarIso(iso);
      aoMudarTextoInvalido?.('');
    } else {
      aoMudarTextoInvalido?.(mascarado);
    }
  }

  function abrirPicker() {
    if (desabilitado) {
      return;
    }
    const base = extrairAnoMes(parseBrParaIso(textoBr) || valorIso || hojeIso);
    setAnoVisivel(base.ano);
    setMesVisivel(base.mes);
    setPickerAberto(true);
  }

  function selecionarDataIso(iso: string) {
    setTextoBr(formatarIsoParaBr(iso));
    aoMudarIso(iso);
    aoMudarTextoInvalido?.('');
    setPickerAberto(false);
  }

  function mesAnterior() {
    if (mesVisivel === 1) {
      setAnoVisivel((a) => a - 1);
      setMesVisivel(12);
    } else {
      setMesVisivel((m) => m - 1);
    }
  }

  function proximoMes() {
    if (mesVisivel === 12) {
      setAnoVisivel((a) => a + 1);
      setMesVisivel(1);
    } else {
      setMesVisivel((m) => m + 1);
    }
  }

  const hojeYm = extrairAnoMes(hojeIso);
  const noMesAtualOuFuturo =
    anoVisivel > hojeYm.ano ||
    (anoVisivel === hojeYm.ano && mesVisivel >= hojeYm.mes);

  const semanas = useMemo(() => {
    const celulas = montarCelulasMes(anoVisivel, mesVisivel);
    const linhas: (string | null)[][] = [];
    for (let i = 0; i < celulas.length; i += 7) {
      linhas.push(celulas.slice(i, i + 7));
    }
    return linhas;
  }, [anoVisivel, mesVisivel]);

  const estiloSemOutlineWeb =
    Platform.OS === 'web'
      ? ({ outlineWidth: 0, outlineStyle: 'none' } as unknown as TextStyle)
      : undefined;

  return (
    <>
      <View
        style={[
          estilos.envoltorio,
          {
            backgroundColor: tema.cor.fundo,
            borderColor: focado ? tema.cor.destaque : tema.cor.borda,
            borderWidth: focado ? 2 : 1,
            borderRadius: tema.raio.pequeno,
          },
        ]}
      >
        <TextInput
          value={textoBr}
          onChangeText={aoDigitar}
          onFocus={() => setFocado(true)}
          onBlur={() => setFocado(false)}
          editable={!desabilitado}
          placeholder="DD/MM/AAAA"
          placeholderTextColor={tema.cor.textoSuave}
          keyboardType="numeric"
          maxLength={10}
          accessibilityLabel={accessibilityLabel}
          style={[
            estilos.input,
            estiloSemOutlineWeb,
            {
              color: tema.cor.texto,
              fontFamily: tema.fonte.texto,
              fontVariant: ['tabular-nums'],
            },
          ]}
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Abrir calendário para escolher data"
          disabled={desabilitado}
          onPress={abrirPicker}
          style={({ pressed }) => [
            estilos.botaoCalendario,
            pressed && estilos.pressionado,
          ]}
        >
          <IconeCalendario cor={tema.cor.textoSuave} tamanho={20} />
        </Pressable>
      </View>

      <Modal
        visible={pickerAberto}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerAberto(false)}
      >
        <View style={estilos.modalOverlay}>
          <View
            testID="datepicker-modal"
            style={[
              estilos.modalCartao,
              {
                backgroundColor: tema.cor.superficie,
                borderColor: tema.cor.borda,
                borderRadius: tema.raio.cartao,
                shadowColor: tema.extras.sombraCor,
              },
            ]}
          >
            <View style={estilos.cabecalhoMes}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Mês anterior"
                onPress={mesAnterior}
                style={({ pressed }) => [
                  estilos.botaoNavegacao,
                  {
                    borderColor: tema.cor.borda,
                    borderRadius: tema.raio.pequeno,
                  },
                  pressed && estilos.pressionado,
                ]}
              >
                <Text style={[estilos.setaTexto, { color: tema.cor.texto }]}>‹</Text>
              </Pressable>

              <Text
                style={[
                  estilos.tituloMes,
                  { color: tema.cor.texto, fontFamily: tema.fonte.textoNegrito },
                ]}
              >
                {`${NOMES_MESES[mesVisivel - 1]} ${anoVisivel}`}
              </Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Próximo mês"
                disabled={noMesAtualOuFuturo}
                onPress={proximoMes}
                style={({ pressed }) => [
                  estilos.botaoNavegacao,
                  {
                    borderColor: tema.cor.borda,
                    borderRadius: tema.raio.pequeno,
                    opacity: noMesAtualOuFuturo ? 0.35 : 1,
                  },
                  pressed && estilos.pressionado,
                ]}
              >
                <Text style={[estilos.setaTexto, { color: tema.cor.texto }]}>›</Text>
              </Pressable>
            </View>

            <View style={estilos.linhaSemana}>
              {DIAS_SEMANA.map((sigla, idx) => (
                <View key={`sem-${idx}`} style={estilos.celulaDia}>
                  <Text
                    style={[
                      estilos.siglaDia,
                      { color: tema.cor.textoSuave, fontFamily: tema.fonte.textoSemi },
                    ]}
                  >
                    {sigla}
                  </Text>
                </View>
              ))}
            </View>

            <View style={estilos.gradeDias}>
              {semanas.map((semana, idxSemana) => (
                <View key={`s-${idxSemana}`} style={estilos.linhaSemana}>
                  {semana.map((isoCelula, idxDia) => {
                    if (!isoCelula) {
                      return <View key={`v-${idxDia}`} style={estilos.celulaDia} />;
                    }
                    const numeroDia = Number.parseInt(isoCelula.slice(8, 10), 10);
                    const futuro = isoCelula > hojeIso;
                    const selecionado = isoCelula === valorIso;

                    return (
                      <Pressable
                        key={isoCelula}
                        accessibilityRole="button"
                        accessibilityLabel={`Selecionar dia ${formatarIsoParaBr(isoCelula)}`}
                        accessibilityState={{ selected: selecionado, disabled: futuro }}
                        disabled={futuro}
                        onPress={() => selecionarDataIso(isoCelula)}
                        style={({ pressed }) => [
                          estilos.celulaDia,
                          estilos.botaoDia,
                          {
                            backgroundColor: selecionado
                              ? tema.cor.destaque
                              : 'transparent',
                            borderRadius: 18,
                            opacity: futuro ? 0.3 : 1,
                          },
                          pressed && estilos.pressionado,
                        ]}
                      >
                        <Text
                          style={[
                            estilos.numeroDia,
                            {
                              color: selecionado
                                ? tema.cor.sobreDestaque
                                : tema.cor.texto,
                              fontFamily: selecionado
                                ? tema.fonte.textoNegrito
                                : tema.fonte.texto,
                              fontVariant: ['tabular-nums'],
                            },
                          ]}
                        >
                          {String(numeroDia)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>

            <View style={estilos.rodapePicker}>
              <Botao
                titulo="Hoje"
                variante="secundario"
                onPress={() => selecionarDataIso(hojeIso)}
              />
              <Botao
                titulo="Fechar"
                variante="fantasma"
                onPress={() => setPickerAberto(false)}
              />
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const estilos = StyleSheet.create({
  envoltorio: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingRight: 4,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    fontSize: 16,
  },
  botaoCalendario: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCartao: {
    width: '100%',
    maxWidth: 340,
    borderWidth: 1,
    padding: 16,
    gap: 12,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  cabecalhoMes: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  botaoNavegacao: {
    width: 40,
    height: 40,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setaTexto: {
    fontSize: 22,
    lineHeight: 24,
  },
  tituloMes: {
    fontSize: 16,
    fontWeight: '700',
  },
  gradeDias: {
    gap: 4,
  },
  linhaSemana: {
    flexDirection: 'row',
  },
  celulaDia: {
    flex: 1,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  siglaDia: {
    fontSize: 12,
    fontWeight: '600',
  },
  botaoDia: {
    minHeight: 36,
  },
  numeroDia: {
    fontSize: 14,
  },
  rodapePicker: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 4,
  },
  pressionado: {
    opacity: 0.8,
  },
});
