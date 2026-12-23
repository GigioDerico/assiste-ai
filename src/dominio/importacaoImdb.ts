export type TipoImportacao = 'ratings' | 'watchlist' | 'list';

export interface LinhaImdb {
  imdbId: string;
  titulo: string;
  nota: number | null;
  /** `AAAA-MM-DD` da nota no IMDb. */
  data: string | null;
  episodio: boolean;
}

export interface ErroLinhaImdb {
  linha: number;
  titulo: string;
  motivo: string;
}

/** CSV com aspas, aspas duplicadas e quebra de linha dentro do campo. */
function separarRegistros(texto: string): string[][] {
  const registros: string[][] = [];
  let registro: string[] = [];
  let campo = '';
  let entreAspas = false;

  for (let i = 0; i < texto.length; i += 1) {
    const c = texto[i];
    if (entreAspas) {
      if (c === '"' && texto[i + 1] === '"') {
        campo += '"';
        i += 1;
      } else if (c === '"') {
        entreAspas = false;
      } else {
        campo += c;
      }
    } else if (c === '"') {
      entreAspas = true;
    } else if (c === ',') {
      registro.push(campo);
      campo = '';
    } else if (c === '\n') {
      registros.push([...registro, campo]);
      registro = [];
      campo = '';
    } else if (c !== '\r') {
      campo += c;
    }
  }
  if (campo || registro.length) {
    registros.push([...registro, campo]);
  }
  return registros;
}

/** `null` quando o arquivo não tem a coluna de id do IMDb. */
export function lerCsvImdb(
  texto: string,
  tipo: TipoImportacao,
): { linhas: LinhaImdb[]; erros: ErroLinhaImdb[] } | null {
  const [cabecalho = [], ...registros] = separarRegistros(texto.replace(/^\uFEFF/, ''));
  const coluna = (nome: string) => cabecalho.findIndex((c) => c.trim() === nome);
  const iId = coluna('Const');
  if (iId < 0) {
    return null;
  }
  const iTitulo = coluna('Title');
  const iTipo = coluna('Title Type');
  const iNota = coluna('Your Rating');
  const iData = coluna('Date Rated');

  const linhas: LinhaImdb[] = [];
  const erros: ErroLinhaImdb[] = [];
  const vistos = new Set<string>();

  registros.forEach((registro, indice) => {
    if (registro.every((c) => !c.trim())) {
      return;
    }
    const valor = (i: number) => (i < 0 ? '' : (registro[i] ?? '').trim());
    const imdbId = valor(iId);
    const titulo = valor(iTitulo) || imdbId;
    const falhar = (motivo: string) => erros.push({ linha: indice + 2, titulo, motivo });

    if (!/^tt\d+$/.test(imdbId)) {
      falhar('Id do IMDb inválido');
      return;
    }
    if (vistos.has(imdbId)) {
      return;
    }

    let nota: number | null = null;
    let data: string | null = null;
    if (tipo === 'ratings') {
      nota = Number(valor(iNota));
      if (!Number.isInteger(nota) || nota < 1 || nota > 10) {
        falhar('Nota fora de 1 a 10');
        return;
      }
      data = /^\d{4}-\d{2}-\d{2}$/.test(valor(iData)) ? valor(iData) : null;
    }

    vistos.add(imdbId);
    // O IMDb traduz o tipo ("Episódio de TV", "TV Episode").
    linhas.push({
      imdbId,
      titulo,
      nota,
      data,
      episodio: /epis[óo]d/i.test(valor(iTipo)),
    });
  });

  return { linhas, erros };
}

export function resumirPrevia(linhas: LinhaImdb[]) {
  const episodios = linhas.filter((l) => l.episodio).length;
  return { titulos: linhas.length - episodios, episodios };
}
