import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  chamadasBilheteriaAtivas,
  criarPeriodoReprise,
  dataAberturaPeriodo,
  dataEmSaoPaulo,
  deduplicarEntradasSerie,
  formatarTempoReprise,
  MINIMO_TITULOS_REPRISE,
  periodoJaFechou,
  type DadosReprise,
  type PeriodoReprise,
  type TipoReprise,
} from '../../dominio/reprise';
import { chamarFuncao } from '../funcoes';
import { useSession } from '../sessao';
import { supabase } from '../supabase';

export interface ItemDiaEmLote {
  id: string;
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  seasonNumber: number | null;
  title: string;
  posterPath: string | null;
  score: number | null;
}

export interface DiaEmLoteResposta {
  data: string;
  total: number;
  ids: string[];
  itens: ItemDiaEmLote[];
}

export interface RespostaRepriseFuncao {
  tipo: TipoReprise;
  inicio: string;
  dados: DadosReprise;
  fora: string[];
  datasConferidasEm: string | null;
  vistaEm: string | null;
  criadaEm: string;
  diasEmLote: DiaEmLoteResposta[];
  totalRegistrosBruto?: number;
}

export interface ChamadaRepriseDisponivel {
  periodo: PeriodoReprise;
  totalCenas: number;
  resumoSubtitulo: string;
  jaVista: boolean;
}

export interface ItemColecaoReprise {
  periodo: PeriodoReprise;
  estado: 'disponivel' | 'abaixo_minimo';
  filmes: number;
  series: number;
  totalRegistros: number;
  totalCenas: number;
  tempoTexto: string | null;
  salva: boolean;
}

export interface ColecaoReprisesDados {
  anos: ItemColecaoReprise[];
  mesAtual: {
    periodo: PeriodoReprise;
    dataAbertura: string;
  };
  meses: ItemColecaoReprise[];
}

export function chaveQueryReprise(
  userId: string | undefined,
  tipo: TipoReprise,
  inicio: string,
) {
  return ['reprise', userId ?? 'anon', tipo, inicio] as const;
}

export function chaveQueryChamadaBilheteria(userId: string | undefined) {
  return ['reprise-chamada-bilheteria', userId ?? 'anon'] as const;
}

export function chaveQueryColecaoReprises(userId: string | undefined) {
  return ['reprise-colecao', userId ?? 'anon'] as const;
}

/** Abre (ou gera e congela na 1ª vez) a Reprise de um período fechado via Edge Function. */
export function useAbrirReprise(periodo: PeriodoReprise | null) {
  const { sessao } = useSession();
  const userId = sessao?.user?.id;

  return useQuery<RespostaRepriseFuncao>({
    queryKey: periodo
      ? chaveQueryReprise(userId, periodo.tipo, periodo.inicio)
      : ['reprise', 'invalida'],
    enabled: Boolean(userId && periodo),
    staleTime: 10 * 60 * 1000,
    retry: false,
    queryFn: () => {
      if (!periodo) {
        throw new Error('Período inválido.');
      }
      return chamarFuncao<
        { action: 'abrir'; tipo: TipoReprise; inicio: string },
        RespostaRepriseFuncao
      >('reprise', {
        action: 'abrir',
        tipo: periodo.tipo,
        inicio: periodo.inicio,
      });
    },
  });
}

/** Confirma os registros excluídos (`fora`) na tela Conferir as datas e congela a Reprise. */
export function useConferirDatasReprise() {
  const { sessao } = useSession();
  const userId = sessao?.user?.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: { tipo: TipoReprise; inicio: string; fora: string[] }) =>
      chamarFuncao<
        { action: 'conferir_datas'; tipo: TipoReprise; inicio: string; fora: string[] },
        RespostaRepriseFuncao
      >('reprise', {
        action: 'conferir_datas',
        tipo: params.tipo,
        inicio: params.inicio,
        fora: params.fora,
      }),
    onSuccess: (resposta) => {
      queryClient.setQueryData(
        chaveQueryReprise(userId, resposta.tipo, resposta.inicio),
        resposta,
      );
      void queryClient.invalidateQueries({
        queryKey: chaveQueryChamadaBilheteria(userId),
      });
      void queryClient.invalidateQueries({
        queryKey: chaveQueryColecaoReprises(userId),
      });
    },
  });
}

/** Lista os dias com 3+ títulos de uma reprise já salva para reabrir "Ajustar datas". */
export function useListarLotesReprise() {
  return useMutation({
    mutationFn: (params: { tipo: TipoReprise; inicio: string }) =>
      chamarFuncao<
        { action: 'listar_lotes'; tipo: TipoReprise; inicio: string },
        RespostaRepriseFuncao
      >('reprise', {
        action: 'listar_lotes',
        tipo: params.tipo,
        inicio: params.inicio,
      }),
  });
}

/** Marca a Reprise como vista (`vista_em`), preservando o primeiro timestamp. */
export function useMarcarRepriseVista() {
  const { sessao } = useSession();
  const userId = sessao?.user?.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: { tipo: TipoReprise; inicio: string }) =>
      chamarFuncao<
        { action: 'marcar_vista'; tipo: TipoReprise; inicio: string },
        RespostaRepriseFuncao
      >('reprise', {
        action: 'marcar_vista',
        tipo: params.tipo,
        inicio: params.inicio,
      }),
    onSuccess: (resposta) => {
      queryClient.setQueryData(
        chaveQueryReprise(userId, resposta.tipo, resposta.inicio),
        resposta,
      );
      void queryClient.invalidateQueries({
        queryKey: chaveQueryChamadaBilheteria(userId),
      });
      void queryClient.invalidateQueries({
        queryKey: chaveQueryColecaoReprises(userId),
      });
    },
  });
}

async function verificarPeriodoElegivel(
  userId: string,
  periodo: PeriodoReprise,
): Promise<ChamadaRepriseDisponivel | null> {
  // 1) Se já existe reprise congelada no banco, confia nela (mesmo após rever títulos).
  const { data: salva, error: erroSalva } = await supabase
    .from('reprises')
    .select('dados, vista_em')
    .eq('user_id', userId)
    .eq('tipo', periodo.tipo)
    .eq('inicio', periodo.inicio)
    .maybeSingle();

  if (!erroSalva && salva) {
    const dados = salva.dados as unknown as DadosReprise;
    if (!dados?.temMinimo) {
      return null;
    }
    const totalCenas = Array.isArray(dados.cenas)
      ? dados.cenas.length
      : periodo.tipo === 'ano'
        ? 9
        : 6;
    const resumoSubtitulo =
      periodo.tipo === 'ano'
        ? `${totalCenas} cenas com o seu ano de cinema.`
        : `${totalCenas} cenas com o que você viu no mês.`;
    return {
      periodo,
      totalCenas,
      resumoSubtitulo,
      jaVista: Boolean(salva.vista_em),
    };
  }

  // 2) Se ainda não foi gerada, verifica se há registros suficientes no período
  //    (sem contar série inteira + temporada da mesma série como 2).
  const { data: linhas, error: erroContagem } = await supabase
    .from('watch_entries')
    .select('media_type, tmdb_id, season_number')
    .eq('user_id', userId)
    .gte('watched_on', periodo.inicio)
    .lte('watched_on', periodo.fim);

  if (erroContagem || !Array.isArray(linhas)) {
    return null;
  }

  const totalEfetivo = deduplicarEntradasSerie(
    linhas.map((l) => ({
      mediaType: l.media_type === 'tv' ? ('tv' as const) : ('movie' as const),
      tmdbId: l.tmdb_id,
      seasonNumber: l.season_number,
    })),
  ).length;

  if (totalEfetivo < MINIMO_TITULOS_REPRISE[periodo.tipo]) {
    return null;
  }

  const totalCenas = periodo.tipo === 'ano' ? 9 : 6;
  return {
    periodo,
    totalCenas,
    resumoSubtitulo:
      periodo.tipo === 'ano'
        ? `${totalCenas} cenas com o seu ano de cinema.`
        : `${totalCenas} cenas com o que você viu no mês.`,
    jaVista: false,
  };
}

/**
 * Verifica se há chamada da Reprise ANUAL ativa na Bilheteria (mês de liberação anual).
 * A retrospectiva mensal fica em Programação → Sessões vistas, não na página inicial.
 */
export function useChamadaRepriseBilheteria() {
  const { sessao } = useSession();
  const userId = sessao?.user?.id;
  const ativas = chamadasBilheteriaAtivas();
  const periodoAnual = ativas.ano;

  return useQuery<ChamadaRepriseDisponivel | null>({
    queryKey: [...chaveQueryChamadaBilheteria(userId), periodoAnual?.inicio ?? ''],
    enabled: Boolean(userId && periodoAnual),
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      if (!userId || !periodoAnual) return null;
      return verificarPeriodoElegivel(userId, periodoAnual);
    },
  });
}

interface EntradaSimplesPeriodo {
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  seasonNumber: number | null;
}

interface AcumuladorPeriodo {
  entradas: EntradaSimplesPeriodo[];
}

function acumular(
  mapa: Map<string, AcumuladorPeriodo>,
  chave: string,
  mediaType: string,
  tmdbId: number,
  seasonNumber: number | null,
) {
  let acc = mapa.get(chave);
  if (!acc) {
    acc = { entradas: [] };
    mapa.set(chave, acc);
  }
  acc.entradas.push({
    mediaType: mediaType === 'tv' ? 'tv' : 'movie',
    tmdbId,
    seasonNumber,
  });
}

function resumirAcumulador(acc: AcumuladorPeriodo): {
  filmes: number;
  series: number;
  totalRegistros: number;
} {
  const efetivas = deduplicarEntradasSerie(acc.entradas);
  let filmes = 0;
  const seriesIds = new Set<number>();
  for (const e of efetivas) {
    if (e.mediaType === 'movie') {
      filmes += 1;
    } else {
      seriesIds.add(e.tmdbId);
    }
  }
  return { filmes, series: seriesIds.size, totalRegistros: efetivas.length };
}

/** Monta a coleção "Suas reprises" da Carteirinha a partir das reprises salvas e dos assistidos. */
export function useColecaoReprises() {
  const { sessao } = useSession();
  const userId = sessao?.user?.id;

  return useQuery<ColecaoReprisesDados>({
    queryKey: chaveQueryColecaoReprises(userId),
    enabled: Boolean(userId),
    staleTime: 2 * 60 * 1000,
    queryFn: async () => {
      const agora = new Date();
      const hoje = dataEmSaoPaulo(agora);
      const mesAtualPeriodo = criarPeriodoReprise('mes', hoje.ano, hoje.mes);
      const mesAtual = {
        periodo: mesAtualPeriodo,
        dataAbertura: dataAberturaPeriodo(mesAtualPeriodo),
      };

      if (!userId) {
        return { anos: [], mesAtual, meses: [] };
      }

      const [resSalvas, resEntradas] = await Promise.all([
        supabase
          .from('reprises')
          .select('tipo, inicio, dados')
          .eq('user_id', userId)
          .order('inicio', { ascending: false }),
        supabase
          .from('watch_entries')
          .select('media_type, tmdb_id, season_number, watched_on')
          .eq('user_id', userId),
      ]);

      const salvasPorChave = new Map<string, DadosReprise>();
      if (!resSalvas.error && resSalvas.data) {
        for (const linha of resSalvas.data) {
          const dados = linha.dados as unknown as DadosReprise;
          if (dados) {
            salvasPorChave.set(`${linha.tipo}:${linha.inicio}`, dados);
          }
        }
      }

      const acumuladorMes = new Map<string, AcumuladorPeriodo>();
      const acumuladorAno = new Map<string, AcumuladorPeriodo>();

      if (!resEntradas.error && resEntradas.data) {
        for (const row of resEntradas.data) {
          const dataIso = typeof row.watched_on === 'string' ? row.watched_on : '';
          const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(dataIso);
          if (!match) continue;
          const ano = Number.parseInt(match[1], 10);
          const mes = Number.parseInt(match[2], 10);
          if (mes < 1 || mes > 12) continue;

          const inicioMes = `${ano}-${String(mes).padStart(2, '0')}-01`;
          const inicioAno = `${ano}-01-01`;
          acumular(
            acumuladorMes,
            inicioMes,
            row.media_type,
            row.tmdb_id,
            row.season_number ?? null,
          );
          acumular(
            acumuladorAno,
            inicioAno,
            row.media_type,
            row.tmdb_id,
            row.season_number ?? null,
          );
        }
      }

      // Todos os anos fechados com reprise salva ou algum registro
      const iniciosAno = new Set<string>([...acumuladorAno.keys()]);
      for (const chave of salvasPorChave.keys()) {
        if (chave.startsWith('ano:')) {
          iniciosAno.add(chave.slice(4));
        }
      }

      const anos: ItemColecaoReprise[] = [];
      for (const inicio of [...iniciosAno].sort((a, b) => b.localeCompare(a))) {
        const anoNum = Number.parseInt(inicio.slice(0, 4), 10);
        if (!Number.isFinite(anoNum)) continue;
        const periodo = criarPeriodoReprise('ano', anoNum);
        if (!periodoJaFechou(periodo, agora)) continue;

        const salva = salvasPorChave.get(`ano:${periodo.inicio}`);
        if (salva) {
          anos.push({
            periodo,
            estado: salva.temMinimo ? 'disponivel' : 'abaixo_minimo',
            filmes: salva.filmes,
            series: salva.series,
            totalRegistros: salva.totalRegistros,
            totalCenas: salva.cenas.length,
            tempoTexto:
              salva.tempo.minutos > 0
                ? formatarTempoReprise(salva.tempo, 'compacto')
                : null,
            salva: true,
          });
          continue;
        }

        const acc = acumuladorAno.get(periodo.inicio);
        if (!acc || acc.entradas.length === 0) continue;
        const resumo = resumirAcumulador(acc);
        anos.push({
          periodo,
          estado:
            resumo.totalRegistros >= MINIMO_TITULOS_REPRISE.ano
              ? 'disponivel'
              : 'abaixo_minimo',
          filmes: resumo.filmes,
          series: resumo.series,
          totalRegistros: resumo.totalRegistros,
          totalCenas: 9,
          tempoTexto: null,
          salva: false,
        });
      }

      // Todos os meses fechados com reprise salva ou algum registro (até 12 mais recentes)
      const iniciosMes = new Set<string>([...acumuladorMes.keys()]);
      for (const chave of salvasPorChave.keys()) {
        if (chave.startsWith('mes:')) {
          iniciosMes.add(chave.slice(4));
        }
      }

      const meses: ItemColecaoReprise[] = [];
      for (const inicio of [...iniciosMes].sort((a, b) => b.localeCompare(a))) {
        const anoNum = Number.parseInt(inicio.slice(0, 4), 10);
        const mesNum = Number.parseInt(inicio.slice(5, 7), 10);
        if (!Number.isFinite(anoNum) || mesNum < 1 || mesNum > 12) continue;
        const periodo = criarPeriodoReprise('mes', anoNum, mesNum);
        if (!periodoJaFechou(periodo, agora)) continue;

        const salva = salvasPorChave.get(`mes:${periodo.inicio}`);
        if (salva) {
          meses.push({
            periodo,
            estado: salva.temMinimo ? 'disponivel' : 'abaixo_minimo',
            filmes: salva.filmes,
            series: salva.series,
            totalRegistros: salva.totalRegistros,
            totalCenas: salva.cenas.length,
            tempoTexto:
              salva.tempo.minutos > 0
                ? formatarTempoReprise(salva.tempo, 'compacto')
                : null,
            salva: true,
          });
          continue;
        }

        const acc = acumuladorMes.get(periodo.inicio);
        if (!acc || acc.entradas.length === 0) continue;
        const resumo = resumirAcumulador(acc);
        meses.push({
          periodo,
          estado:
            resumo.totalRegistros >= MINIMO_TITULOS_REPRISE.mes
              ? 'disponivel'
              : 'abaixo_minimo',
          filmes: resumo.filmes,
          series: resumo.series,
          totalRegistros: resumo.totalRegistros,
          totalCenas: 6,
          tempoTexto: null,
          salva: false,
        });
      }

      return {
        anos,
        mesAtual,
        meses: meses.slice(0, 12),
      };
    },
  });
}
