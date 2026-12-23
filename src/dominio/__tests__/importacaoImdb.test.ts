import { lerCsvImdb, resumirPrevia } from '../importacaoImdb';

const CABECALHO = 'Const,Your Rating,Date Rated,Title,Title Type,Year';
const csv = (...linhas: string[]) => [CABECALHO, ...linhas].join('\r\n');

describe('lerCsvImdb', () => {
  it('lê notas com BOM, aspas, vírgula e quebra de linha no campo', () => {
    const texto =
      '\uFEFF' +
      csv(
        'tt0000001,8,2025-01-31,"Um, ""dois""\ne três",Filme,2001',
        'tt0000002,10,2024-12-01,Série X,Série de TV,2020',
      ) +
      '\r\n';

    expect(lerCsvImdb(texto, 'ratings')).toEqual({
      linhas: [
        {
          imdbId: 'tt0000001',
          titulo: 'Um, "dois"\ne três',
          nota: 8,
          data: '2025-01-31',
          episodio: false,
        },
        {
          imdbId: 'tt0000002',
          titulo: 'Série X',
          nota: 10,
          data: '2024-12-01',
          episodio: false,
        },
      ],
      erros: [],
    });
  });

  it('acha as colunas pelo nome, em qualquer ordem', () => {
    const r = lerCsvImdb('Title,Const\nX,tt0000003', 'watchlist');
    expect(r?.linhas).toEqual([
      { imdbId: 'tt0000003', titulo: 'X', nota: null, data: null, episodio: false },
    ]);
  });

  it('devolve null sem a coluna de id', () => {
    expect(lerCsvImdb('Nome,Ano\nX,2000', 'ratings')).toBeNull();
    expect(lerCsvImdb('', 'list')).toBeNull();
  });

  it('pula id inválido e nota fora de 1 a 10, com o número da linha', () => {
    const r = lerCsvImdb(
      csv(
        'abc,8,2025-01-01,Ruim,Filme,2000',
        'tt0000004,0,2025-01-01,Zero,Filme,2000',
        'tt0000005,11,2025-01-01,Onze,Filme,2000',
      ),
      'ratings',
    );
    expect(r?.linhas).toEqual([]);
    expect(r?.erros).toEqual([
      { linha: 2, titulo: 'Ruim', motivo: 'Id do IMDb inválido' },
      { linha: 3, titulo: 'Zero', motivo: 'Nota fora de 1 a 10' },
      { linha: 4, titulo: 'Onze', motivo: 'Nota fora de 1 a 10' },
    ]);
  });

  it('marca episódios e conta linha repetida uma vez', () => {
    const r = lerCsvImdb(
      csv(
        'tt0000006,7,2025-01-01,Ep,Episódio de TV,2000',
        'tt0000006,7,2025-01-01,Ep,Episódio de TV,2000',
        'tt0000007,7,2025-01-01,Ep2,TV Episode,2000',
      ),
      'ratings',
    );
    expect(r?.linhas.map((l) => [l.imdbId, l.episodio])).toEqual([
      ['tt0000006', true],
      ['tt0000007', true],
    ]);
  });
});

test('resumirPrevia separa títulos de episódios', () => {
  const linha = { imdbId: 'tt1', titulo: 'X', nota: 8, data: null, episodio: false };
  expect(resumirPrevia([linha, { ...linha, imdbId: 'tt2', episodio: true }])).toEqual({
    titulos: 1,
    episodios: 1,
  });
});
