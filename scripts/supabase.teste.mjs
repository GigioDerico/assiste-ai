import assert from 'node:assert/strict';
import { test } from 'node:test';

import { REF, preparar } from './supabase.mjs';

const TOKEN = 'SUPABASE_ACCESS_TOKEN=sbp_deste_projeto\n';
const OUTRO = 'abcdefghijklmnopqrst';

test('usa o token e o projeto daqui, mesmo com outros no ambiente', () => {
  const env = preparar(['db', 'push'], TOKEN, {
    PATH: 'x',
    SUPABASE_ACCESS_TOKEN: 'sbp_de_outro',
    SUPABASE_PROJECT_ID: OUTRO,
    SUPABASE_DB_PASSWORD: 'de_outro',
  });
  assert.deepEqual(env, {
    PATH: 'x',
    SUPABASE_ACCESS_TOKEN: 'sbp_deste_projeto',
    SUPABASE_PROJECT_ID: REF,
  });
});

test('sem token para, em vez de cair no login global', () => {
  for (const arquivo of ['', 'SUPABASE_ACCESS_TOKEN=\n']) {
    assert.throws(() => preparar(['db', 'push'], arquivo, {}), /\.env\.supabase/);
  }
});

test('recusa outro projeto e aceita o daqui', () => {
  for (const args of [
    ['functions', 'deploy', '--project-ref', OUTRO],
    ['db', 'push', `--remote=${OUTRO}`],
    ['db', 'push', '--db-url', 'postgresql://u:s@host/db'],
  ]) {
    assert.throws(() => preparar(args, TOKEN, {}), /outro projeto/);
  }
  assert.ok(preparar(['functions', 'deploy', '--project-ref', REF], TOKEN, {}));
});

test('recusa comandos que mexem na conta do computador ou no vínculo', () => {
  for (const comando of ['login', 'logout', 'link', 'unlink']) {
    assert.throws(() => preparar([comando], TOKEN, {}), /não é permitido/);
  }
});
