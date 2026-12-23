import { juntarMensagens, lerMensagem, validarNomeGrupo } from '../conversa';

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
  });
  const juntas = juntarMensagens(
    [m('b', '12:01'), m('a', '12:00')],
    [m('b', '12:01'), m('c', '12:02')],
    new Set(['a']),
  );
  expect(juntas.map((x) => [x.id, x.apagada, x.texto])).toEqual([
    ['a', true, ''],
    ['b', false, 'b'],
    ['c', false, 'c'],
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
  expect(lerMensagem(ok)).toEqual({ ...ok, apagada: false });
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
