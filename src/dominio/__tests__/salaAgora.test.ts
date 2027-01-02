import { estaAssistindoAgora, separarNaSala, soDosMeusGrupos } from '../salaAgora';

describe('estaAssistindoAgora e separarNaSala', () => {
  const agora = new Date('2027-01-02T12:00:00.000Z');

  test('considera assistindo até 3 horas (inclusive) e no intervalo acima de 3 horas', () => {
    expect(estaAssistindoAgora('2027-01-02T11:48:00.000Z', agora)).toBe(true);
    expect(estaAssistindoAgora('2027-01-02T09:00:00.000Z', agora)).toBe(true);
    expect(estaAssistindoAgora('2027-01-02T08:59:59.000Z', agora)).toBe(false);
    expect(estaAssistindoAgora('data-invalida', agora)).toBe(false);
  });

  test('separa lista preservando a ordem entre assistindo e no intervalo', () => {
    const itens = [
      { id: 1, updatedAt: '2027-01-02T11:48:00.000Z' },
      { id: 2, updatedAt: '2027-01-02T10:00:00.000Z' },
      { id: 3, updatedAt: '2027-01-02T07:00:00.000Z' },
      { id: 4, updatedAt: '2027-01-01T12:00:00.000Z' },
    ];

    const { assistindo, noIntervalo } = separarNaSala(itens, agora);
    expect(assistindo.map((i) => i.id)).toEqual([1, 2]);
    expect(noIntervalo.map((i) => i.id)).toEqual([3, 4]);
  });
});

describe('soDosMeusGrupos', () => {
  const item = { mediaType: 'tv' as const, tmdbId: 1, grupo: 'Terror' };
  const grupo = {
    nome: 'Terror',
    aprovado: true,
    souMembro: true,
    mediaType: 'tv' as const,
    tmdbId: 1,
  };

  test('fica quem assiste ao título do grupo que divide comigo', () => {
    expect(soDosMeusGrupos([item], [grupo])).toEqual([item]);
  });

  test.each([
    ['grupo de outro título', { tmdbId: 9 }],
    ['mesmo número, mas filme', { mediaType: 'movie' as const }],
    ['grupo de que não participo', { souMembro: false }],
    ['grupo pendente', { aprovado: false }],
    ['grupo do título que a pessoa não divide comigo', { nome: 'Outro' }],
  ])('sai: %s', (_caso, extra) => {
    expect(soDosMeusGrupos([item], [{ ...grupo, ...extra }])).toEqual([]);
  });
});
