import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import EmbeddedPostgres from 'embedded-postgres';

const MIGRATIONS = fileURLToPath(new URL('../migrations', import.meta.url));

// O mínimo do Supabase que as migrations usam, com os grants padrão dele:
// tabela e função novas nascem liberadas para anon e authenticated.
const AMBIENTE_SUPABASE = `
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create schema storage;
create schema realtime;
create schema cron;

create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  raw_app_meta_data jsonb default '{}',
  raw_user_meta_data jsonb default '{}',
  created_at timestamptz default now()
);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

create table storage.buckets (
  id text primary key, name text, public boolean default false,
  file_size_limit bigint, allowed_mime_types text[]
);
create table storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text, name text, owner uuid, owner_id text
);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$
  select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1]
$$;

create table realtime.messages (
  id uuid default gen_random_uuid(),
  topic text, extension text, payload jsonb, event text, private boolean
);
alter table realtime.messages enable row level security;
create function realtime.topic() returns text language sql stable as $$
  select nullif(current_setting('realtime.topic', true), '')
$$;
create function realtime.send(payload jsonb, event text, topic text, private boolean default true)
returns void language sql security definer as $$
  insert into realtime.messages (topic, extension, payload, event, private)
  values (topic, 'broadcast', payload, event, private)
$$;
create function cron.schedule(a text, b text, c text) returns bigint language sql as $$
  select 1::bigint
$$;

grant usage on schema public, auth, storage, realtime to anon, authenticated, service_role;
grant select, insert, update on realtime.messages to anon, authenticated;
grant all on storage.objects to anon, authenticated;
alter default privileges in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public
  grant all on functions to anon, authenticated, service_role;
`;

function portaLivre() {
  return new Promise((resolve, reject) => {
    const servidor = net.createServer();
    servidor.on('error', reject);
    servidor.listen(0, '127.0.0.1', () => {
      const { port } = servidor.address();
      servidor.close(() => resolve(port));
    });
  });
}

/**
 * Sobe um Postgres descartável com as migrations. Com `antesDe`, para antes desse
 * arquivo; `aplicarRestantes` roda as que faltam, para testar dados que já existiam.
 */
export async function subirBanco({ antesDe } = {}) {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'assiste-ai-banco-'));
  const postgres = new EmbeddedPostgres({
    databaseDir: path.join(pasta, 'dados'),
    port: await portaLivre(),
    // A limpeza é nossa: no Windows a pasta fica presa por um instante.
    persistent: true,
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    onLog: () => {},
  });
  const abertas = [];

  async function parar() {
    await Promise.allSettled(abertas.map((c) => c.end()));
    await postgres.stop();
    fs.rmSync(pasta, { recursive: true, force: true, maxRetries: 20, retryDelay: 200 });
  }

  /** Cada conexão é independente: é o que permite testar envios simultâneos. */
  async function conectar() {
    const cliente = postgres.getPgClient();
    await cliente.connect();
    abertas.push(cliente);
    return cliente;
  }

  await postgres.initialise();
  await postgres.start();
  try {
    const admin = await conectar();
    await admin.query(AMBIENTE_SUPABASE);
    const aplicar = async (arquivos) => {
      for (const arquivo of arquivos) {
        const sql = fs.readFileSync(path.join(MIGRATIONS, arquivo), 'utf8');
        // pg_cron não existe fora do Supabase; cron.schedule está simulado acima.
        await admin.query(sql.replace(/create extension[^;]*;/gi, ''));
      }
    };
    const arquivos = fs.readdirSync(MIGRATIONS).sort();
    const corte = antesDe ? arquivos.indexOf(antesDe) : arquivos.length;
    if (corte < 0) {
      throw new Error(`Migration não encontrada: ${antesDe}`);
    }
    await aplicar(arquivos.slice(0, corte));
    const aplicarRestantes = () => aplicar(arquivos.slice(corte));
    return { admin, conectar, parar, aplicarRestantes };
  } catch (erro) {
    await parar();
    throw erro;
  }
}

/** Começa uma transação como a pessoa (ou anônimo, sem id), igual ao PostgREST. */
export async function entrarComo(cliente, userId, topico = '') {
  await cliente.query('begin');
  await cliente.query(
    `select set_config('request.jwt.claim.sub', $1, true), set_config('realtime.topic', $2, true)`,
    [userId ?? '', topico],
  );
  await cliente.query(`set local role ${userId ? 'authenticated' : 'anon'}`);
}
