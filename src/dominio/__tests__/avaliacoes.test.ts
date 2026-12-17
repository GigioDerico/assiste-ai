import {
  dataHojeIso,
  formatarDataCurtaPtBr,
  MAX_COMENTARIO_CARACTERES,
  validarDataIso,
  validarEntradaNota,
} from '../avaliacoes';

describe('domínio/avaliacoes', () => {
  test('dataHojeIso formata a data local em YYYY-MM-DD', () => {
    const referencia = new Date(2026, 11, 17, 23, 55, 0);
    expect(dataHojeIso(referencia)).toBe('2026-12-17');
  });

  test('validarDataIso valida calendário real e rejeita datas futuras ou inválidas', () => {
    const hoje = dataHojeIso();

    expect(validarDataIso(hoje)).toBe(true);
    expect(validarDataIso('2024-02-29')).toBe(true);
    expect(validarDataIso('2025-02-29')).toBe(false);
    expect(validarDataIso('2026-02-30')).toBe(false);
    expect(validarDataIso('2026-13-01')).toBe(false);
    expect(validarDataIso('17/12/2026')).toBe(false);
    expect(validarDataIso('2099-01-01')).toBe(false);
  });

  test('validarEntradaNota aceita entradas válidas e rejeita nota nula, fora de 1..10, comentário longo e temporada em filme', () => {
    const hoje = dataHojeIso();

    expect(
      validarEntradaNota({
        nota: 9,
        comentario: 'Excelente filme.',
        dataIso: hoje,
        mediaType: 'movie',
        temporada: null,
      }),
    ).toEqual({ ok: true });

    expect(
      validarEntradaNota({
        nota: 8,
        comentario: '',
        dataIso: hoje,
        mediaType: 'tv',
        temporada: 2,
      }),
    ).toEqual({ ok: true });

    expect(
      validarEntradaNota({
        nota: null,
        comentario: '',
        dataIso: hoje,
        mediaType: 'movie',
        temporada: null,
      }),
    ).toEqual({ ok: false, erro: 'Escolha uma nota de 1 a 10.' });

    expect(
      validarEntradaNota({
        nota: 11,
        comentario: '',
        dataIso: hoje,
        mediaType: 'movie',
        temporada: null,
      }),
    ).toEqual({ ok: false, erro: 'Escolha uma nota de 1 a 10.' });

    expect(
      validarEntradaNota({
        nota: 7.5,
        comentario: '',
        dataIso: hoje,
        mediaType: 'movie',
        temporada: null,
      }),
    ).toEqual({ ok: false, erro: 'Escolha uma nota de 1 a 10.' });

    expect(
      validarEntradaNota({
        nota: 8,
        comentario: 'a'.repeat(MAX_COMENTARIO_CARACTERES + 1),
        dataIso: hoje,
        mediaType: 'movie',
        temporada: null,
      }),
    ).toEqual({
      ok: false,
      erro: 'O comentário deve ter no máximo 5.000 caracteres.',
    });

    expect(
      validarEntradaNota({
        nota: 8,
        comentario: '',
        dataIso: hoje,
        mediaType: 'movie',
        temporada: 1,
      }),
    ).toEqual({ ok: false, erro: 'Temporada não se aplica a filmes.' });

    expect(
      validarEntradaNota({
        nota: 8,
        comentario: '',
        dataIso: '2099-12-31',
        mediaType: 'movie',
        temporada: null,
      }),
    ).toEqual({
      ok: false,
      erro: 'Informe uma data válida no formato AAAA-MM-DD (não futura).',
    });
  });

  test('formatarDataCurtaPtBr retorna "hoje" para a data atual e abrevia datas anteriores', () => {
    expect(formatarDataCurtaPtBr('2026-12-17', '2026-12-17')).toBe('hoje');
    expect(formatarDataCurtaPtBr('2026-12-16', '2026-12-17')).toBe('16 de dez.');
    expect(formatarDataCurtaPtBr('2024-05-03', '2026-12-17')).toBe('3 de mai. de 2024');
  });
});
