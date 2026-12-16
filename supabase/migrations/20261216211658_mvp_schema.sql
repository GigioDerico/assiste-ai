-- Schema MVP do Assiste Aí: enum, 7 tabelas, RLS e 4 gatilhos.

create type public.media_type as enum ('movie', 'tv');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  theme text not null default 'neutro'
    check (theme in ('neutro', 'romance', 'suspense', 'dica_streaming')),
  show_translate boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.titles (
  media_type public.media_type not null,
  tmdb_id int not null,
  imdb_id text,
  title text not null,
  year smallint,
  poster_path text,
  tmdb_vote_average numeric(3,1),
  season_count smallint,
  details jsonb not null,
  fetched_at timestamptz not null default now(),
  primary key (media_type, tmdb_id)
);

create table public.watch_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  media_type public.media_type not null,
  tmdb_id int not null,
  season_number smallint,
  score smallint check (score between 1 and 10),
  comment text check (char_length(comment) <= 5000),
  watched_on date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique nulls not distinct (user_id, media_type, tmdb_id, season_number),
  check (season_number is null or media_type = 'tv')
);

create table public.watchlist (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  media_type public.media_type not null,
  tmdb_id int not null,
  added_at timestamptz not null default now(),
  primary key (user_id, media_type, tmdb_id)
);

create table public.external_ratings (
  imdb_id text primary key,
  imdb_rating numeric(3,1),
  imdb_votes int,
  rotten_tomatoes smallint,
  metacritic smallint,
  raw jsonb not null,
  fetched_at timestamptz not null default now()
);

create table public.translations (
  source_hash text primary key,
  source_text text not null,
  translated_text text not null,
  model text not null,
  created_at timestamptz not null default now()
);

create table public.recently_viewed (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  media_type public.media_type not null,
  tmdb_id int not null,
  viewed_at timestamptz not null default now(),
  primary key (user_id, media_type, tmdb_id),
  foreign key (media_type, tmdb_id) references public.titles (media_type, tmdb_id) on delete cascade
);

-- Row Level Security em todas as 7 tabelas.
alter table public.profiles enable row level security;
alter table public.titles enable row level security;
alter table public.watch_entries enable row level security;
alter table public.watchlist enable row level security;
alter table public.recently_viewed enable row level security;
alter table public.external_ratings enable row level security;
alter table public.translations enable row level security;

-- profiles: acesso exclusivo ao próprio usuário autenticado.
create policy profiles_select_own
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

create policy profiles_insert_own
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy profiles_update_own
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy profiles_delete_own
  on public.profiles
  for delete
  to authenticated
  using ((select auth.uid()) = id);

-- watch_entries: acesso exclusivo ao próprio usuário autenticado.
create policy watch_entries_select_own
  on public.watch_entries
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy watch_entries_insert_own
  on public.watch_entries
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy watch_entries_update_own
  on public.watch_entries
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy watch_entries_delete_own
  on public.watch_entries
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- watchlist: acesso exclusivo ao próprio usuário autenticado.
create policy watchlist_select_own
  on public.watchlist
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy watchlist_insert_own
  on public.watchlist
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy watchlist_update_own
  on public.watchlist
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy watchlist_delete_own
  on public.watchlist
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- recently_viewed: acesso exclusivo ao próprio usuário autenticado.
create policy recently_viewed_select_own
  on public.recently_viewed
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy recently_viewed_insert_own
  on public.recently_viewed
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy recently_viewed_update_own
  on public.recently_viewed
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy recently_viewed_delete_own
  on public.recently_viewed
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- titles: leitura liberada para usuários autenticados; escrita somente via service_role.
create policy titles_select_authenticated
  on public.titles
  for select
  to authenticated
  using (true);

-- external_ratings e translations: sem políticas para clientes; acesso exclusivo via service_role.

-- Gatilho 1: cria o perfil do usuário no primeiro cadastro em auth.users.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id)
  values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Gatilho 2: remove o título da watchlist quando marcado como assistido.
create function public.remove_from_watchlist_on_watch()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  delete from public.watchlist
  where user_id = new.user_id
    and media_type = new.media_type
    and tmdb_id = new.tmdb_id;
  return new;
end;
$$;

create trigger watch_entries_remove_from_watchlist
  after insert on public.watch_entries
  for each row
  execute function public.remove_from_watchlist_on_watch();

-- Gatilho 3: mantém updated_at atualizado em alterações de watch_entries.
create function public.set_watch_entries_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger watch_entries_set_updated_at
  before update on public.watch_entries
  for each row
  execute function public.set_watch_entries_updated_at();

-- Gatilho 4: mantém no máximo os 20 títulos vistos mais recentemente por usuário.
create function public.trim_recently_viewed()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  delete from public.recently_viewed
  where user_id = new.user_id
    and (media_type, tmdb_id) not in (
      select media_type, tmdb_id
      from public.recently_viewed
      where user_id = new.user_id
      order by viewed_at desc, media_type asc, tmdb_id asc
      limit 20
    );
  return null;
end;
$$;

create trigger recently_viewed_trim
  after insert or update on public.recently_viewed
  for each row
  execute function public.trim_recently_viewed();
