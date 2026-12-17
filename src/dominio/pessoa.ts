/** Crédito individual (filme ou série) retornado para a página de pessoa. */
export interface CreditoPessoa {
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  title: string;
  year: number | null;
  role: string;
  posterPath: string | null;
  popularity: number;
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

/** Deduplica créditos repetidos `(mediaType, tmdbId)` e ordena do mais novo ao mais antigo. */
export function organizarFilmografia(creditos: readonly CreditoPessoa[]): CreditoPessoa[] {
  const mapa = new Map<string, CreditoPessoa>();

  for (const credito of creditos) {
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

/** Seleciona até 3 obras únicas mais relevantes para a faixa "Conhecido por". */
export function selecionarConhecidoPor(creditos: readonly CreditoPessoa[]): CreditoPessoa[] {
  const deduplicados = organizarFilmografia(creditos);

  return [...deduplicados]
    .sort((a, b) => {
      const temCapaA = a.posterPath ? 1 : 0;
      const temCapaB = b.posterPath ? 1 : 0;
      if (temCapaA !== temCapaB) {
        return temCapaB - temCapaA;
      }

      if (b.popularity !== a.popularity) {
        return b.popularity - a.popularity;
      }

      const anoA = typeof a.year === 'number' && Number.isFinite(a.year) ? a.year : 0;
      const anoB = typeof b.year === 'number' && Number.isFinite(b.year) ? b.year : 0;
      return anoB - anoA;
    })
    .slice(0, LIMITE_CONHECIDO_POR);
}
