import type { SupabaseClient, User } from 'npm:@supabase/supabase-js@2';
import { criarClienteAdmin, exigirUsuario } from '../_shared/auth.ts';
import {
  ErroFuncao,
  erroResposta,
  jsonResposta,
  responderCors,
} from '../_shared/cors.ts';

export type PapelUsuario = 'director' | 'critic';

interface ConviteRow {
  id: string;
  email: string;
  name: string | null;
  role: PapelUsuario;
  note: string | null;
  token: string;
  phone: string | null;
  invited_by: string | null;
  status: 'pending' | 'accepted' | 'cancelled' | 'expired';
  expires_at: string;
  created_at: string;
}

const REGEX_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REGEX_TELEFONE = /^[0-9]{10,15}$/;

function normalizarEmail(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim().toLowerCase() : '';
}

function normalizarPapel(valor: unknown): PapelUsuario {
  return valor === 'director' ? 'director' : 'critic';
}

function formatarDataPtBr(iso: string): string {
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return iso;
  return data.toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
  });
}

function escaparHtml(texto: string): string {
  return texto
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function montarHtmlConvite(params: {
  nome: string;
  quemConvidou: string;
  recado: string | null;
  tipo: string;
  validade: string;
  email: string;
  link: string;
}): string {
  const nome = escaparHtml(params.nome);
  const quemConvidou = escaparHtml(params.quemConvidou);
  const tipo = escaparHtml(params.tipo);
  const validade = escaparHtml(params.validade);
  const email = escaparHtml(params.email);
  const link = escaparHtml(params.link);

  const blocoRecado = params.recado?.trim()
    ? `<p style="margin:0 0 12px;padding:12px 16px;background:#F3EEE7;border-left:4px solid #0F6B63;font-size:15px;line-height:1.5;">“${escaparHtml(params.recado.trim())}”<br><span style="color:#5B534A;">${quemConvidou}</span></p>`
    : '';

  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Convite para o Assiste Aí</title></head>
<body style="margin:0;padding:0;background:#F3EEE7;">
<div style="display:none;max-height:0;overflow:hidden;">${quemConvidou} te convidou para o Assiste Aí.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F3EEE7;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;">
<tr><td align="center" style="padding:0 0 20px;font-family:Arial, Helvetica, sans-serif;font-size:22px;font-weight:bold;color:#0F6B63;letter-spacing:1px;">ASSISTE <span style="color:#B44E1A;">AÍ</span></td></tr>
<tr><td style="background:#FFFFFF;border:1px solid #E4DDD3;border-radius:16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="background:#0F6B63;border-radius:16px 16px 0 0;padding:14px 26px;font-family:Arial, Helvetica, sans-serif;font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#FFFFFF;">Convite<span style="float:right;">Admite 1</span></td></tr>
<tr><td style="border-top:2px dashed #E4DDD3;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:26px 30px 30px;font-family:Arial, Helvetica, sans-serif;color:#1F1B16;">
<h1 style="margin:0 0 14px;font-size:26px;line-height:1.2;">Oi, ${nome}!</h1>
<p style="margin:0 0 12px;font-size:16px;line-height:1.55;">${quemConvidou} te convidou para o Assiste Aí, um lugar para guardar suas notas de filmes e séries e montar a lista do que você quer assistir.</p>${blocoRecado}<p style="margin:0;font-size:14px;color:#5B534A;">Tipo: <b style="color:#1F1B16;">${tipo}</b> &nbsp;·&nbsp; Vale até: <b style="color:#1F1B16;">${validade}</b></p>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0;"><tr><td style="background:#0F6B63;border-radius:999px;"><a href="${link}" style="display:inline-block;padding:15px 28px;font-family:Arial, Helvetica, sans-serif;font-size:16px;font-weight:bold;color:#FFFFFF;text-decoration:none;">Criar minha senha</a></td></tr></table>
<p style="margin:0;font-size:13px;line-height:1.5;color:#5B534A;">O botão leva a uma tela para você criar sua senha. Depois, é só entrar com ${email} e essa senha. Se você não esperava este convite, pode ignorar.</p>
</td></tr></table></td></tr>
<tr><td align="center" style="padding:18px 20px 0;font-family:Arial, Helvetica, sans-serif;font-size:12px;line-height:1.5;color:#5B534A;">Assiste Aí, suas notas de filmes e séries num lugar só. Este e-mail foi enviado automaticamente, não precisa responder.</td></tr>
</table></td></tr></table></body></html>`;
}

async function tentarEnviarEmailConvite(params: {
  para: string;
  nome: string;
  quemConvidou: string;
  recado: string | null;
  role: PapelUsuario;
  expiresAt: string;
  link: string;
}): Promise<boolean> {
  const apiKey = Deno.env.get('RESEND_API_KEY')?.trim();
  if (!apiKey) {
    return false;
  }

  const remetente =
    Deno.env.get('EMAIL_FROM')?.trim() || 'Assiste Aí <convites@assisteai.app>';
  const html = montarHtmlConvite({
    nome: params.nome,
    quemConvidou: params.quemConvidou,
    recado: params.recado,
    tipo: params.role === 'director' ? 'Diretor' : 'Crítico',
    validade: formatarDataPtBr(params.expiresAt),
    email: params.para,
    link: params.link,
  });

  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: remetente,
        to: [params.para],
        subject: `${params.quemConvidou} te convidou para o Assiste Aí`,
        html,
      }),
    });
    return resp.ok;
  } catch {
    return false;
  }
}

function montarLinkConvite(token: string): string {
  const raw = Deno.env.get('APP_URL')?.trim() || 'https://assisteai.app';
  const base = URL.parse(raw);
  if (
    !base ||
    base.protocol !== 'https:' ||
    base.username ||
    base.password ||
    base.pathname !== '/' ||
    base.search ||
    base.hash
  ) {
    throw new ErroFuncao('server_misconfigured', 500);
  }
  const link = new URL('/senha', base);
  link.searchParams.set('convite', token);
  return link.toString();
}

async function exigirDiretor(
  req: Request,
  admin: SupabaseClient,
): Promise<{ user: User; displayName: string }> {
  const user = await exigirUsuario(req);
  const { data: perfil, error } = await admin
    .from('profiles')
    .select('role, display_name')
    .eq('id', user.id)
    .maybeSingle();

  if (error || !perfil || perfil.role !== 'director') {
    throw new ErroFuncao('forbidden', 403);
  }

  const fallbackNome = (user.email ?? 'Diretor').split('@')[0] || 'Diretor';
  const displayName =
    typeof perfil.display_name === 'string' && perfil.display_name.trim()
      ? perfil.display_name.trim()
      : fallbackNome.charAt(0).toUpperCase() + fallbackNome.slice(1);

  return { user, displayName };
}

async function listarTodosUsuarios(admin: SupabaseClient): Promise<User[]> {
  const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error) {
    throw new ErroFuncao('failed_to_list_users', 500);
  }
  return data?.users ?? [];
}

async function buscarConvitePorToken(admin: SupabaseClient, tokenRaw: unknown) {
  const token = typeof tokenRaw === 'string' ? tokenRaw.trim() : '';
  if (!REGEX_UUID.test(token)) {
    return {
      valid: false,
      expired: false,
      email: null,
      name: null,
      role: 'critic' as PapelUsuario,
      note: null,
      expiresAt: null,
      invitedByName: 'Diretor',
    };
  }

  const { data: convite } = await admin
    .from('invites')
    .select('*')
    .eq('token', token)
    .maybeSingle();

  const row = convite as ConviteRow | null;
  if (
    !row ||
    row.status !== 'pending' ||
    new Date(row.expires_at).getTime() <= Date.now()
  ) {
    return {
      valid: false,
      expired: false,
      email: null,
      name: null,
      role: 'critic',
      note: null,
      expiresAt: null,
      invitedByName: 'Diretor',
    };
  }

  let invitedByName = 'Diretor';
  if (row.invited_by) {
    const { data: remetente } = await admin
      .from('profiles')
      .select('display_name')
      .eq('id', row.invited_by)
      .maybeSingle();
    if (typeof remetente?.display_name === 'string' && remetente.display_name.trim()) {
      invitedByName = remetente.display_name.trim();
    }
  }

  return {
    valid: true,
    expired: false,
    email: row.email,
    name: row.name,
    role: normalizarPapel(row.role),
    note: row.note,
    expiresAt: row.expires_at,
    invitedByName,
  };
}

async function aceitarConviteComSenha(
  admin: SupabaseClient,
  tokenRaw: unknown,
  passwordRaw: unknown,
) {
  const token = typeof tokenRaw === 'string' ? tokenRaw.trim() : '';
  const password = typeof passwordRaw === 'string' ? passwordRaw : '';

  if (!REGEX_UUID.test(token)) {
    throw new ErroFuncao('invite_not_found', 404);
  }
  if (password.length < 8) {
    throw new ErroFuncao('weak_password', 400);
  }

  const { data: convite } = await admin
    .from('invites')
    .select('*')
    .eq('token', token)
    .maybeSingle();

  const row = convite as ConviteRow | null;
  if (!row || row.status === 'cancelled' || row.status === 'accepted') {
    throw new ErroFuncao('invite_not_found', 404);
  }

  if (row.status === 'expired' || new Date(row.expires_at).getTime() <= Date.now()) {
    throw new ErroFuncao('invite_expired', 410);
  }

  const email = row.email.toLowerCase();
  const usuarios = await listarTodosUsuarios(admin);
  if (usuarios.some((u) => (u.email ?? '').toLowerCase() === email)) {
    throw new ErroFuncao('already_registered', 409);
  }

  const { data: criado, error: erroCriar } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { invite_token: token },
  });

  if (erroCriar || !criado?.user) {
    throw new ErroFuncao('failed_to_create_user', 500);
  }

  return { ok: true, email };
}

/** Registra o pedido de quem não tem convite. A resposta não revela se há conta. */
async function registrarPedido(admin: SupabaseClient, body: Record<string, unknown>) {
  const email = normalizarEmail(body.email);
  const nome = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
  const telefone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const recado = typeof body.note === 'string' ? body.note.trim().slice(0, 500) : '';
  if (!REGEX_EMAIL.test(email) || email.length > 254) {
    throw new ErroFuncao('invalid_email', 400);
  }
  if (!nome) {
    throw new ErroFuncao('invalid_name', 400);
  }
  if (telefone && !REGEX_TELEFONE.test(telefone)) {
    throw new ErroFuncao('invalid_phone', 400);
  }

  const { data: aceito, error } = await admin.rpc('registrar_pedido_acesso', {
    p_email: email,
    p_nome: nome,
    p_telefone: telefone || null,
    p_recado: recado || null,
  });
  if (error) {
    throw new ErroFuncao('failed_to_request_access', 500);
  }
  if (!aceito) {
    throw new ErroFuncao('daily_limit_reached', 429);
  }
  return { ok: true };
}

async function buscarOverview(admin: SupabaseClient, userIdAtual: string) {
  const [
    usuarios,
    resProfiles,
    resInvites,
    resEntradas,
    resWatchlist,
    resTranslationsCount,
    resPedidos,
  ] = await Promise.all([
    listarTodosUsuarios(admin),
    admin.from('profiles').select('id, display_name, avatar_url, role, created_at'),
    admin
      .from('invites')
      .select('id, email, name, role, note, token, phone, expires_at, created_at')
      .eq('status', 'pending')
      .order('created_at', { ascending: false }),
    admin.from('watch_entries').select('media_type, tmdb_id, score, comment'),
    admin.from('watchlist').select('tmdb_id', { count: 'exact', head: true }),
    admin.from('translations').select('source_hash', { count: 'exact', head: true }),
    admin
      .from('access_requests')
      .select('id, email, name, phone, note, created_at')
      .order('created_at', { ascending: false }),
  ]);

  const authMap = new Map(usuarios.map((u) => [u.id, u]));
  const perfis = resProfiles.data ?? [];

  const pessoas = perfis
    .map((p) => {
      const authUser = authMap.get(p.id);
      return {
        id: p.id,
        email: authUser?.email ?? 'conta@assisteai',
        displayName:
          typeof p.display_name === 'string' && p.display_name.trim()
            ? p.display_name.trim()
            : null,
        avatarUrl:
          typeof p.avatar_url === 'string' && p.avatar_url.trim()
            ? p.avatar_url.trim()
            : null,
        role: normalizarPapel(p.role),
        createdAt: p.created_at,
        isSelf: p.id === userIdAtual,
      };
    })
    .sort((a, b) => {
      if (a.isSelf !== b.isSelf) return a.isSelf ? -1 : 1;
      if (a.role !== b.role) return a.role === 'director' ? -1 : 1;
      return a.createdAt.localeCompare(b.createdAt);
    });

  const convites = (resInvites.data ?? [])
    .filter((c) => new Date(c.expires_at).getTime() > Date.now())
    .map((c) => ({
      id: c.id,
      email: c.email,
      name: c.name,
      role: normalizarPapel(c.role),
      note: c.note,
      token: c.token,
      phone: c.phone,
      inviteUrl: montarLinkConvite(c.token),
      expiresAt: c.expires_at,
      createdAt: c.created_at,
    }));

  const entradas = resEntradas.data ?? [];
  const titulosUnicos = new Set<string>();
  let notasDadas = 0;
  let comentarios = 0;

  for (const e of entradas) {
    if (typeof e.score === 'number') {
      notasDadas += 1;
      titulosUnicos.add(`${e.media_type}:${e.tmdb_id}`);
    }
    if (typeof e.comment === 'string' && e.comment.trim().length > 0) {
      comentarios += 1;
    }
  }

  return {
    metricas: {
      pessoas: pessoas.length,
      convitesPendentes: convites.length,
      titulosComNota: titulosUnicos.size,
      notasDadas,
      comentarios,
      itensListas: resWatchlist.count ?? 0,
      traducoesEmCache: resTranslationsCount.count ?? 0,
    },
    pessoas,
    convites,
    pedidos: (resPedidos.data ?? []).map((p) => ({
      id: p.id,
      email: p.email,
      name: p.name,
      phone: p.phone,
      note: p.note,
      createdAt: p.created_at,
    })),
  };
}

/** Handler HTTP principal da Edge Function `cabine`. */
export async function handler(req: Request): Promise<Response> {
  const cors = responderCors(req);
  if (cors) return cors;

  if (req.method !== 'POST') {
    return erroResposta('method_not_allowed', 405);
  }

  try {
    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      throw new ErroFuncao('invalid_json', 400);
    }

    const admin = criarClienteAdmin();
    const action = typeof body?.action === 'string' ? body.action : '';

    if (action === 'check_invite_email') {
      return jsonResposta({ ok: true }, 200);
    }

    if (action === 'get_invite') {
      return jsonResposta(await buscarConvitePorToken(admin, body.token), 200);
    }

    if (action === 'accept_invite') {
      return jsonResposta(
        await aceitarConviteComSenha(admin, body.token, body.password),
        200,
      );
    }

    if (action === 'request_access') {
      return jsonResposta(await registrarPedido(admin, body), 200);
    }

    const diretor = await exigirDiretor(req, admin);

    if (action === 'overview') {
      return jsonResposta(await buscarOverview(admin, diretor.user.id), 200);
    }

    if (action === 'create_invite') {
      const email = normalizarEmail(body.email);
      if (!REGEX_EMAIL.test(email)) {
        throw new ErroFuncao('invalid_email', 400);
      }

      const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
      const porWhatsApp = body.channel === 'whatsapp';
      if (
        porWhatsApp ? !REGEX_TELEFONE.test(phone) : phone && !REGEX_TELEFONE.test(phone)
      ) {
        throw new ErroFuncao('invalid_phone', 400);
      }

      const usuarios = await listarTodosUsuarios(admin);
      if (usuarios.some((u) => (u.email ?? '').toLowerCase() === email)) {
        throw new ErroFuncao('already_registered', 409);
      }

      const name =
        typeof body.name === 'string' && body.name.trim()
          ? body.name.trim().slice(0, 80)
          : null;
      const role = normalizarPapel(body.role);
      const note =
        typeof body.note === 'string' && body.note.trim()
          ? body.note.trim().slice(0, 500)
          : null;
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

      await admin
        .from('invites')
        .update({ status: 'cancelled', revoked_at: new Date().toISOString() })
        .eq('email', email)
        .eq('status', 'pending');

      const { data: inserido, error: erroInsert } = await admin
        .from('invites')
        .insert({
          email,
          name,
          role,
          note,
          phone: phone || null,
          invited_by: diretor.user.id,
          status: 'pending',
          expires_at: expiresAt,
        })
        .select('*')
        .single();

      if (erroInsert || !inserido) {
        throw new ErroFuncao('failed_to_create_invite', 500);
      }

      // O convite já existe: se falhar aqui, o pedido só continua na lista.
      const { error: erroPedido } = await admin
        .from('access_requests')
        .delete()
        .eq('email', email);
      if (erroPedido) {
        console.error('Erro ao tirar o pedido de acesso da lista:', erroPedido);
      }

      const inviteUrl = montarLinkConvite(inserido.token);
      // Por WhatsApp quem envia é o Diretor, pelo aparelho dele.
      const emailSent = porWhatsApp
        ? false
        : await tentarEnviarEmailConvite({
            para: email,
            nome: name ?? email.split('@')[0],
            quemConvidou: diretor.displayName,
            recado: note,
            role,
            expiresAt: inserido.expires_at,
            link: inviteUrl,
          });

      return jsonResposta(
        {
          id: inserido.id,
          email: inserido.email,
          name: inserido.name,
          role: normalizarPapel(inserido.role),
          note: inserido.note,
          token: inserido.token,
          phone: inserido.phone,
          expiresAt: inserido.expires_at,
          createdAt: inserido.created_at,
          inviteUrl,
          emailSent,
        },
        200,
      );
    }

    if (action === 'resend_invite') {
      const inviteId = typeof body.inviteId === 'string' ? body.inviteId.trim() : '';
      if (!REGEX_UUID.test(inviteId)) {
        throw new ErroFuncao('invalid_invite_id', 400);
      }

      const novaValidade = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const { data: atualizado, error } = await admin
        .from('invites')
        .update({ expires_at: novaValidade })
        .eq('id', inviteId)
        .eq('status', 'pending')
        .select('*')
        .single();

      if (error || !atualizado) {
        throw new ErroFuncao('invite_not_found', 404);
      }

      const inviteUrl = montarLinkConvite(atualizado.token);
      const emailSent = await tentarEnviarEmailConvite({
        para: atualizado.email,
        nome: atualizado.name ?? atualizado.email.split('@')[0],
        quemConvidou: diretor.displayName,
        recado: atualizado.note,
        role: normalizarPapel(atualizado.role),
        expiresAt: atualizado.expires_at,
        link: inviteUrl,
      });

      return jsonResposta(
        { ok: true, inviteUrl, emailSent, expiresAt: atualizado.expires_at },
        200,
      );
    }

    if (action === 'cancel_invite') {
      const inviteId = typeof body.inviteId === 'string' ? body.inviteId.trim() : '';
      if (!REGEX_UUID.test(inviteId)) {
        throw new ErroFuncao('invalid_invite_id', 400);
      }

      const { error } = await admin
        .from('invites')
        .update({ status: 'cancelled', revoked_at: new Date().toISOString() })
        .eq('id', inviteId)
        .eq('status', 'pending');

      if (error) {
        throw new ErroFuncao('failed_to_cancel_invite', 500);
      }
      return jsonResposta({ ok: true }, 200);
    }

    if (action === 'dismiss_request') {
      const requestId = typeof body.requestId === 'string' ? body.requestId.trim() : '';
      if (!REGEX_UUID.test(requestId)) {
        throw new ErroFuncao('invalid_request_id', 400);
      }

      const { error } = await admin.from('access_requests').delete().eq('id', requestId);
      if (error) {
        throw new ErroFuncao('failed_to_dismiss_request', 500);
      }
      return jsonResposta({ ok: true }, 200);
    }

    if (action === 'mark_whatsapp_shared') {
      const inviteId = typeof body.inviteId === 'string' ? body.inviteId.trim() : '';
      if (!REGEX_UUID.test(inviteId)) {
        throw new ErroFuncao('invalid_invite_id', 400);
      }

      const { error } = await admin
        .from('invites')
        .update({ whatsapp_shared_at: new Date().toISOString() })
        .eq('id', inviteId)
        .eq('status', 'pending');

      if (error) {
        throw new ErroFuncao('failed_to_mark_invite', 500);
      }
      return jsonResposta({ ok: true }, 200);
    }

    if (action === 'change_role') {
      const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
      if (!REGEX_UUID.test(userId)) {
        throw new ErroFuncao('invalid_user_id', 400);
      }

      const novoPapel = normalizarPapel(body.role);
      const { error } = await admin.rpc('cabine_change_role', {
        actor_id: diretor.user.id,
        target_id: userId,
        new_role: novoPapel,
      });
      if (error?.message === 'last_director') {
        throw new ErroFuncao('last_director', 400);
      }

      if (error) {
        throw new ErroFuncao('failed_to_change_role', 500);
      }

      return jsonResposta({ ok: true, role: novoPapel }, 200);
    }

    if (action === 'revoke_user') {
      const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
      if (!REGEX_UUID.test(userId)) {
        throw new ErroFuncao('invalid_user_id', 400);
      }
      if (userId === diretor.user.id) {
        throw new ErroFuncao('cannot_revoke_self', 400);
      }

      const { error } = await admin.rpc('cabine_revoke_user', {
        actor_id: diretor.user.id,
        target_id: userId,
      });
      if (error?.message === 'last_director') {
        throw new ErroFuncao('last_director', 400);
      }
      if (error) {
        throw new ErroFuncao('failed_to_revoke_user', 500);
      }

      return jsonResposta({ ok: true }, 200);
    }

    if (action === 'clear_translations_cache') {
      const { error } = await admin.from('translations').delete().neq('source_hash', '');

      if (error) {
        throw new ErroFuncao('failed_to_clear_cache', 500);
      }

      return jsonResposta({ ok: true }, 200);
    }

    throw new ErroFuncao('unsupported_action', 400);
  } catch (err) {
    if (err instanceof ErroFuncao) {
      return erroResposta(err.code, err.status);
    }
    console.error('Erro inesperado na Edge Function cabine:', err);
    return erroResposta('internal_error', 500);
  }
}

if (import.meta.main) {
  Deno.serve(handler);
}
