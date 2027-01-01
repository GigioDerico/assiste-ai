-- Reprise (retrospectiva mensal e anual) e cache de duração de temporadas do TMDB.
-- Rodar antes de publicar a função de borda e o app.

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

revoke all on public.reprises from anon, authenticated;
grant select on public.reprises to authenticated;
grant select, insert, update, delete on public.reprises to service_role;

create policy reprises_select_own on public.reprises
  for select to authenticated using ((select auth.uid()) = user_id);

-- Sem policy de escrita: só a função de borda, com a chave de serviço, grava.

-- 2. Minutos de cada temporada, somados episódio por episódio no TMDB.
create table public.season_runtimes (
  tmdb_id integer not null check (tmdb_id > 0),
  season_number smallint not null check (season_number >= 1),
  minutos integer not null check (minutos >= 0),
  episodios_com_duracao smallint not null check (episodios_com_duracao >= 0),
  episodios smallint not null check (episodios >= 0 and episodios_com_duracao <= episodios),
  fetched_at timestamptz not null default now(),
  primary key (tmdb_id, season_number)
);

alter table public.season_runtimes enable row level security;

revoke all on public.season_runtimes from anon, authenticated;
grant select on public.season_runtimes to authenticated;
grant select, insert, update on public.season_runtimes to service_role;

create policy season_runtimes_select on public.season_runtimes
  for select to authenticated using (true);
