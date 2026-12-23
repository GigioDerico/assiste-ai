import { lerMensagem, podeEnviar, validarNomeGrupo } from '../conversa';

test('validarNomeGrupo exige de 3 a 60 caracteres', () => {
  expect(validarNomeGrupo('  ab  ')).toBeTruthy();
  expect(validarNomeGrupo('a'.repeat(61))).toBeTruthy();
  expect(validarNomeGrupo(' Terror ')).toBeNull();
});

test('podeEnviar recusa a 11ª em um minuto e libera depois', () => {
  const envios = Array.from({ length: 10 }, (_, i) => 1000 + i);
  expect(podeEnviar(envios.slice(0, 9), 2000)).toBe(true);
  expect(podeEnviar(envios, 2000)).toBe(false);
  expect(podeEnviar(envios, 61_000)).toBe(true);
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
  expect(lerMensagem(ok)).toEqual(ok);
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
