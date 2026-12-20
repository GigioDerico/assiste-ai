/** Crédito individual (filme ou série) retornado para a página de pessoa. */
export interface CreditoPessoa {
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  title: string;
  year: number | null;
  role: string;
  posterPath: string | null;
  popularity: number;
  voteCount?: number;
  genreIds?: number[];
  order?: number | null;
  episodeCount?: number | null;
  creditType?: 'cast' | 'crew';
}

/** Dados completos da página de ator, atriz ou profissional de cinema/TV. */
export interface DetalhesPessoa {
  id: number;
  name: string;
  department: string;
  birthday: string | null;
  placeOfBirth: string | null;
  profilePath: string | null;
  biography: string;
  biographyNeedsTranslation: boolean;
  credits: CreditoPessoa[];
}

const MESES_PT_BR = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const;

const LIMITE_CONHECIDO_POR = 3;
const GENERO_DOCUMENTARIO = 99;
const GENERO_NOTICIAS = 10763;
const GENERO_REALITY = 10764;
const GENERO_TALK_SHOW = 10767;

function formatarDataNascimentoPtBr(birthday: string | null): string | null {
  if (!birthday) {
    return null;
  }

  const correspondencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthday.trim());
  if (!correspondencia) {
    return null;
  }

  const ano = Number.parseInt(correspondencia[1], 10);
  const mes = Number.parseInt(correspondencia[2], 10);
  const dia = Number.parseInt(correspondencia[3], 10);

  if (mes < 1 || mes > 12 || dia < 1 || dia > 31 || !Number.isFinite(ano)) {
    return null;
  }

  return `${dia} de ${MESES_PT_BR[mes - 1]} de ${ano}`;
}

function combinarPapeis(papelAtual: string, novoPapel: string): string {
  const atualLimpo = papelAtual.trim();
  const novoLimpo = novoPapel.trim();

  if (!atualLimpo) {
    return novoLimpo;
  }
  if (!novoLimpo) {
    return atualLimpo;
  }

  const partes = atualLimpo.split(' · ').map((p) => p.trim());
  if (partes.some((p) => p.toLowerCase() === novoLimpo.toLowerCase())) {
    return atualLimpo;
  }

  return `${atualLimpo} · ${novoLimpo}`;
}

function menorOrdem(a?: number | null, b?: number | null): number | null {
  const validoA = typeof a === 'number' && Number.isFinite(a);
  const validoB = typeof b === 'number' && Number.isFinite(b);
  if (validoA && validoB) {
    return Math.min(a, b);
  }
  if (validoA) {
    return a;
  }
  if (validoB) {
    return b;
  }
  return null;
}

function maiorNumero(a?: number | null, b?: number | null): number | null {
  const validoA = typeof a === 'number' && Number.isFinite(a);
  const validoB = typeof b === 'number' && Number.isFinite(b);
  if (validoA && validoB) {
    return Math.max(a, b);
  }
  if (validoA) {
    return a;
  }
  if (validoB) {
    return b;
  }
  return null;
}

/** Identifica aparições não-ficcionais (talk shows, notícias, podcasts, arquivo e papel "Self"). */
export function ehAparicaoNaoFiccional(credito: CreditoPessoa): boolean {
  const generos = credito.genreIds ?? [];
  if (generos.includes(GENERO_TALK_SHOW) || generos.includes(GENERO_NOTICIAS)) {
    return true;
  }

  if (credito.creditType !== 'crew') {
    const papel = credito.role.trim();
    const papelNorm = papel.toLowerCase();

    if (/^(self|himself|herself|ele mesmo|ela mesma|guest|host)\b/i.test(papelNorm)) {
      return true;
    }
    if (/\((self|archive footage)\)/i.test(papelNorm)) {
      return true;
    }
    if (
      generos.includes(GENERO_DOCUMENTARIO) &&
      (!papelNorm || /uncredited/i.test(papelNorm))
    ) {
      return true;
    }
  }

  return false;
}

/** Formata departamento, data de nascimento por extenso em pt-BR e local de origem. */
export function formatarNascimento(
  departamento: string,
  birthday: string | null,
  placeOfBirth: string | null,
): string {
  const funcao = departamento.trim() || 'Artista';
  const dataFormatada = formatarDataNascimentoPtBr(birthday);
  const local = placeOfBirth?.trim() ?? '';

  if (dataFormatada && local) {
    return `${funcao} · nasceu em ${dataFormatada}, em ${local}`;
  }
  if (dataFormatada) {
    return `${funcao} · nasceu em ${dataFormatada}`;
  }
  if (local) {
    return `${funcao} · ${local}`;
  }
  return funcao;
}

/**
 * Filtra aparições não-ficcionais (talk shows/Self quando há obras ficcionais),
 * deduplica créditos repetidos `(mediaType, tmdbId)` e ordena do mais novo ao mais antigo.
 */
export function organizarFilmografia(
  creditos: readonly CreditoPessoa[],
): CreditoPessoa[] {
  const possuiFiccionais = creditos.some((c) => !ehAparicaoNaoFiccional(c));
  const base = possuiFiccionais
    ? creditos.filter((c) => !ehAparicaoNaoFiccional(c))
    : creditos;

  const mapa = new Map<string, CreditoPessoa>();

  for (const credito of base) {
    const chave = `${credito.mediaType}:${credito.tmdbId}`;
    const existente = mapa.get(chave);

    if (!existente) {
      mapa.set(chave, { ...credito });
      continue;
    }

    mapa.set(chave, {
      ...existente,
      year: existente.year ?? credito.year,
      posterPath: existente.posterPath ?? credito.posterPath,
      role: combinarPapeis(existente.role, credito.role),
      popularity: Math.max(existente.popularity, credito.popularity),
      voteCount: maiorNumero(existente.voteCount, credito.voteCount) ?? undefined,
      genreIds:
        existente.genreIds && existente.genreIds.length > 0
          ? existente.genreIds
          : credito.genreIds,
      order: menorOrdem(existente.order, credito.order),
      episodeCount: maiorNumero(existente.episodeCount, credito.episodeCount),
      creditType:
        existente.creditType === 'cast' || credito.creditType === 'cast'
          ? 'cast'
          : (existente.creditType ?? credito.creditType),
    });
  }

  return Array.from(mapa.values()).sort((a, b) => {
    const anoA = typeof a.year === 'number' && Number.isFinite(a.year) ? a.year : -1;
    const anoB = typeof b.year === 'number' && Number.isFinite(b.year) ? b.year : -1;

    if (anoA !== anoB) {
      return anoB - anoA;
    }

    if (b.popularity !== a.popularity) {
      return b.popularity - a.popularity;
    }

    return a.title.localeCompare(b.title, 'pt-BR');
  });
}

function pontuacaoConhecidoPor(credito: CreditoPessoa, usarVoteCount: boolean): number {
  if (!usarVoteCount) {
    return credito.popularity;
  }

  const votos = credito.voteCount ?? 0;
  let multOrdem = 1;
  if (typeof credito.order === 'number' && Number.isFinite(credito.order)) {
    if (credito.order === 0) {
      multOrdem = 1.6;
    } else if (credito.order <= 2) {
      multOrdem = 1.35;
    } else if (credito.order <= 5) {
      multOrdem = 1.1;
    } else if (credito.order > 10) {
      multOrdem = 0.65;
    }
  }

  let multEpisodios = 1;
  if (
    credito.mediaType === 'tv' &&
    typeof credito.episodeCount === 'number' &&
    credito.episodeCount > 0 &&
    credito.episodeCount <= 2
  ) {
    multEpisodios = 0.45;
  }

  return votos * multOrdem * multEpisodios + credito.popularity;
}

/**
 * Seleciona até 3 obras únicas mais relevantes para a faixa "Conhecido por",
 * priorizando títulos lançados com alta contagem de votos, capa e protagonismo.
 */
export function selecionarConhecidoPor(
  creditos: readonly CreditoPessoa[],
): CreditoPessoa[] {
  const deduplicados = organizarFilmografia(creditos);
  const temVotos = deduplicados.some((c) => (c.voteCount ?? 0) > 0);

  const candidatosPrincipais = deduplicados.filter((c) => {
    const generos = c.genreIds ?? [];
    if (generos.includes(GENERO_DOCUMENTARIO) || generos.includes(GENERO_REALITY)) {
      return false;
    }
    if (/\(uncredited\)/i.test(c.role)) {
      return false;
    }
    if (temVotos && typeof c.voteCount === 'number' && c.voteCount === 0) {
      return false;
    }
    return true;
  });

  const baseOrdenacao =
    candidatosPrincipais.length >= LIMITE_CONHECIDO_POR || candidatosPrincipais.length > 0
      ? candidatosPrincipais
      : deduplicados;

  return [...baseOrdenacao]
    .sort((a, b) => {
      const temCapaA = a.posterPath ? 1 : 0;
      const temCapaB = b.posterPath ? 1 : 0;
      if (temCapaA !== temCapaB) {
        return temCapaB - temCapaA;
      }

      const pontuacaoA = pontuacaoConhecidoPor(a, temVotos);
      const pontuacaoB = pontuacaoConhecidoPor(b, temVotos);
      if (pontuacaoB !== pontuacaoA) {
        return pontuacaoB - pontuacaoA;
      }

      const anoA = typeof a.year === 'number' && Number.isFinite(a.year) ? a.year : 0;
      const anoB = typeof b.year === 'number' && Number.isFinite(b.year) ? b.year : 0;
      return anoB - anoA;
    })
    .slice(0, LIMITE_CONHECIDO_POR);
}
