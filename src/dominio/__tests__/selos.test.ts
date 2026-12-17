import {
  descreverPeriodoRanking,
  formatarContagemSelosTemporada,
  formatarNomesRecomendadores,
  formatarTotalSelosTitulo,
  formatarUltimoSelo,
  ordenarRecomendadores,
  type RecomendadorSelo,
} from '../selos';

describe('domínio/selos', () => {
  test('descreverPeriodoRanking formata Semana, Mês, Ano e Sempre no horário de São Paulo', () => {
    // Quinta-feira, 17 de dezembro de 2026, 15h00 UTC-3 (18h00 UTC)
    const referencia = new Date('2026-12-17T18:00:00Z');

    expect(descreverPeriodoRanking('semana', referencia)).toBe(
      'Selos dados de segunda, 14 de dez., até hoje.',
    );
    expect(descreverPeriodoRanking('mes', referencia)).toBe(
      'Selos dados em dezembro de 2026.',
    );
    expect(descreverPeriodoRanking('ano', referencia)).toBe(
      'Selos dados em 2026.',
    );
    expect(descreverPeriodoRanking('sempre', referencia)).toBe(
      'Todos os selos desde o começo do app.',
    );
  });

  test('formatarUltimoSelo diferencia hoje, ontem e dias anteriores', () => {
    const referencia = new Date('2026-12-17T18:00:00Z');

    expect(formatarUltimoSelo('2026-12-17T14:00:00Z', referencia)).toBe(
      'último hoje',
    );
    expect(formatarUltimoSelo('2026-12-16T20:00:00Z', referencia)).toBe(
      'último ontem',
    );
    expect(formatarUltimoSelo('2026-12-02T15:00:00Z', referencia)).toBe(
      'último em 2 de dez.',
    );
  });

  test('ordenarRecomendadores e formatarNomesRecomendadores colocam o usuário logado primeiro', () => {
    const lista: RecomendadorSelo[] = [
      { userId: 'u2', displayName: 'Ana', avatarUrl: null },
      { userId: 'u1', displayName: 'Giorgio', avatarUrl: null },
      { userId: 'u3', displayName: 'Beto', avatarUrl: null },
      { userId: 'u4', displayName: 'Carla', avatarUrl: null },
    ];

    const ordenada = ordenarRecomendadores(lista, 'u1');
    expect(ordenada.map((r) => r.userId)).toEqual(['u1', 'u2', 'u3', 'u4']);

    expect(formatarNomesRecomendadores(lista, 'u1')).toBe(
      'Você, Ana e mais 2',
    );
    expect(formatarNomesRecomendadores(lista.slice(0, 2), 'u1')).toBe(
      'Você e Ana',
    );
    expect(formatarNomesRecomendadores([lista[1]], 'u99')).toBe('Giorgio');
    expect(formatarNomesRecomendadores([], 'u1')).toBe('');
  });

  test('formatarContagemSelosTemporada e formatarTotalSelosTitulo formatam singular e plural', () => {
    expect(formatarContagemSelosTemporada(0, false)).toBe('');
    expect(formatarContagemSelosTemporada(1, false)).toBe('1 selo');
    expect(formatarContagemSelosTemporada(1, true)).toBe('1 selo (seu)');
    expect(formatarContagemSelosTemporada(3, false)).toBe('3 selos');
    expect(formatarContagemSelosTemporada(3, true)).toBe('3 selos, um é seu');

    expect(formatarTotalSelosTitulo(0)).toBe('Seja o primeiro a dar o selo Assiste Aí');
    expect(formatarTotalSelosTitulo(1)).toBe('1 selo Assiste Aí');
    expect(formatarTotalSelosTitulo(4)).toBe('4 selos Assiste Aí');
  });
});
