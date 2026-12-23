import {
  juntarMensagens,
  lerMensagem,
  podeEditar,
  separarGrupos,
  iniciaisDoGrupo,
  horaDaLista,
  validarNomeGrupo,
} from '../conversa';

test('validarNomeGrupo exige de 3 a 60 caracteres', () => {
  expect(validarNomeGrupo('  ab  ')).toBeTruthy();
  expect(validarNomeGrupo('a'.repeat(41))).toBeTruthy();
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

test('separarGrupos: pendentes só os meus, meus pela última mensagem', () => {
  const g = (id: string, extra: object = {}) => ({
    id,
    criadoPor: 'outro',
    aprovado: true,
    souMembro: false,
    ultimaEm: null as string | null,
    ...extra,
  });
  const ids = (l: { id: string }[]) => l.map((x) => x.id);
  const r = separarGrupos(
    [
      g('quieto', { souMembro: true }),
      g('antigo', { souMembro: true, ultimaEm: '2026-12-20T10:00:00Z' }),
      g('recente', { souMembro: true, ultimaEm: '2026-12-23T10:00:00Z' }),
      g('livre'),
      g('meuPendente', { aprovado: false, souMembro: true, criadoPor: 'eu' }),
      g('alheioPendente', { aprovado: false }),
    ],
    'eu',
  );
  expect(ids(r.meus)).toEqual(['recente', 'antigo', 'quieto']);
  expect(ids(r.explorar)).toEqual(['livre']);
  expect(ids(r.pendentes)).toEqual(['meuPendente']);
});

test('iniciaisDoGrupo ignora preposições', () => {
  expect(iniciaisDoGrupo('Noite de terror')).toBe('NT');
  expect(iniciaisDoGrupo('Fãs de Ruptura')).toBe('FR');
  expect(iniciaisDoGrupo('Nacionais')).toBe('NA');
});

test('horaDaLista: hora, ontem, dia da semana e data', () => {
  // Datas locais, para não depender do fuso da máquina.
  const agora = new Date(2026, 11, 23, 22, 0);
  const em = (dia: number, h = 9, m = 5) => new Date(2026, 11, dia, h, m).toISOString();
  expect(horaDaLista(em(23, 21, 40), agora)).toBe('21:40');
  expect(horaDaLista(em(23), agora)).toBe('09:05');
  expect(horaDaLista(em(22, 23, 59), agora)).toBe('ontem');
  expect(horaDaLista(em(21), agora)).toBe('seg.');
  expect(horaDaLista(em(10), agora)).toBe('10 de dez.');
});

test('juntarMensagens: o histórico relido vale mais que a cópia ao vivo', () => {
  const m = (texto: string) => ({
    id: 'a',
    userId: 'u',
    nome: 'Bia',
    avatarUrl: null,
    texto,
    enviadaEm: '2026-12-23T12:00:00Z',
    apagada: false,
    editada: false,
  });
  const [junta] = juntarMensagens([m('editado')], [m('original')], new Set(), new Map());
  expect(junta.texto).toBe('editado');
});
