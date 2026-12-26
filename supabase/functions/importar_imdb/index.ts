import { createClient } from 'npm:@supabase/supabase-js@2';

import { criarClienteAdmin, exigirUsuario } from '../_shared/auth.ts';
import {
  ErroFuncao,
  erroResposta,
  jsonResposta,
  responderCors,
} from '../_shared/cors.ts';

const MAX_LINHAS = 50;
const MAX_TITULO = 300;
const CONSULTAS_SIMULTANEAS = 5;
const TIMEOUT_MS = 8000;

type Midia = 'movie' | 'tv';

interface Linha {
  imdbId: string;
  titulo: string;
  nota: number | null;
  data: string | null;
}

interface Mapeado {
  imdb_id: string;
  media_type: Midia | null;
  tmdb_id: number | null;
  kind: 'movie' | 'tv' | 'episode' | 'not_found';
}

interface Alvo {
  media_type: Midia;
  tmdb_id: number;
  linha: Linha;
}

const chave = (m: Midia, id: number) => `${m}:${id}`;

function lerPedido(corpo: unknown) {
  const p = (corpo ?? {}) as Record<string, unknown>;
  const linhas = p.linhas as Linha[];
  const valida = (l: Linha) =>
    /^tt\d{1,12}$/.test(l?.imdbId ?? '') &&
    typeof l.titulo === 'string' &&
    (l.nota === null || (Number.isInteger(l.nota) && l.nota >= 1 && l.nota <= 10)) &&
    (l.data === null || /^\d{4}-\d{2}-\d{2}$/.test(l.data));

  if (
    typeof p.importId !== 'string' ||
    !Array.isArray(linhas) ||
    linhas.length < 1 ||
    linhas.length > MAX_LINHAS ||
    !linhas.every(valida)
  ) {
    throw new ErroFuncao('invalid_request', 400);
  }
  return {
    importId: p.importId,
    substituir: p.substituir === true,
    ultimo: p.ultimo === true,
    linhas,
  };
}

async function consultarTmdb(imdbId: string): Promise<Mapeado> {
  const resposta = await fetch(
    `https://api.themoviedb.org/3/find/${imdbId}?external_source=imdb_id`,
    {
      headers: {
        Authorization: `Bearer ${(Deno.env.get('TMDB_READ_TOKEN') ?? '').trim()}`,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    },
  );
  // Falha do TMDB derruba o lote: guardar "not_found" aqui seria permanente.
  if (!resposta.ok) {
    throw new ErroFuncao('tmdb_unavailable', 502);
  }
  const dados = await resposta.json();
  const filme = dados.movie_results?.[0];
  const serie = dados.tv_results?.[0];
  if (filme) {
    return { imdb_id: imdbId, media_type: 'movie', tmdb_id: filme.id, kind: 'movie' };
  }
  if (serie) {
    return { imdb_id: imdbId, media_type: 'tv', tmdb_id: serie.id, kind: 'tv' };
  }
  const kind = dados.tv_episode_results?.length ? 'episode' : 'not_found';
  return { imdb_id: imdbId, media_type: null, tmdb_id: null, kind };
}

async function resolver(ids: string[]): Promise<Map<string, Mapeado>> {
  const admin = criarClienteAdmin();
  const { data, error } = await admin
    .from('imdb_map')
    .select('imdb_id, media_type, tmdb_id, kind')
    .in('imdb_id', ids);
  if (error) {
    throw new ErroFuncao('database_error', 500);
  }
  const mapa = new Map(((data ?? []) as Mapeado[]).map((m) => [m.imdb_id, m]));

  const faltam = ids.filter((id) => !mapa.has(id));
  for (let i = 0; i < faltam.length; i += CONSULTAS_SIMULTANEAS) {
    const achados = await Promise.all(
      faltam.slice(i, i + CONSULTAS_SIMULTANEAS).map(consultarTmdb),
    );
    const { error: erroGravar } = await admin.from('imdb_map').upsert(achados);
    if (erroGravar) {
      console.error('Erro ao gravar imdb_map:', erroGravar);
    }
    for (const achado of achados) {
      mapa.set(achado.imdb_id, achado);
    }
  }
  return mapa;
}

/** Grava com o token da pessoa: a RLS continua valendo. */
async function gravar(
  autorizacao: string,
  userId: string,
  destino: string,
  substituir: boolean,
  alvos: Alvo[],
): Promise<{ media_type: Midia; tmdb_id: number }[]> {
  if (alvos.length === 0) {
    return [];
  }
  const cliente = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ?? '',
    {
      global: { headers: { Authorization: autorizacao } },
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );

  const { data: entradas, error } = await cliente
    .from('watch_entries')
    .select('media_type, tmdb_id, score, season_number')
    .eq('user_id', userId)
    .in(
      'tmdb_id',
      alvos.map((a) => a.tmdb_id),
    );
  if (error) {
    throw new ErroFuncao('database_error', 500);
  }
  const assistidos = new Set<string>();
  // Nota do registro do filme ou da série inteira (sem temporada).
  const notaNoApp = new Map<string, number | null>();
  for (const e of entradas ?? []) {
    assistidos.add(chave(e.media_type, e.tmdb_id));
    if (e.season_number === null) {
      notaNoApp.set(chave(e.media_type, e.tmdb_id), e.score);
    }
  }

  const base = (a: Alvo) => ({
    user_id: userId,
    media_type: a.media_type,
    tmdb_id: a.tmdb_id,
  });

  async function upsert(
    tabela: 'watch_entries' | 'watchlist',
    linhas: Record<string, unknown>[],
    ignorar: boolean,
  ) {
    if (linhas.length === 0) {
      return [];
    }
    const conflito =
      tabela === 'watchlist'
        ? 'user_id,media_type,tmdb_id'
        : 'user_id,media_type,tmdb_id,season_number';
    const { data, error: erro } = await cliente
      .from(tabela)
      .upsert(linhas, { onConflict: conflito, ignoreDuplicates: ignorar })
      .select('media_type, tmdb_id');
    if (erro) {
      throw new ErroFuncao('database_error', 500);
    }
    return (data ?? []) as { media_type: Midia; tmdb_id: number }[];
  }

  if (destino === 'watchlist') {
    const novos = alvos.filter((a) => !assistidos.has(chave(a.media_type, a.tmdb_id)));
    return upsert('watchlist', novos.map(base), true);
  }

  const hoje = new Date().toISOString().slice(0, 10);
  const linhaAssistido = (a: Alvo) => ({
    ...base(a),
    season_number: null,
    score: a.linha.nota,
    watched_on: a.linha.data ?? hoje,
  });
  // Sem nota no arquivo nunca substitui: apagaria a nota dada no app.
  const trocar: Alvo[] = [];
  const completar: Alvo[] = [];
  const criar: Alvo[] = [];
  for (const a of alvos) {
    const k = chave(a.media_type, a.tmdb_id);
    if (a.linha.nota === null) {
      if (!assistidos.has(k)) criar.push(a);
    } else if (substituir) {
      trocar.push(a);
    } else if (!notaNoApp.has(k)) {
      criar.push(a);
    } else if (notaNoApp.get(k) === null) {
      completar.push(a);
    }
  }
  return [
    ...(await upsert('watch_entries', trocar.map(linhaAssistido), false)),
    // Já assistido sem nota: entra só a nota, a data do app fica.
    ...(await upsert(
      'watch_entries',
      completar.map((a) => ({ ...base(a), season_number: null, score: a.linha.nota })),
      false,
    )),
    ...(await upsert('watch_entries', criar.map(linhaAssistido), true)),
  ];
}

export async function handler(req: Request): Promise<Response> {
  const cors = responderCors(req);
  if (cors) return cors;

  try {
    if (req.method !== 'POST') {
      throw new ErroFuncao('method_not_allowed', 405);
    }
    const usuario = await exigirUsuario(req);
    const pedido = lerPedido(await req.json().catch(() => null));

    const admin = criarClienteAdmin();
    const { data: importacao } = await admin
      .from('imdb_imports')
      .select('destination, imported, skipped, failed')
      .eq('id', pedido.importId)
      .eq('user_id', usuario.id)
      .maybeSingle();
    if (!importacao) {
      throw new ErroFuncao('not_found', 404);
    }

    const { data: dentroDaCota, error: erroCota } = await admin.rpc(
      'consumir_cota_importacao',
      { p_usuario: usuario.id, p_linhas: pedido.linhas.length },
    );
    if (erroCota) {
      throw new ErroFuncao('database_error', 500);
    }
    if (!dentroDaCota) {
      throw new ErroFuncao('daily_limit_reached', 429);
    }

    const mapa = await resolver([...new Set(pedido.linhas.map((l) => l.imdbId))]);

    let pulados = 0;
    const falhas: { imdbId: string; titulo: string; motivo: string }[] = [];
    // Dois ids do IMDb podem cair no mesmo título do TMDB.
    const alvos = new Map<string, Alvo>();
    for (const linha of pedido.linhas) {
      const m = mapa.get(linha.imdbId);
      if (m?.media_type && m.tmdb_id) {
        const k = chave(m.media_type, m.tmdb_id);
        if (alvos.has(k)) {
          pulados += 1;
        } else {
          alvos.set(k, { media_type: m.media_type, tmdb_id: m.tmdb_id, linha });
        }
      } else if (m?.kind === 'episode') {
        pulados += 1;
      } else {
        falhas.push({
          imdbId: linha.imdbId,
          titulo: linha.titulo.slice(0, MAX_TITULO),
          motivo: 'Não encontrado no TMDB',
        });
      }
    }

    const gravados = await gravar(
      req.headers.get('Authorization') ?? '',
      usuario.id,
      importacao.destination,
      pedido.substituir,
      [...alvos.values()],
    );
    pulados += alvos.size - gravados.length;

    await admin
      .from('imdb_imports')
      .update({
        imported: (importacao.imported ?? 0) + gravados.length,
        skipped: (importacao.skipped ?? 0) + pulados,
        failed: [...(importacao.failed ?? []), ...falhas],
        ...(pedido.ultimo
          ? { status: 'done', finished_at: new Date().toISOString() }
          : {}),
      })
      .eq('id', pedido.importId);

    return jsonResposta({
      importados: gravados.map((g) => ({ mediaType: g.media_type, tmdbId: g.tmdb_id })),
      pulados,
      falhas,
    });
  } catch (erro) {
    if (erro instanceof ErroFuncao) {
      return erroResposta(erro.code, erro.status);
    }
    console.error('Erro em importar_imdb:', erro);
    return erroResposta('internal_error', 500);
  }
}

if (import.meta.main) {
  Deno.serve(handler);
}
