import { soDosMeusGrupos } from '../salaAgora';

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
