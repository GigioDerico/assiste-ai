import { criarClienteAdmin, exigirUsuario } from '../_shared/auth.ts';
import {
  ErroFuncao,
  erroResposta,
  jsonResposta,
  responderCors,
} from '../_shared/cors.ts';
import {
  calcularReprise,
  chaveDuracaoTemporada,
  chaveSeloReprise,
  deduplicarEntradasSerie,
  detectarDiasEmLote,
  interpretarPeriodoReprise,
  listarTemporadasParaDuracao,
  periodoJaFechou,
  type DadosReprise,
  type DuracaoTemporada,
  type EntradaReprise,
  type PeriodoReprise,
  type TipoReprise,
} from './calculo.ts';

export { ErroFuncao };

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TIMEOUT_MS = 8000;
const CONSULTAS_TMDB_SIMULTANEAS = 5;
const CACHE_TEMPORADA_COMPLETA_MS = 30 * 24 * 60 * 60 * 1000;
const CACHE_TEMPORADA_INCOMPLETA_MS = 7 * 24 * 60 * 60 * 1000;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type AcaoReprise = 'abrir' | 'conferir_datas' | 'listar_lotes' | 'marcar_vista';

export interface RegistroRepriseBanco {
  userId: string;
  tipo: TipoReprise;
  inicio: string;
  dados: DadosReprise;
  fora: string[];
  datasConferidasEm: string | null;
  vistaEm: string | null;
  criadaEm: string;
}

export interface RegistroDuracaoTemporadaBanco extends DuracaoTemporada {
  tmdbId: number;
  seasonNumber: number;
  fetchedAt: string;
}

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

export interface RespostaReprise {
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

export interface RepoReprise {
  buscarReprise(
    userId: string,
    tipo: TipoReprise,
    inicio: string,
  ): Promise<RegistroRepriseBanco | null>;
  inserirRepriseSeNova(registro: {
    userId: string;
    tipo: TipoReprise;
    inicio: string;
    dados: DadosReprise;
    fora: string[];
    datasConferidasEm: string | null;
  }): Promise<RegistroRepriseBanco>;
  atualizarDatasConferidas(params: {
    userId: string;
    tipo: TipoReprise;
    inicio: string;
    dados: DadosReprise;
    fora: string[];
    datasConferidasEm: string;
  }): Promise<RegistroRepriseBanco | null>;
  marcarVista(params: {
    userId: string;
    tipo: TipoReprise;
    inicio: string;
    vistaEm: string;
  }): Promise<RegistroRepriseBanco | null>;
  listarEntradasESelos(
    userId: string,
    inicio: string,
    fim: string,
  ): Promise<{ entradas: EntradaReprise[]; selos: Set<string> }>;
  buscarDuracoesTemporadas(
    chaves: readonly { tmdbId: number; seasonNumber: number }[],
  ): Promise<Map<string, RegistroDuracaoTemporadaBanco>>;
  salvarDuracoesTemporadas(
    registros: readonly RegistroDuracaoTemporadaBanco[],
  ): Promise<void>;
}

export interface OpcoesProcessarReprise {
  repo?: RepoReprise;
  fetchImpl?: typeof fetch;
  tmdbToken?: string;
  agora?: Date;
}

function normalizarNumero(valor: unknown): number | null {
  if (typeof valor === 'number' && Number.isFinite(valor)) return valor;
  if (typeof valor === 'string' && valor.trim().length > 0) {
    const n = Number(valor);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function extrairDetalhesTitulo(details: unknown): {
  runtimeMinutes: number | null;
  seasonCount: number | null;
  genres: string[];
} {
  if (!details || typeof details !== 'object' || Array.isArray(details)) {
    return { runtimeMinutes: null, seasonCount: null, genres: [] };
  }
  const obj = details as Record<string, unknown>;
  const runtimeRaw = normalizarNumero(obj.runtimeMinutes);
  const runtimeMinutes =
    runtimeRaw !== null && runtimeRaw > 0 ? Math.round(runtimeRaw) : null;

  const seasonCountRaw = normalizarNumero(obj.seasonCount);
  const seasonCount =
    seasonCountRaw !== null && seasonCountRaw >= 0 ? Math.round(seasonCountRaw) : null;

  const genres: string[] = [];
  if (Array.isArray(obj.genres)) {
    for (const item of obj.genres) {
      if (typeof item === 'string' && item.trim().length > 0) {
        genres.push(item.trim());
      } else if (
        item &&
        typeof item === 'object' &&
        typeof (item as Record<string, unknown>).name === 'string'
      ) {
        const nome = String((item as Record<string, unknown>).name).trim();
        if (nome.length > 0) genres.push(nome);
      }
    }
  }

  return { runtimeMinutes, seasonCount, genres };
}

function mapearLinhaReprise(row: Record<string, unknown>): RegistroRepriseBanco {
  return {
    userId: String(row.user_id),
    tipo: row.tipo === 'ano' ? 'ano' : 'mes',
    inicio: String(row.inicio),
    dados: row.dados as DadosReprise,
    fora: Array.isArray(row.fora) ? row.fora.map((id) => String(id)) : [],
    datasConferidasEm:
      typeof row.datas_conferidas_em === 'string' ? row.datas_conferidas_em : null,
    vistaEm: typeof row.vista_em === 'string' ? row.vista_em : null,
    criadaEm: String(row.criada_em),
  };
}

/** Verifica se o cache em `season_runtimes` ainda está dentro do TTL (30d completa / 7d incompleta). */
export function cacheTemporadaFresco(
  registro: RegistroDuracaoTemporadaBanco,
  agoraMs = Date.now(),
): boolean {
  const fetchedMs = Date.parse(registro.fetchedAt);
  if (!Number.isFinite(fetchedMs)) return false;

  const completa =
    registro.episodios > 0 &&
    registro.episodiosComDuracao >= registro.episodios &&
    registro.minutos > 0;
  const ttl = completa ? CACHE_TEMPORADA_COMPLETA_MS : CACHE_TEMPORADA_INCOMPLETA_MS;
  return agoraMs - fetchedMs < ttl;
}

/** Busca os episódios de uma temporada no TMDB e soma a duração conhecida em minutos. */
export async function buscarDuracaoTemporadaNoTmdb(
  tmdbId: number,
  seasonNumber: number,
  opcoes: { token: string; fetchImpl?: typeof fetch; agora?: Date },
): Promise<RegistroDuracaoTemporadaBanco | null> {
  const token = opcoes.token.trim();
  if (!token) return null;

  const fetchFn = opcoes.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const url = `${TMDB_BASE_URL}/tv/${tmdbId}/season/${seasonNumber}?language=pt-BR`;
    const res = await fetchFn(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });

    if (!res.ok) {
      return null;
    }

    const payload = (await res.json()) as {
      episodes?: { runtime?: unknown }[];
    };
    const episodes = Array.isArray(payload.episodes) ? payload.episodes : [];

    let minutos = 0;
    let episodiosComDuracao = 0;
    for (const ep of episodes) {
      const duracao = normalizarNumero(ep?.runtime);
      if (duracao !== null && duracao > 0) {
        minutos += Math.round(duracao);
        episodiosComDuracao += 1;
      }
    }

    return {
      tmdbId,
      seasonNumber,
      minutos,
      episodiosComDuracao,
      episodios: episodes.length,
      fetchedAt: (opcoes.agora ?? new Date()).toISOString(),
    };
  } catch (err) {
    console.warn(`Falha ao consultar temporada ${tmdbId}/T${seasonNumber} no TMDB:`, err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function executarComLimite<T, R>(
  itens: readonly T[],
  limite: number,
  tarefa: (item: T) => Promise<R>,
): Promise<R[]> {
  if (itens.length === 0) return [];
  const resultados = new Array<R>(itens.length);
  let proximo = 0;

  async function worker() {
    while (proximo < itens.length) {
      const indice = proximo;
      proximo += 1;
      resultados[indice] = await tarefa(itens[indice]);
    }
  }

  const workers = Array.from({ length: Math.min(limite, itens.length) }, () => worker());
  await Promise.all(workers);
  return resultados;
}

function montarDiasEmLoteDetalhados(
  entradas: readonly EntradaReprise[],
  periodo: PeriodoReprise,
): DiaEmLoteResposta[] {
  const lotes = detectarDiasEmLote(entradas, periodo);
  if (lotes.length === 0) return [];

  const porId = new Map(entradas.map((e) => [e.id, e]));
  return lotes.map((lote) => ({
    data: lote.data,
    total: lote.total,
    ids: lote.ids,
    itens: lote.ids
      .map((id) => porId.get(id))
      .filter((item): item is EntradaReprise => Boolean(item))
      .map((item) => ({
        id: item.id,
        mediaType: item.mediaType,
        tmdbId: item.tmdbId,
        seasonNumber: item.seasonNumber,
        title: item.title,
        posterPath: item.posterPath,
        score: item.score,
      })),
  }));
}

function formatarResposta(
  registro: RegistroRepriseBanco,
  diasEmLote: DiaEmLoteResposta[],
  totalRegistrosBruto?: number,
): RespostaReprise {
  return {
    tipo: registro.tipo,
    inicio: registro.inicio,
    dados: registro.dados,
    fora: registro.fora,
    datasConferidasEm: registro.datasConferidasEm,
    vistaEm: registro.vistaEm,
    criadaEm: registro.criadaEm,
    diasEmLote,
    ...(totalRegistrosBruto !== undefined ? { totalRegistrosBruto } : {}),
  };
}

async function resolverDuracoesTemporadas(
  entradas: readonly EntradaReprise[],
  periodo: PeriodoReprise,
  fora: readonly string[] | undefined,
  repo: RepoReprise,
  opcoes: { token: string; fetchImpl?: typeof fetch; agora: Date },
): Promise<Map<string, DuracaoTemporada>> {
  const chavesNecessarias = listarTemporadasParaDuracao(entradas, periodo, fora);
  const mapaFinal = new Map<string, DuracaoTemporada>();
  if (chavesNecessarias.length === 0) return mapaFinal;

  const emCache = await repo.buscarDuracoesTemporadas(chavesNecessarias);
  const agoraMs = opcoes.agora.getTime();
  const faltantes: { tmdbId: number; seasonNumber: number }[] = [];

  for (const alvo of chavesNecessarias) {
    const chave = chaveDuracaoTemporada(alvo.tmdbId, alvo.seasonNumber);
    const cache = emCache.get(chave);
    if (cache && cacheTemporadaFresco(cache, agoraMs)) {
      mapaFinal.set(chave, {
        minutos: cache.minutos,
        episodiosComDuracao: cache.episodiosComDuracao,
        episodios: cache.episodios,
      });
    } else {
      faltantes.push(alvo);
    }
  }

  if (faltantes.length > 0 && opcoes.token.trim().length > 0) {
    const buscadas = await executarComLimite(
      faltantes,
      CONSULTAS_TMDB_SIMULTANEAS,
      (alvo) =>
        buscarDuracaoTemporadaNoTmdb(alvo.tmdbId, alvo.seasonNumber, {
          token: opcoes.token,
          fetchImpl: opcoes.fetchImpl,
          agora: opcoes.agora,
        }),
    );

    const paraSalvar: RegistroDuracaoTemporadaBanco[] = [];
    for (let i = 0; i < faltantes.length; i += 1) {
      const alvo = faltantes[i];
      const chave = chaveDuracaoTemporada(alvo.tmdbId, alvo.seasonNumber);
      const nova = buscadas[i];
      if (nova) {
        paraSalvar.push(nova);
        mapaFinal.set(chave, {
          minutos: nova.minutos,
          episodiosComDuracao: nova.episodiosComDuracao,
          episodios: nova.episodios,
        });
      } else {
        // Fallback para cache vencido se o TMDB falhar temporariamente.
        const antigo = emCache.get(chave);
        if (antigo) {
          mapaFinal.set(chave, {
            minutos: antigo.minutos,
            episodiosComDuracao: antigo.episodiosComDuracao,
            episodios: antigo.episodios,
          });
        }
      }
    }

    if (paraSalvar.length > 0) {
      try {
        await repo.salvarDuracoesTemporadas(paraSalvar);
      } catch (err) {
        console.error('Erro ao gravar cache em season_runtimes:', err);
      }
    }
  } else {
    // Sem token (ex.: ambiente sem chave), aproveita qualquer cache já salvo.
    for (const alvo of faltantes) {
      const chave = chaveDuracaoTemporada(alvo.tmdbId, alvo.seasonNumber);
      const antigo = emCache.get(chave);
      if (antigo) {
        mapaFinal.set(chave, {
          minutos: antigo.minutos,
          episodiosComDuracao: antigo.episodiosComDuracao,
          episodios: antigo.episodios,
        });
      }
    }
  }

  return mapaFinal;
}

function criarRepoPadrao(): RepoReprise {
  const admin = criarClienteAdmin();

  return {
    async buscarReprise(userId, tipo, inicio) {
      const { data, error } = await admin
        .from('reprises')
        .select(
          'user_id, tipo, inicio, dados, fora, datas_conferidas_em, vista_em, criada_em',
        )
        .eq('user_id', userId)
        .eq('tipo', tipo)
        .eq('inicio', inicio)
        .maybeSingle();

      if (error) {
        console.error('Erro ao buscar reprise:', error);
        throw new ErroFuncao('database_error', 500);
      }
      return data ? mapearLinhaReprise(data as Record<string, unknown>) : null;
    },

    async inserirRepriseSeNova(registro) {
      const { data, error } = await admin
        .from('reprises')
        .upsert(
          {
            user_id: registro.userId,
            tipo: registro.tipo,
            inicio: registro.inicio,
            dados: registro.dados,
            fora: registro.fora,
            datas_conferidas_em: registro.datasConferidasEm,
          },
          { onConflict: 'user_id,tipo,inicio', ignoreDuplicates: true },
        )
        .select(
          'user_id, tipo, inicio, dados, fora, datas_conferidas_em, vista_em, criada_em',
        )
        .maybeSingle();

      if (error) {
        console.error('Erro ao gravar reprise:', error);
        throw new ErroFuncao('database_error', 500);
      }
      if (data) {
        return mapearLinhaReprise(data as Record<string, unknown>);
      }

      // Outra requisição concorrente inseriu primeiro: devolve o registro já salvo.
      const existente = await this.buscarReprise(
        registro.userId,
        registro.tipo,
        registro.inicio,
      );
      if (!existente) {
        throw new ErroFuncao('database_error', 500);
      }
      return existente;
    },

    async atualizarDatasConferidas(params) {
      const { data, error } = await admin
        .from('reprises')
        .update({
          dados: params.dados,
          fora: params.fora,
          datas_conferidas_em: params.datasConferidasEm,
        })
        .eq('user_id', params.userId)
        .eq('tipo', params.tipo)
        .eq('inicio', params.inicio)
        .select(
          'user_id, tipo, inicio, dados, fora, datas_conferidas_em, vista_em, criada_em',
        )
        .maybeSingle();

      if (error) {
        console.error('Erro ao atualizar conferência de datas:', error);
        throw new ErroFuncao('database_error', 500);
      }
      return data ? mapearLinhaReprise(data as Record<string, unknown>) : null;
    },

    async marcarVista(params) {
      const { error } = await admin
        .from('reprises')
        .update({ vista_em: params.vistaEm })
        .eq('user_id', params.userId)
        .eq('tipo', params.tipo)
        .eq('inicio', params.inicio)
        .is('vista_em', null);

      if (error) {
        console.error('Erro ao marcar reprise como vista:', error);
        throw new ErroFuncao('database_error', 500);
      }

      return this.buscarReprise(params.userId, params.tipo, params.inicio);
    },

    async listarEntradasESelos(userId, inicio, fim) {
      const { data: rowsEntradas, error: erroEntradas } = await admin
        .from('watch_entries')
        .select(
          'id, media_type, tmdb_id, season_number, score, score_story, score_acting, score_audiovisual, watched_on',
        )
        .eq('user_id', userId)
        .gte('watched_on', inicio)
        .lte('watched_on', fim);

      if (erroEntradas) {
        console.error('Erro ao listar watch_entries para reprise:', erroEntradas);
        throw new ErroFuncao('database_error', 500);
      }

      const linhas = (rowsEntradas ?? []) as Record<string, unknown>[];
      if (linhas.length === 0) {
        return { entradas: [], selos: new Set<string>() };
      }

      const tmdbIdsUnicos = [
        ...new Set(
          linhas
            .map((l) => normalizarNumero(l.tmdb_id))
            .filter((id): id is number => id !== null),
        ),
      ];

      const [resTitulos, resSelos] = await Promise.all([
        admin
          .from('titles')
          .select('media_type, tmdb_id, title, year, poster_path, season_count, details')
          .in('tmdb_id', tmdbIdsUnicos),
        admin
          .from('selos')
          .select('tipo, tmdb_id, temporada')
          .eq('user_id', userId)
          .in('tmdb_id', tmdbIdsUnicos),
      ]);

      if (resTitulos.error) {
        console.error('Erro ao buscar titles para reprise:', resTitulos.error);
        throw new ErroFuncao('database_error', 500);
      }
      if (resSelos.error) {
        console.error('Erro ao buscar selos para reprise:', resSelos.error);
        throw new ErroFuncao('database_error', 500);
      }

      const mapaTitulos = new Map<string, Record<string, unknown>>();
      for (const titulo of (resTitulos.data ?? []) as Record<string, unknown>[]) {
        mapaTitulos.set(`${String(titulo.media_type)}:${Number(titulo.tmdb_id)}`, titulo);
      }

      const selos = new Set<string>();
      for (const selo of (resSelos.data ?? []) as Record<string, unknown>[]) {
        const mediaType = selo.tipo === 'filme' ? 'movie' : 'tv';
        const temporada = normalizarNumero(selo.temporada);
        selos.add(chaveSeloReprise(mediaType, Number(selo.tmdb_id), temporada));
      }

      const entradas: EntradaReprise[] = linhas.map((linha) => {
        const mediaType: 'movie' | 'tv' = linha.media_type === 'tv' ? 'tv' : 'movie';
        const tmdbId = Number(linha.tmdb_id);
        const titulo = mapaTitulos.get(`${mediaType}:${tmdbId}`);
        const detalhes = extrairDetalhesTitulo(titulo?.details);
        const seasonCountBanco = normalizarNumero(titulo?.season_count);

        return {
          id: String(linha.id),
          mediaType,
          tmdbId,
          seasonNumber: normalizarNumero(linha.season_number),
          title:
            typeof titulo?.title === 'string' && titulo.title.trim().length > 0
              ? titulo.title
              : `Título #${tmdbId}`,
          year: normalizarNumero(titulo?.year),
          posterPath: typeof titulo?.poster_path === 'string' ? titulo.poster_path : null,
          watchedOn: String(linha.watched_on),
          score: normalizarNumero(linha.score),
          scoreStory: normalizarNumero(linha.score_story),
          scoreActing: normalizarNumero(linha.score_acting),
          scoreAudiovisual: normalizarNumero(linha.score_audiovisual),
          runtimeMinutes: detalhes.runtimeMinutes,
          seasonCount: seasonCountBanco ?? detalhes.seasonCount,
          genres: detalhes.genres,
        };
      });

      return { entradas, selos };
    },

    async buscarDuracoesTemporadas(chaves) {
      const mapa = new Map<string, RegistroDuracaoTemporadaBanco>();
      if (chaves.length === 0) return mapa;

      const tmdbIds = [...new Set(chaves.map((c) => c.tmdbId))];
      const { data, error } = await admin
        .from('season_runtimes')
        .select(
          'tmdb_id, season_number, minutos, episodios_com_duracao, episodios, fetched_at',
        )
        .in('tmdb_id', tmdbIds);

      if (error) {
        console.error('Erro ao buscar season_runtimes:', error);
        return mapa;
      }

      const desejadas = new Set(
        chaves.map((c) => chaveDuracaoTemporada(c.tmdbId, c.seasonNumber)),
      );
      for (const row of (data ?? []) as Record<string, unknown>[]) {
        const tmdbId = Number(row.tmdb_id);
        const seasonNumber = Number(row.season_number);
        const chave = chaveDuracaoTemporada(tmdbId, seasonNumber);
        if (!desejadas.has(chave)) continue;
        mapa.set(chave, {
          tmdbId,
          seasonNumber,
          minutos: Number(row.minutos),
          episodiosComDuracao: Number(row.episodios_com_duracao),
          episodios: Number(row.episodios),
          fetchedAt: String(row.fetched_at),
        });
      }

      return mapa;
    },

    async salvarDuracoesTemporadas(registros) {
      if (registros.length === 0) return;

      const linhas = registros.map((r) => ({
        tmdb_id: r.tmdbId,
        season_number: r.seasonNumber,
        minutos: Math.max(0, Math.round(r.minutos)),
        episodios_com_duracao: Math.max(0, Math.round(r.episodiosComDuracao)),
        episodios: Math.max(
          Math.max(0, Math.round(r.episodiosComDuracao)),
          Math.round(r.episodios),
        ),
        fetched_at: r.fetchedAt,
      }));

      const { error } = await admin
        .from('season_runtimes')
        .upsert(linhas, { onConflict: 'tmdb_id,season_number' });

      if (error) {
        console.error('Erro ao salvar season_runtimes:', error);
      }
    },
  };
}

/** Executa as ações da Edge Function `reprise` para o usuário autenticado. */
export async function processarReprise(
  userId: string,
  pedido: {
    action?: unknown;
    tipo?: unknown;
    inicio?: unknown;
    fora?: unknown;
  },
  opcoes: OpcoesProcessarReprise = {},
): Promise<RespostaReprise> {
  const actionRaw = pedido.action === undefined ? 'abrir' : pedido.action;
  if (
    actionRaw !== 'abrir' &&
    actionRaw !== 'conferir_datas' &&
    actionRaw !== 'listar_lotes' &&
    actionRaw !== 'marcar_vista'
  ) {
    throw new ErroFuncao('invalid_action', 400);
  }
  const action: AcaoReprise = actionRaw;

  const tipo = typeof pedido.tipo === 'string' ? pedido.tipo : '';
  const inicioRaw = typeof pedido.inicio === 'string' ? pedido.inicio : '';
  const periodo = interpretarPeriodoReprise(tipo, inicioRaw);
  if (!periodo) {
    throw new ErroFuncao('invalid_period', 400);
  }

  const agora = opcoes.agora ?? new Date();
  if (!periodoJaFechou(periodo, agora)) {
    throw new ErroFuncao('period_not_closed', 400);
  }

  const repo = opcoes.repo ?? criarRepoPadrao();
  const token =
    opcoes.tmdbToken !== undefined
      ? opcoes.tmdbToken
      : (Deno.env.get('TMDB_READ_TOKEN') ?? '');

  if (action === 'marcar_vista') {
    const atualizada = await repo.marcarVista({
      userId,
      tipo: periodo.tipo,
      inicio: periodo.inicio,
      vistaEm: agora.toISOString(),
    });
    if (!atualizada) {
      throw new ErroFuncao('reprise_not_found', 404);
    }
    return formatarResposta(atualizada, []);
  }

  if (action === 'listar_lotes') {
    const existente = await repo.buscarReprise(userId, periodo.tipo, periodo.inicio);
    if (!existente) {
      throw new ErroFuncao('reprise_not_found', 404);
    }
    const { entradas } = await repo.listarEntradasESelos(
      userId,
      periodo.inicio,
      periodo.fim,
    );
    const diasEmLote = montarDiasEmLoteDetalhados(entradas, periodo);
    return formatarResposta(
      existente,
      diasEmLote,
      deduplicarEntradasSerie(entradas).length,
    );
  }

  if (action === 'conferir_datas') {
    if (!Array.isArray(pedido.fora)) {
      throw new ErroFuncao('invalid_fora', 400);
    }
    const foraSolicitados: string[] = [];
    for (const item of pedido.fora) {
      if (typeof item !== 'string' || !UUID_REGEX.test(item.trim())) {
        throw new ErroFuncao('invalid_fora', 400);
      }
      foraSolicitados.push(item.trim());
    }

    const existente = await repo.buscarReprise(userId, periodo.tipo, periodo.inicio);

    const { entradas, selos } = await repo.listarEntradasESelos(
      userId,
      periodo.inicio,
      periodo.fim,
    );
    const idsDoPeriodo = new Set(entradas.map((e) => e.id));
    const foraValidos = [
      ...new Set(foraSolicitados.filter((id) => idsDoPeriodo.has(id))),
    ];

    const duracoesTemporadas = await resolverDuracoesTemporadas(
      entradas,
      periodo,
      foraValidos,
      repo,
      { token, fetchImpl: opcoes.fetchImpl, agora },
    );
    const dados = calcularReprise(periodo, entradas, {
      duracoesTemporadas,
      selos,
      fora: foraValidos,
    });
    const agoraIso = agora.toISOString();

    if (existente) {
      const atualizada = await repo.atualizarDatasConferidas({
        userId,
        tipo: periodo.tipo,
        inicio: periodo.inicio,
        dados,
        fora: foraValidos,
        datasConferidasEm: agoraIso,
      });
      if (!atualizada) {
        throw new ErroFuncao('database_error', 500);
      }
      return formatarResposta(atualizada, []);
    }

    const salva = await repo.inserirRepriseSeNova({
      userId,
      tipo: periodo.tipo,
      inicio: periodo.inicio,
      dados,
      fora: foraValidos,
      datasConferidasEm: agoraIso,
    });
    return formatarResposta(salva, []);
  }

  // action === 'abrir'
  const existente = await repo.buscarReprise(userId, periodo.tipo, periodo.inicio);
  if (existente) {
    if (existente.datasConferidasEm !== null) {
      return formatarResposta(existente, []);
    }
    const { entradas } = await repo.listarEntradasESelos(
      userId,
      periodo.inicio,
      periodo.fim,
    );
    const diasEmLote = montarDiasEmLoteDetalhados(entradas, periodo);
    return formatarResposta(existente, diasEmLote);
  }

  const { entradas, selos } = await repo.listarEntradasESelos(
    userId,
    periodo.inicio,
    periodo.fim,
  );
  const duracoesTemporadas = await resolverDuracoesTemporadas(
    entradas,
    periodo,
    undefined,
    repo,
    { token, fetchImpl: opcoes.fetchImpl, agora },
  );
  const dados = calcularReprise(periodo, entradas, { duracoesTemporadas, selos });
  const diasEmLote = montarDiasEmLoteDetalhados(entradas, periodo);
  const datasConferidasEm = diasEmLote.length === 0 ? agora.toISOString() : null;

  const salva = await repo.inserirRepriseSeNova({
    userId,
    tipo: periodo.tipo,
    inicio: periodo.inicio,
    dados,
    fora: [],
    datasConferidasEm,
  });

  return formatarResposta(salva, salva.datasConferidasEm === null ? diasEmLote : []);
}

/** Handler HTTP principal da Edge Function `reprise`. */
export async function handler(req: Request): Promise<Response> {
  const cors = responderCors(req);
  if (cors) return cors;

  if (req.method !== 'POST') {
    return erroResposta('method_not_allowed', 405);
  }

  try {
    const usuario = await exigirUsuario(req);

    let body: Record<string, unknown>;
    try {
      const parsed = await req.json();
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new ErroFuncao('invalid_json', 400);
      }
      body = parsed as Record<string, unknown>;
    } catch (err) {
      if (err instanceof ErroFuncao) throw err;
      throw new ErroFuncao('invalid_json', 400);
    }

    const resultado = await processarReprise(usuario.id, {
      action: body.action,
      tipo: body.tipo,
      inicio: body.inicio,
      fora: body.fora,
    });
    return jsonResposta(resultado, 200);
  } catch (err) {
    if (err instanceof ErroFuncao) {
      return erroResposta(err.code, err.status);
    }
    console.error('Erro inesperado na Edge Function reprise:', err);
    return erroResposta('internal_error', 500);
  }
}

if (import.meta.main) {
  Deno.serve(handler);
}
