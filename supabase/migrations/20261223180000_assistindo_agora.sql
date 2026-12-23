-- Terceira lista pessoal: o que cada pessoa está assistindo agora.
create table public.watching_now (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  media_type public.media_type not null,
  tmdb_id int not null,
  season_number smallint,
  episode_number smallint,
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, media_type, tmdb_id),
  foreign key (media_type, tmdb_id) references public.titles (media_type, tmdb_id),
  -- "is not null" é obrigatório: um check que resulta em NULL passa.
  check (
    (media_type = 'movie' and season_number is null and episode_number is null)
    or (
      media_type = 'tv'
      and season_number is not null and season_number >= 1
      and episode_number is not null and episode_number >= 1
    )
  )
);
create index watching_now_updated_idx on public.watching_now (updated_at desc);
alter table public.watching_now enable row level security;
grant select, insert, update, delete on public.watching_now to authenticated;

create policy watching_now_select_own on public.watching_now
  for select to authenticated using (user_id = (select auth.uid()));
create policy watching_now_insert_own on public.watching_now
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy watching_now_update_own on public.watching_now
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy watching_now_delete_own on public.watching_now
  for delete to authenticated using (user_id = (select auth.uid()));

alter table public.profiles add column show_watching boolean not null default true;
grant insert (show_watching), update (show_watching) on public.profiles to authenticated;

create function public.set_watching_now_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger watching_now_set_updated_at
  before update on public.watching_now
  for each row execute function public.set_watching_now_updated_at();

create function public.remove_from_watchlist_on_watching()
returns trigger language plpgsql set search_path = public as $$
begin
  delete from public.watchlist
  where user_id = new.user_id
    and media_type = new.media_type
    and tmdb_id = new.tmdb_id;
  return new;
end;
$$;

create trigger watching_now_remove_from_watchlist
  after insert on public.watching_now
  for each row execute function public.remove_from_watchlist_on_watching();

-- Fim: filme assistido, série inteira ou última temporada saem de "Em exibição".
-- O app grava com upsert, por isso o update também conta quando a data muda.
create function public.end_watching_on_watch()
returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.watched_on is not distinct from old.watched_on then
    return new;
  end if;

  delete from public.watching_now w
  where w.user_id = new.user_id
    and w.media_type = new.media_type
    and w.tmdb_id = new.tmdb_id
    and (
      new.season_number is null
      or new.season_number = (
        select t.season_count from public.titles t
        where t.media_type = new.media_type and t.tmdb_id = new.tmdb_id
      )
    );
  return new;
end;
$$;

create trigger watch_entries_end_watching
  after insert or update on public.watch_entries
  for each row execute function public.end_watching_on_watch();
