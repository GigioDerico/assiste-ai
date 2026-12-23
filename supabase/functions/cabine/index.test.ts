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

interface Gravacao {
  method: string;
  url: string;
  body: Record<string, unknown>;
}

/** Responde às chamadas do supabase-js e anota o que seria gravado. */
async function chamar(corpo: Record<string, unknown>, papel = 'director') {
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
    if (req.method === 'POST' || req.method === 'PATCH') {
      const body = await req.json();
      gravacoes.push({ method: req.method, url: req.url, body });
      return responder({ ...CONVITE, ...body });
    }
    const linha =
      url.pathname === '/rest/v1/profiles'
        ? { id: ID, role: papel, display_name: 'Diretor', created_at: '2026-01-01' }
        : url.pathname === '/rest/v1/invites'
          ? CONVITE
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
