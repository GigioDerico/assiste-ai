-- Importação do IMDb: cache id do IMDb -> TMDB e histórico por pessoa.
create table public.imdb_map (
  imdb_id text primary key check (imdb_id ~ '^tt[0-9]+$'),
  media_type public.media_type,
  tmdb_id int,
  kind text not null check (kind in ('movie', 'tv', 'episode', 'not_found')),
  fetched_at timestamptz not null default now()
);
alter table public.imdb_map enable row level security;
-- sem políticas: só a função importar_imdb (chave de serviço) lê e grava
revoke all on public.imdb_map from anon, authenticated;
grant select, insert, update on public.imdb_map to service_role;

create table public.imdb_imports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('ratings', 'watchlist', 'list')),
  destination text not null check (destination in ('watched', 'watchlist')),
  file_name text check (char_length(file_name) <= 200),
  total int not null default 0,
  imported int not null default 0,
  skipped int not null default 0,
  failed jsonb not null default '[]'::jsonb,
  status text not null default 'running' check (status in ('running', 'done', 'error')),
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
alter table public.imdb_imports enable row level security;
create index imdb_imports_usuario on public.imdb_imports (user_id, created_at desc);

revoke all on public.imdb_imports from anon, authenticated;
-- Os números só a função atualiza.
grant select, insert (kind, destination, file_name, total) on public.imdb_imports to authenticated;
grant select, update on public.imdb_imports to service_role;

create policy "le as proprias importacoes" on public.imdb_imports
  for select to authenticated using (user_id = (select auth.uid()));
create policy "cria as proprias importacoes" on public.imdb_imports
  for insert to authenticated with check (user_id = (select auth.uid()));
