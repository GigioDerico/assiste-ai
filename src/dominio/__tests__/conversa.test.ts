import { juntarMensagens, lerMensagem, podeEditar, validarNomeGrupo } from '../conversa';

test('validarNomeGrupo exige de 3 a 60 caracteres', () => {
  expect(validarNomeGrupo('  ab  ')).toBeTruthy();
  expect(validarNomeGrupo('a'.repeat(61))).toBeTruthy();
  expect(validarNomeGrupo(' Terror ')).toBeNull();
});

test('juntarMensagens ordena, não repete e marca as apagadas', () => {
  const m = (id: string, hora: string) => ({
    id,
    userId: 'u',
    nome: 'Bia',
    avatarUrl: null,
    texto: id,
    enviadaEm: `2026-12-23T${hora}:00Z`,
    apagada: false,
    editada: false,
  });
  const juntas = juntarMensagens(
    [m('b', '12:01'), m('a', '12:00')],
    [m('b', '12:01'), m('c', '12:02')],
    new Set(['a']),
    new Map([['c', 'novo']]),
  );
  expect(juntas.map((x) => [x.id, x.apagada, x.texto])).toEqual([
    ['a', true, ''],
    ['b', false, 'b'],
    ['c', false, 'novo'],
  ]);
});

test('lerMensagem aceita só o formato esperado', () => {
  const ok = {
    id: 'a',
    userId: 'u',
    nome: 'Bia',
    avatarUrl: null,
    texto: 'oi',
    enviadaEm: '2026-12-23T12:00:00Z',
  };
  expect(lerMensagem(ok)).toEqual({ ...ok, apagada: false, editada: false });
  for (const ruim of [
    null,
    'x',
    { ...ok, texto: '  ' },
    { ...ok, texto: 'a'.repeat(1001) },
    { ...ok, id: 1 },
    { ...ok, nome: undefined },
  ]) {
    expect(lerMensagem(ruim)).toBeNull();
  }
});

test('podeEditar: só o autor, até 15 minutos, e não apagada', () => {
  const enviadaEm = '2026-12-23T12:00:00Z';
  const msg = { userId: 'u', enviadaEm, apagada: false };
  const base = Date.parse(enviadaEm);
  expect(podeEditar(msg, 'u', base + 14 * 60_000)).toBe(true);
  expect(podeEditar(msg, 'u', base + 16 * 60_000)).toBe(false);
  expect(podeEditar(msg, 'outro', base)).toBe(false);
  expect(podeEditar({ ...msg, apagada: true }, 'u', base)).toBe(false);
});
