import { nomeDoSocio } from '../avatar';

jest.mock('../supabase', () => ({ supabase: {} }));

describe('nomeDoSocio', () => {
  test('mostra o nome salvo, sem espaços nas pontas', () => {
    expect(nomeDoSocio('  Ana Lima ')).toBe('Ana Lima');
  });

  test.each([null, undefined, '', '   '])('sem nome (%p) mostra Cinéfilo', (nome) => {
    expect(nomeDoSocio(nome)).toBe('Cinéfilo');
  });
});
