import assert from 'node:assert/strict';
import { test } from 'node:test';

import { subirBanco } from './banco.mjs';

test('conta que já existia não vê os passos nem a apresentação', async () => {
  const banco = await subirBanco({ antesDe: '20261228120000_sessao_de_estreia.sql' });
  try {
    const { rows: convites } = await banco.admin.query(
      `insert into invites (email, name, role)
       values ('antiga@teste.local', 'Antiga', 'critic') returning token`,
    );
    await banco.admin.query(
      'insert into auth.users (email, raw_app_meta_data) values ($1, $2)',
      ['antiga@teste.local', { invite_token: convites[0].token }],
    );

    await banco.aplicarRestantes();

    const { rows } = await banco.admin.query(
      'select onboarding_finished_at, app_tour_seen_at, genres_prompted_at from profiles',
    );
    assert.equal(rows.length, 1);
    assert.ok(rows[0].onboarding_finished_at);
    assert.ok(rows[0].app_tour_seen_at);
    // Quem nunca respondeu os gêneros continua indo para /generos.
    assert.equal(rows[0].genres_prompted_at, null);
  } finally {
    await banco.parar();
  }
});
