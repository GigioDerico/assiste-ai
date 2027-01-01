-- Proposta de migração da Reprise. Testada num Postgres local com tabelas mínimas, não no Supabase.

-- 1. A reprise pronta, guardada quando o período fecha. Rever um título depois não muda o passado.
create table public.reprises (
  user_id uuid not null references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('mes', 'ano')),
  inicio date not null,
  dados jsonb not null,
  fora uuid[] not null default '{}',
  datas_conferidas_em timestamptz,
  vista_em timestamptz,
  criada_em timestamptz not null default now(),
  primary key (user_id, tipo, inicio),
  check (inicio = date_trunc(case tipo when 'mes' then 'month' else 'year' end, inicio::timestamp)::date)
);

alter table public.reprises enable row level security;

create policy reprises_select_own on public.reprises
  for select to authenticated using ((select auth.uid()) = user_id);

-- Sem policy de escrita: só a função de borda, com a chave de serviço, grava.

-- 2. Minutos de cada temporada, somados episódio por episódio no TMDB.
create table public.season_runtimes (
  tmdb_id integer not null,
  season_number smallint not null,
  minutos integer not null check (minutos >= 0),
  episodios_com_duracao smallint not null,
  episodios smallint not null,
  fetched_at timestamptz not null default now(),
  primary key (tmdb_id, season_number)
);

alter table public.season_runtimes enable row level security;

create policy season_runtimes_select on public.season_runtimes
  for select to authenticated using (true);
