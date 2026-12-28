import { resolverDestino } from '../estreia';

const pronto = {
  carregado: true,
  isError: false,
  onboardingFinishedAt: '2026-12-28T10:00:00Z',
  genresPromptedAt: '2026-12-28T10:00:00Z',
};
const novo = { ...pronto, onboardingFinishedAt: null, genresPromptedAt: null };

describe('resolverDestino', () => {
  test.each([
    ['sem sessão vai para /entrar', false, undefined, novo, '/entrar'],
    ['sem sessão fica em /entrar', false, 'entrar', novo, null],
    ['sem sessão fica em /senha', false, 'senha', novo, null],
    ['com sessão sai de /entrar', true, 'entrar', novo, '/'],
    ['conta nova vai para /estreia', true, '(abas)', novo, '/estreia'],
    ['conta nova em /generos vai para /estreia', true, 'generos', novo, '/estreia'],
    ['conta nova não sai de /senha', true, 'senha', novo, null],
    ['conta nova fica em /estreia', true, 'estreia', novo, null],
    [
      'perfil carregando não redireciona',
      true,
      '(abas)',
      { ...novo, carregado: false },
      null,
    ],
    ['perfil com erro não redireciona', true, '(abas)', { ...novo, isError: true }, null],
    [
      'conta antiga sem gêneros vai para /generos',
      true,
      '(abas)',
      { ...pronto, genresPromptedAt: null },
      '/generos',
    ],
    [
      'conta antiga fica em /generos',
      true,
      'generos',
      { ...pronto, genresPromptedAt: null },
      null,
    ],
    ['conta pronta abre normal', true, '(abas)', pronto, null],
  ] as const)('%s', (_nome, temSessao, segmento, perfil, destino) => {
    expect(resolverDestino(temSessao, segmento, perfil)).toBe(destino);
  });
});
