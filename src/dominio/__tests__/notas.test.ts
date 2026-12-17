import {
  formatarAnosSerie,
  formatarDuracao,
  formatarInteiroNota,
  formatarNotaDecimal,
  formatarPorcentagem,
  formatarVotosImdb,
} from '../notas';

describe('formatarNotaDecimal', () => {
  test('formata números decimais com vírgula e 1 casa decimal', () => {
    expect(formatarNotaDecimal(8.3)).toBe('8,3');
    expect(formatarNotaDecimal(8)).toBe('8,0');
    expect(formatarNotaDecimal(8.36)).toBe('8,4');
  });

  test('retorna traço quando valor é nulo ou inválido', () => {
    expect(formatarNotaDecimal(null)).toBe('–');
    expect(formatarNotaDecimal(Number.NaN)).toBe('–');
    expect(formatarNotaDecimal(Number.POSITIVE_INFINITY)).toBe('–');
  });
});

describe('formatarVotosImdb', () => {
  test('formata milhares, milhões e unidades em português', () => {
    expect(formatarVotosImdb(954120)).toBe('954 mil votos');
    expect(formatarVotosImdb(1200000)).toBe('1,2 mi votos');
    expect(formatarVotosImdb(2000000)).toBe('2 mi votos');
    expect(formatarVotosImdb(850)).toBe('850 votos');
    expect(formatarVotosImdb(1)).toBe('1 voto');
  });

  test('retorna sem votos para nulo, zero ou inválido', () => {
    expect(formatarVotosImdb(null)).toBe('sem votos');
    expect(formatarVotosImdb(0)).toBe('sem votos');
    expect(formatarVotosImdb(-10)).toBe('sem votos');
  });
});

describe('formatarDuracao', () => {
  test('formata horas e minutos corretamente', () => {
    expect(formatarDuracao(181)).toBe('3h01');
    expect(formatarDuracao(90)).toBe('1h30');
    expect(formatarDuracao(120)).toBe('2h00');
    expect(formatarDuracao(45)).toBe('45 min');
  });

  test('retorna string vazia quando nulo ou menor/igual a zero', () => {
    expect(formatarDuracao(null)).toBe('');
    expect(formatarDuracao(0)).toBe('');
    expect(formatarDuracao(-15)).toBe('');
  });
});

describe('formatarAnosSerie', () => {
  test('formata intervalo de anos e temporadas no singular e plural', () => {
    expect(formatarAnosSerie(2013, 2022, 6)).toBe('2013 a 2022 · 6 temporadas');
    expect(formatarAnosSerie(2022, null, 1)).toBe('2022 · 1 temporada');
    expect(formatarAnosSerie(2022, 2022, 1)).toBe('2022 · 1 temporada');
  });

  test('lida com campos ausentes sem separadores sobrando', () => {
    expect(formatarAnosSerie(2020, 2023, null)).toBe('2020 a 2023');
    expect(formatarAnosSerie(null, 2023, 2)).toBe('2023 · 2 temporadas');
    expect(formatarAnosSerie(null, null, 3)).toBe('3 temporadas');
    expect(formatarAnosSerie(null, null, null)).toBe('');
  });
});

describe('formatarPorcentagem', () => {
  test('formata porcentagens e trata nulo com traço', () => {
    expect(formatarPorcentagem(93)).toBe('93%');
    expect(formatarPorcentagem(0)).toBe('0%');
    expect(formatarPorcentagem(null)).toBe('–');
  });
});

describe('formatarInteiroNota', () => {
  test('formata inteiros e trata nulo com traço', () => {
    expect(formatarInteiroNota(90)).toBe('90');
    expect(formatarInteiroNota(8)).toBe('8');
    expect(formatarInteiroNota(null)).toBe('–');
  });
});
