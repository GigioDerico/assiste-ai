import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';

import { entrarComo, subirBanco } from './banco.mjs';

const NEGADO = { code: '42501' };
const CHECK_VIOLADO = { code: '23514' };
const LIMITE = { message: 'rate_limited' };

let banco;
let admin;
const pessoa = {};
const grupo = {};

/** Roda um comando como a pessoa e devolve as linhas (ou quantas foram afetadas). */
async function como(nome, sql, valores = [], topico = '') {
  await entrarComo(admin, nome ? pessoa[nome] : null, topico);
  try {
    const r = await admin.query(sql, valores);
    await admin.query('commit');
    return r.command === 'SELECT' ? r.rows : r.rowCount;
  } catch (erro) {
    await admin.query('rollback');
    throw erro;
  }
}

const escrever = (nome, g, texto = 'oi') =>
  como(nome, 'insert into chat_messages (group_id, body) values ($1, $2)', [g, texto]);

async function ultimaMensagem(g) {
  const { rows } = await admin.query(
    'select id from chat_messages where group_id = $1 order by created_at desc limit 1',
    [g],
  );
  return rows[0].id;
}

async function amostra(nome, g) {
  const [linha] = await como(
    nome,
    'select amostra, membros from grupos_visiveis() where id = $1',
    [g],
  );
  return linha;
}

before(async () => {
  banco = await subirBanco();
  admin = banco.admin;

  const papeis = {
    diretor: 'director',
    dono: 'critic',
    membro: 'critic',
    fora: 'critic',
  };
  for (const [nome, papel] of Object.entries(papeis)) {
    const email = `${nome}@teste.local`;
    const convite = await admin.query(
      'insert into invites (email, name, role) values ($1, $2, $3) returning token',
      [email, nome, papel],
    );
    const usuario = await admin.query(
      'insert into auth.users (email, raw_app_meta_data) values ($1, $2) returning id',
      [email, { invite_token: convite.rows[0].token }],
    );
    pessoa[nome] = usuario.rows[0].id;
  }
  await admin.query(
    `insert into titles (media_type, tmdb_id, title, details) values ('movie', 1, 'Filme', '{}')`,
  );
});

after(() => banco?.parar());

beforeEach(async () => {
  await admin.query('delete from chat_groups');
  await admin.query('delete from realtime.messages');
  await admin.query('delete from chat_edit_log');
  await admin.query('delete from access_requests');
  await admin.query('delete from reprises');
  await admin.query('delete from season_runtimes');
  for (const [nome, entrada] of [
    ['aberto', 'open'],
    ['fechado', 'approval'],
    ['pendente', 'open'],
  ]) {
    await como('dono', 'insert into chat_groups (name, entry) values ($1, $2)', [
      nome,
      entrada,
    ]);
    const { rows } = await admin.query('select id from chat_groups where name = $1', [
      nome,
    ]);
    grupo[nome] = rows[0].id;
  }
  await como('diretor', 'select aprovar_grupo($1)', [grupo.aberto]);
  await como('diretor', 'select aprovar_grupo($1)', [grupo.fechado]);
  await como('membro', 'insert into chat_group_members (group_id) values ($1)', [
    grupo.aberto,
  ]);
});

// Papéis e dados pessoais

test('crítico não vira diretor', async () => {
  await assert.rejects(
    como('fora', `update profiles set role = 'director' where id = $1`, [pessoa.fora]),
    NEGADO,
  );
});

test('crítico não lê convites nem perfis de outras pessoas', async () => {
  assert.deepEqual(await como('fora', 'select * from invites'), []);
  assert.deepEqual(
    await como('fora', 'select * from profiles where id <> $1', [pessoa.fora]),
    [],
  );
});

test('toda tabela pública tem RLS ligado', async () => {
  const { rows } = await admin.query(
    `select relname from pg_class
     where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`,
  );
  assert.deepEqual(rows, []);
});

// Entrada nos grupos

test('crítico não aprova grupo nem cria grupo já aprovado', async () => {
  await assert.rejects(
    como('dono', 'select aprovar_grupo($1)', [grupo.pendente]),
    NEGADO,
  );
  await assert.rejects(
    como('dono', `insert into chat_groups (name, approved_at) values ('já vale', now())`),
    NEGADO,
  );
});

test('ninguém entra direto em grupo com aprovação ou pendente', async () => {
  for (const g of [grupo.fechado, grupo.pendente]) {
    await assert.rejects(
      como('fora', 'insert into chat_group_members (group_id) values ($1)', [g]),
      NEGADO,
    );
  }
});

test('quem pede para entrar não aceita o próprio pedido', async () => {
  await como('fora', 'insert into chat_join_requests (group_id) values ($1)', [
    grupo.fechado,
  ]);
  await assert.rejects(
    como('fora', 'select responder_pedido($1, $2, true)', [grupo.fechado, pessoa.fora]),
    NEGADO,
  );
});

test('dono não inclui quem não pediu para entrar', async () => {
  await como('dono', 'select responder_pedido($1, $2, true)', [
    grupo.fechado,
    pessoa.fora,
  ]);
  const { rows } = await admin.query(
    'select 1 from chat_group_members where user_id = $1',
    [pessoa.fora],
  );
  assert.deepEqual(rows, []);
});

// Mensagens

test('quem está fora não lê nem escreve no grupo', async () => {
  await escrever('dono', grupo.fechado, 'segredo');
  const topico = `grupo:${grupo.fechado}`;
  assert.deepEqual(await como('fora', 'select * from chat_messages'), []);
  assert.deepEqual(
    await como('fora', 'select * from mensagens_do_grupo($1)', [grupo.fechado]),
    [],
  );
  assert.deepEqual(
    await como(
      'fora',
      'select * from realtime.messages where topic = $1',
      [topico],
      topico,
    ),
    [],
  );
  const [{ ultima_texto: ultima }] = await como(
    'fora',
    'select ultima_texto from grupos_visiveis() where id = $1',
    [grupo.fechado],
  );
  assert.equal(ultima, null);
  await assert.rejects(escrever('fora', grupo.fechado), NEGADO);
});

test('anônimo não lê mensagens nem grupos', async () => {
  await assert.rejects(como(null, 'select * from chat_messages'), NEGADO);
  await assert.rejects(como(null, 'select * from grupos_visiveis()'), NEGADO);
});

test('quem sai do grupo deixa de ler', async () => {
  await escrever('dono', grupo.aberto);
  assert.equal((await como('membro', 'select * from chat_messages')).length, 1);
  await como('membro', 'delete from chat_group_members where group_id = $1', [
    grupo.aberto,
  ]);
  assert.deepEqual(await como('membro', 'select * from chat_messages'), []);
});

test('ninguém forja, edita ou apaga mensagem de outra pessoa', async () => {
  await escrever('membro', grupo.aberto);
  const id = await ultimaMensagem(grupo.aberto);
  await assert.rejects(
    como(
      'membro',
      `insert into chat_messages (group_id, body, user_id) values ($1, 'x', $2)`,
      [grupo.aberto, pessoa.dono],
    ),
    NEGADO,
  );
  await assert.rejects(como('dono', `select editar_mensagem($1, 'x')`, [id]), NEGADO);
  await assert.rejects(como('dono', 'select apagar_mensagem($1)', [id]), NEGADO);
});

test('membro não manda aviso direto pelo canal', async () => {
  const topico = `grupo:${grupo.aberto}`;
  await assert.rejects(
    como(
      'membro',
      `insert into realtime.messages (topic, extension, event) values ($1, 'broadcast', 'mensagem')`,
      [topico],
      topico,
    ),
    NEGADO,
  );
});

// Lista de membros

test('grupo com aprovação não mostra membros a quem está fora', async () => {
  assert.deepEqual(await amostra('fora', grupo.fechado), { amostra: [], membros: '1' });
});

test('grupo com aprovação mostra membros a quem está nele e ao diretor', async () => {
  for (const nome of ['dono', 'diretor']) {
    const { amostra: nomes } = await amostra(nome, grupo.fechado);
    assert.deepEqual(nomes, [{ nome: 'dono', avatarUrl: null }]);
  }
});

test('grupo aberto mostra membros a qualquer pessoa logada', async () => {
  assert.equal((await amostra('fora', grupo.aberto)).amostra.length, 2);
});

// Limites por minuto

test('a 11ª mensagem no mesmo minuto é recusada', async () => {
  for (let i = 0; i < 10; i++) await escrever('membro', grupo.aberto);
  await assert.rejects(escrever('membro', grupo.aberto), LIMITE);
});

test('a 11ª edição no mesmo minuto é recusada', async () => {
  await escrever('membro', grupo.aberto);
  const id = await ultimaMensagem(grupo.aberto);
  const editar = (i) => como('membro', 'select editar_mensagem($1, $2)', [id, `v${i}`]);
  for (let i = 0; i < 10; i++) await editar(i);
  await assert.rejects(editar(10), LIMITE);
});

test('o limite de edição zera depois de um minuto', async () => {
  await escrever('membro', grupo.aberto);
  const id = await ultimaMensagem(grupo.aberto);
  const editar = () => como('membro', `select editar_mensagem($1, 'v')`, [id]);
  for (let i = 0; i < 10; i++) await editar();
  await admin.query(
    `update chat_edit_log set edited_at = edited_at - interval '61 seconds'`,
  );
  await editar();
});

test('envios simultâneos não furam o limite de mensagens', async () => {
  for (let i = 0; i < 9; i++) await escrever('membro', grupo.aberto);
  const [a, b] = [await banco.conectar(), await banco.conectar()];
  const sql = `insert into chat_messages (group_id, body) values ($1, 'juntas')`;
  await entrarComo(a, pessoa.membro);
  await entrarComo(b, pessoa.membro);

  // A 10ª ainda não foi confirmada quando a 11ª chega.
  await a.query(sql, [grupo.aberto]);
  const segunda = b.query(sql, [grupo.aberto]).then(
    () => 'aceita',
    (erro) => erro.message,
  );
  await new Promise((r) => setTimeout(r, 300));
  await a.query('commit');
  const resultado = await segunda;
  await b.query('rollback');

  assert.equal(resultado, 'rate_limited');
});

// Importação do IMDb

const consumir = (linhas, nome = 'membro') =>
  admin
    .query('select consumir_cota_importacao($1, $2) as ok', [pessoa[nome], linhas])
    .then((r) => r.rows[0].ok);

test('cota da importação recusa o que passa de 20 mil linhas no dia', async () => {
  assert.equal(await consumir(19_990), true);
  assert.equal(await consumir(11), false);
  assert.equal(await consumir(10), true);
  assert.equal(await consumir(1), false);
  assert.equal(await consumir(1, 'dono'), true);
  await admin.query('update imdb_import_quota set dia = dia - 1');
  assert.equal(await consumir(50), true);
});

test('cliente não mexe na própria cota', async () => {
  await assert.rejects(
    como('membro', 'select consumir_cota_importacao($1, -500)', [pessoa.membro]),
    NEGADO,
  );
  await assert.rejects(como('membro', 'delete from imdb_import_quota'), NEGADO);
});

// Pedidos de acesso

const pedirAcesso = (email, nome = 'Bia') =>
  admin
    .query('select registrar_pedido_acesso($1, $2, null, null) as ok', [email, nome])
    .then((r) => r.rows[0].ok);
const pedidos = () =>
  admin.query('select email, name from access_requests').then((r) => r.rows);

test('segundo pedido do mesmo e-mail não duplica nem troca o primeiro', async () => {
  assert.equal(await pedirAcesso('bia@teste.local'), true);
  assert.equal(await pedirAcesso('bia@teste.local', 'Outra'), true);
  assert.deepEqual(await pedidos(), [{ email: 'bia@teste.local', name: 'Bia' }]);
});

test('quem já tem conta recebe a mesma resposta e não entra na lista', async () => {
  assert.equal(await pedirAcesso('membro@teste.local'), true);
  assert.deepEqual(await pedidos(), []);
});

test('no 101º pedido do dia todos recebem a mesma recusa', async () => {
  await admin.query(
    `insert into access_requests (email, name)
     select 'p' || i || '@teste.local', 'P' from generate_series(1, 100) i`,
  );
  assert.equal(await pedirAcesso('bia@teste.local'), false);
  assert.equal(await pedirAcesso('membro@teste.local'), false);
  await admin.query(
    `update access_requests set created_at = now() - interval '25 hours'`,
  );
  assert.equal(await pedirAcesso('bia@teste.local'), true);
});

test('pedidos de acesso só passam pela função do servidor', async () => {
  for (const nome of [null, 'fora', 'diretor']) {
    await assert.rejects(como(nome, 'select * from access_requests'), NEGADO);
    await assert.rejects(
      como(nome, `select registrar_pedido_acesso('x@teste.local', 'X', null, null)`),
      NEGADO,
    );
  }
});

// Sessão de estreia

const COLUNAS_ESTREIA = 'onboarding_finished_at, app_tour_seen_at';

test('conta nova começa sem os passos e sem a apresentação', async () => {
  assert.deepEqual(
    await como('fora', `select ${COLUNAS_ESTREIA} from profiles where id = $1`, [
      pessoa.fora,
    ]),
    [{ onboarding_finished_at: null, app_tour_seen_at: null }],
  );
});

test('a pessoa grava o fim dos passos e da apresentação no próprio perfil', async () => {
  // O app grava com upsert: precisa de insert e de update nas colunas.
  await como(
    'membro',
    `insert into profiles (id, ${COLUNAS_ESTREIA}) values ($1, now(), now())
     on conflict (id) do update set id = excluded.id,
       onboarding_finished_at = excluded.onboarding_finished_at,
       app_tour_seen_at = excluded.app_tour_seen_at`,
    [pessoa.membro],
  );
  const [perfil] = await como(
    'membro',
    `select ${COLUNAS_ESTREIA} from profiles where id = $1`,
    [pessoa.membro],
  );
  assert.ok(perfil.onboarding_finished_at);
  assert.ok(perfil.app_tour_seen_at);
});

test('ninguém marca a apresentação de outra pessoa', async () => {
  assert.equal(
    await como('membro', 'update profiles set app_tour_seen_at = now() where id = $1', [
      pessoa.fora,
    ]),
    0,
  );
});

test('selo de quem não tem nome aparece como Cinéfilo, sem o e-mail', async () => {
  await admin.query('update profiles set display_name = null where id = $1', [
    pessoa.fora,
  ]);
  await como(
    'fora',
    `insert into watch_entries (media_type, tmdb_id, score) values ('movie', 1, 8)`,
  );
  await como('fora', `insert into selos (tmdb_id, tipo) values (1, 'filme')`);

  const [ranking] = await como('membro', `select quem from ranking_selos('sempre')`);
  const [selo] = await como(
    'membro',
    `select display_name from selos_do_titulo('filme', 1)`,
  );
  assert.equal(ranking.quem[0].display_name, 'Cinéfilo');
  assert.equal(selo.display_name, 'Cinéfilo');
});

test('selo de quem tem nome mostra o nome', async () => {
  await como(
    'dono',
    `insert into watch_entries (media_type, tmdb_id, score) values ('movie', 1, 9)`,
  );
  await como('dono', `insert into selos (tmdb_id, tipo) values (1, 'filme')`);
  const selos = await como(
    'membro',
    `select display_name from selos_do_titulo('filme', 1) where user_id = $1`,
    [pessoa.dono],
  );
  assert.deepEqual(selos, [{ display_name: 'dono' }]);
});

test('anônimo não vê quem deu selo', async () => {
  assert.deepEqual(await como(null, `select * from ranking_selos('sempre')`), []);
  assert.deepEqual(await como(null, `select * from selos_do_titulo('filme', 1)`), []);
});

// Reprise (retrospectiva) e duração de temporadas

test('cada pessoa só lê a própria reprise e anônimo é negado', async () => {
  await admin.query(
    `insert into reprises (user_id, tipo, inicio, dados) values
      ($1, 'mes', '2026-12-01', '{"filmes": 14}'),
      ($2, 'mes', '2026-12-01', '{"filmes": 5}')`,
    [pessoa.membro, pessoa.dono],
  );

  const proprias = await como('membro', 'select user_id, tipo, dados from reprises');
  assert.deepEqual(proprias, [
    { user_id: pessoa.membro, tipo: 'mes', dados: { filmes: 14 } },
  ]);

  assert.deepEqual(await como('fora', 'select * from reprises'), []);
  await assert.rejects(como(null, 'select * from reprises'), NEGADO);
});

test('ninguém grava, edita ou apaga reprise fora da função do servidor', async () => {
  await admin.query(
    `insert into reprises (user_id, tipo, inicio, dados)
     values ($1, 'mes', '2026-12-01', '{"filmes": 14}')`,
    [pessoa.membro],
  );

  for (const nome of [null, 'membro', 'diretor']) {
    await assert.rejects(
      como(
        nome,
        `insert into reprises (user_id, tipo, inicio, dados)
         values ($1, 'ano', '2026-01-01', '{}')`,
        [pessoa.membro],
      ),
      NEGADO,
    );
    await assert.rejects(
      como(nome, `update reprises set vista_em = now() where user_id = $1`, [
        pessoa.membro,
      ]),
      NEGADO,
    );
    await assert.rejects(
      como(nome, `delete from reprises where user_id = $1`, [pessoa.membro]),
      NEGADO,
    );
  }
});

test('reprises valida tipo e exige início no dia 1º do mês ou do ano', async () => {
  await assert.rejects(
    admin.query(
      `insert into reprises (user_id, tipo, inicio, dados)
       values ($1, 'semana', '2026-12-01', '{}')`,
      [pessoa.membro],
    ),
    CHECK_VIOLADO,
  );
  await assert.rejects(
    admin.query(
      `insert into reprises (user_id, tipo, inicio, dados)
       values ($1, 'mes', '2026-12-15', '{}')`,
      [pessoa.membro],
    ),
    CHECK_VIOLADO,
  );
  await assert.rejects(
    admin.query(
      `insert into reprises (user_id, tipo, inicio, dados)
       values ($1, 'ano', '2026-06-01', '{}')`,
      [pessoa.membro],
    ),
    CHECK_VIOLADO,
  );
});

test('apagar a conta remove as reprises em cascata', async () => {
  const email = 'temporario-reprise@teste.local';
  const convite = await admin.query(
    `insert into invites (email, name, role) values ($1, 'Temp', 'critic') returning token`,
    [email],
  );
  const { rows: usuarios } = await admin.query(
    `insert into auth.users (email, raw_app_meta_data) values ($1, $2) returning id`,
    [email, { invite_token: convite.rows[0].token }],
  );
  const tempId = usuarios[0].id;

  await admin.query(
    `insert into reprises (user_id, tipo, inicio, dados)
     values ($1, 'ano', '2026-01-01', '{}')`,
    [tempId],
  );
  await admin.query('delete from auth.users where id = $1', [tempId]);

  const { rows } = await admin.query('select 1 from reprises where user_id = $1', [
    tempId,
  ]);
  assert.deepEqual(rows, []);
});

test('season_runtimes permite leitura autenticada, bloqueia escrita e valida números', async () => {
  await admin.query(
    `insert into season_runtimes (tmdb_id, season_number, minutos, episodios_com_duracao, episodios)
     values (99, 1, 420, 8, 8)`,
  );

  const lidas = await como(
    'membro',
    'select tmdb_id, season_number, minutos, episodios_com_duracao, episodios from season_runtimes',
  );
  assert.deepEqual(lidas, [
    {
      tmdb_id: 99,
      season_number: 1,
      minutos: 420,
      episodios_com_duracao: 8,
      episodios: 8,
    },
  ]);

  await assert.rejects(como(null, 'select * from season_runtimes'), NEGADO);

  for (const nome of [null, 'membro', 'diretor']) {
    await assert.rejects(
      como(
        nome,
        `insert into season_runtimes (tmdb_id, season_number, minutos, episodios_com_duracao, episodios)
         values (100, 1, 100, 2, 2)`,
      ),
      NEGADO,
    );
    await assert.rejects(
      como(nome, 'update season_runtimes set minutos = 0 where tmdb_id = 99'),
      NEGADO,
    );
    await assert.rejects(
      como(nome, 'delete from season_runtimes where tmdb_id = 99'),
      NEGADO,
    );
  }

  await assert.rejects(
    admin.query(
      `insert into season_runtimes (tmdb_id, season_number, minutos, episodios_com_duracao, episodios)
       values (101, 1, -1, 0, 0)`,
    ),
    CHECK_VIOLADO,
  );
  await assert.rejects(
    admin.query(
      `insert into season_runtimes (tmdb_id, season_number, minutos, episodios_com_duracao, episodios)
       values (101, 0, 100, 2, 2)`,
    ),
    CHECK_VIOLADO,
  );
  await assert.rejects(
    admin.query(
      `insert into season_runtimes (tmdb_id, season_number, minutos, episodios_com_duracao, episodios)
       values (101, 1, 100, 5, 4)`,
    ),
    CHECK_VIOLADO,
  );
});
