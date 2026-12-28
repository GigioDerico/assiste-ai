import { duracaoMs, ETAPAS, partirNegrito, ROTEIRO } from '../roteiroDaApresentacao';

describe('roteiro da apresentação', () => {
  test('passa pelas 6 partes, na ordem dos menus', () => {
    expect(ROTEIRO.map((parte) => [parte.menu, parte.rota])).toEqual([
      ['Bilheteria', '/'],
      ['Bilheteria', '/'],
      ['Em cartaz', '/em-cartaz'],
      ['Cineclube', '/cineclube'],
      ['Programação', '/listas'],
      ['Bastidores', '/ajustes'],
    ]);
  });

  test('abre e termina com um cartão sem destaque', () => {
    expect(ETAPAS).toHaveLength(8);
    expect(ETAPAS[0].parte).toBeNull();
    expect(ETAPAS[7].parte).toBeNull();
  });

  test('o tempo cresce com o texto, sem contar as marcas de negrito', () => {
    expect(duracaoMs('a'.repeat(100))).toBe(8000);
    expect(duracaoMs(`**${'a'.repeat(100)}**`)).toBe(8000);
  });

  test('cada parte dura de 6 a 12 segundos e tudo leva perto de 1 minuto', () => {
    const tempos = ETAPAS.slice(0, -1).map((etapa) => duracaoMs(etapa.texto));
    for (const tempo of tempos) {
      expect(tempo).toBeGreaterThanOrEqual(6000);
      expect(tempo).toBeLessThanOrEqual(12000);
    }
    expect(tempos.reduce((soma, tempo) => soma + tempo, 0)).toBeLessThan(75_000);
  });
});

test('partirNegrito separa os trechos marcados', () => {
  expect(partirNegrito('Toque em **Buscar**.')).toEqual([
    { texto: 'Toque em ', negrito: false },
    { texto: 'Buscar', negrito: true },
    { texto: '.', negrito: false },
  ]);
});
