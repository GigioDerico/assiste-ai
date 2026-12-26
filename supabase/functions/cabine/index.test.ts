import { assert, assertEquals } from 'jsr:@std/assert';
import { handler } from './index.ts';

Deno.env.set('SUPABASE_URL', 'http://supabase.test');
Deno.env.set('SUPABASE_ANON_KEY', 'anon');
Deno.env.set('SUPABASE_SERVICE_ROLE_KEY', 'service');
Deno.env.set('APP_URL', 'https://assisteai.app');
Deno.env.delete('RESEND_API_KEY');

const ID = '11111111-1111-1111-1111-111111111111';
const CONVITE = {
  id: ID,
  email: 'ana@email.com',
  name: 'Ana',
  role: 'critic',
  note: null,
  token: '22222222-2222-2222-2222-222222222222',
  phone: '5511999998888',
  expires_at: '2999-01-01T00:00:00Z',
  created_at: '2026-12-23T00:00:00Z',
};

const PEDIDO = {
  id: ID,
  email: 'bia@email.com',
  name: 'Bia',
  phone: null,
  note: 'Oi',
  created_at: '2026-12-26T00:00:00Z',
};

interface Gravacao {
  method: string;
  url: string;
  body: Record<string, unknown>;
}

/** Responde às chamadas do supabase-js e anota o que seria gravado. */
async function chamar(
  corpo: Record<string, unknown>,
  papel = 'director',
  aceitaPedido = true,
) {
  const gravacoes: Gravacao[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const req = new Request(input, init);
    const url = new URL(req.url);
    const umSo = req.headers.get('Accept')?.includes('pgrst.object');
    const responder = (dados: unknown) =>
      new Response(JSON.stringify(dados), {
        headers: { 'Content-Type': 'application/json' },
      });

    if (url.pathname === '/auth/v1/user') {
      return responder({ id: ID, email: 'diretor@email.com' });
    }
    if (url.pathname === '/auth/v1/admin/users') return responder({ users: [] });
    if (req.method === 'DELETE') {
      gravacoes.push({ method: req.method, url: req.url, body: {} });
      return responder([]);
    }
    if (req.method === 'POST' || req.method === 'PATCH') {
      const body = await req.json();
      gravacoes.push({ method: req.method, url: req.url, body });
      if (url.pathname.endsWith('/registrar_pedido_acesso')) {
        return responder(aceitaPedido);
      }
      return responder({ ...CONVITE, ...body });
    }
    const linha =
      url.pathname === '/rest/v1/profiles'
        ? { id: ID, role: papel, display_name: 'Diretor', created_at: '2026-01-01' }
        : url.pathname === '/rest/v1/invites'
          ? CONVITE
          : url.pathname === '/rest/v1/access_requests'
            ? PEDIDO
            : null;
    if (umSo) return responder(linha);
    return responder(linha ? [linha] : []);
  };

  try {
    const res = await handler(
      new Request('http://funcao.test', {
        method: 'POST',
        headers: { Authorization: 'Bearer jwt' },
        body: JSON.stringify(corpo),
      }),
    );
    return { status: res.status, dados: await res.json(), gravacoes };
  } finally {
    globalThis.fetch = original;
  }
}

const inserido = (g: Gravacao[]) => g.find((x) => x.method === 'POST');

Deno.test('create_invite grava e devolve o telefone', async () => {
  const r = await chamar({
    action: 'create_invite',
    email: 'ana@email.com',
    phone: '5511999998888',
  });
  assertEquals(r.status, 200);
  assertEquals(inserido(r.gravacoes)?.body.phone, '5511999998888');
  assertEquals(r.dados.phone, '5511999998888');
});

Deno.test('create_invite sem telefone grava null', async () => {
  const r = await chamar({ action: 'create_invite', email: 'ana@email.com', phone: '' });
  assertEquals(inserido(r.gravacoes)?.body.phone, null);
});

Deno.test('telefone inválido não insere nem cancela o convite anterior', async () => {
  const r = await chamar({
    action: 'create_invite',
    email: 'ana@email.com',
    phone: '123',
  });
  assertEquals(r.status, 400);
  assertEquals(r.gravacoes, []);
});

Deno.test('overview devolve telefone e link de cada convite', async () => {
  const r = await chamar({ action: 'overview' });
  assertEquals(r.dados.convites[0].phone, '5511999998888');
  assertEquals(
    r.dados.convites[0].inviteUrl,
    `https://assisteai.app/senha?convite=${CONVITE.token}`,
  );
});

Deno.test('mark_whatsapp_shared grava só em convite pendente', async () => {
  const r = await chamar({ action: 'mark_whatsapp_shared', inviteId: ID });
  assertEquals(r.status, 200);
  const [gravacao] = r.gravacoes;
  assert(typeof gravacao.body.whatsapp_shared_at === 'string');
  assert(gravacao.url.includes('status=eq.pending'));
});

Deno.test('mark_whatsapp_shared recusa Crítico e id inválido', async () => {
  const critico = await chamar(
    { action: 'mark_whatsapp_shared', inviteId: ID },
    'critic',
  );
  assertEquals(critico.status, 403);
  assertEquals(critico.gravacoes, []);

  const invalido = await chamar({ action: 'mark_whatsapp_shared', inviteId: 'x' });
  assertEquals(invalido.status, 400);
});

Deno.test('por WhatsApp não manda e-mail e exige telefone', async () => {
  Deno.env.set('RESEND_API_KEY', 'chave');
  try {
    const base = { action: 'create_invite', email: 'ana@email.com', channel: 'whatsapp' };
    const r = await chamar({ ...base, phone: '5511999998888' });
    assertEquals(r.status, 200);
    assertEquals(r.dados.emailSent, false);
    assertEquals(
      r.gravacoes.filter((g) => g.url.includes('resend.com')),
      [],
    );

    const semTelefone = await chamar(base);
    assertEquals(semTelefone.status, 400);
    assertEquals(semTelefone.gravacoes, []);
  } finally {
    Deno.env.delete('RESEND_API_KEY');
  }
});

const pedir = (troca: Record<string, unknown> = {}, aceita = true) =>
  chamar(
    { action: 'request_access', name: ' Bia ', email: ' Bia@Email.com ', ...troca },
    'critic',
    aceita,
  );

Deno.test('request_access não exige Diretor e grava os dados normalizados', async () => {
  const r = await pedir({ phone: '5511999998888', note: ' Oi ' });
  assertEquals(r.status, 200);
  assertEquals(r.dados, { ok: true });
  assertEquals(r.gravacoes[0].body, {
    p_email: 'bia@email.com',
    p_nome: 'Bia',
    p_telefone: '5511999998888',
    p_recado: 'Oi',
  });
});

Deno.test('request_access corta nome e recado longos', async () => {
  const r = await pedir({ name: 'n'.repeat(900), note: 'r'.repeat(900) });
  assertEquals((r.gravacoes[0].body.p_nome as string).length, 80);
  assertEquals((r.gravacoes[0].body.p_recado as string).length, 500);
});

Deno.test('request_access recusa dados inválidos sem gravar', async () => {
  for (const troca of [
    { name: ' ' },
    { email: 'bia' },
    { email: `${'b'.repeat(300)}@email.com` },
    { phone: '123' },
  ]) {
    const r = await pedir(troca);
    assertEquals(r.status, 400);
    assertEquals(r.gravacoes, []);
  }
});

Deno.test('request_access responde 429 quando o limite do dia acabou', async () => {
  const r = await pedir({}, false);
  assertEquals(r.status, 429);
});

Deno.test('overview devolve os pedidos de acesso', async () => {
  const r = await chamar({ action: 'overview' });
  assertEquals(r.dados.pedidos, [
    {
      id: ID,
      email: 'bia@email.com',
      name: 'Bia',
      phone: null,
      note: 'Oi',
      createdAt: '2026-12-26T00:00:00Z',
    },
  ]);
});

Deno.test('criar o convite tira o pedido do mesmo e-mail da lista', async () => {
  const r = await chamar({ action: 'create_invite', email: 'Bia@email.com' });
  const apagado = r.gravacoes.find((g) => g.method === 'DELETE');
  assert(apagado?.url.includes('/access_requests?email=eq.bia%40email.com'));
});

Deno.test('dismiss_request apaga o pedido, só para Diretor e com id válido', async () => {
  const r = await chamar({ action: 'dismiss_request', requestId: ID });
  assertEquals(r.status, 200);
  assertEquals(r.gravacoes[0].method, 'DELETE');
  assert(r.gravacoes[0].url.includes(`/access_requests?id=eq.${ID}`));

  const critico = await chamar({ action: 'dismiss_request', requestId: ID }, 'critic');
  assertEquals(critico.status, 403);
  assertEquals(critico.gravacoes, []);
  assertEquals((await chamar({ action: 'dismiss_request', requestId: 'x' })).status, 400);
});
