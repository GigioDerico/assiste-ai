-- Avaliações da comunidade por título (RPC SECURITY DEFINER) + tabela/bucket de reportes do beta.

create or replace function public.avaliacoes_do_titulo(
  p_media_type text,
  p_tmdb_id integer
)
returns table (
  id uuid,
  user_id uuid,
  display_name text,
  avatar_url text,
  season_number integer,
  score integer,
  score_story integer,
  score_acting integer,
  score_audiovisual integer,
  comment text,
  watched_on date,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    w.id,
    w.user_id,
    coalesce(nullif(btrim(p.display_name), ''), 'Cinéfilo') as display_name,
    p.avatar_url,
    w.season_number,
    w.score,
    w.score_story,
    w.score_acting,
    w.score_audiovisual,
    w.comment,
    w.watched_on,
    w.updated_at
  from public.watch_entries w
  left join public.profiles p on p.id = w.user_id
  where (select auth.uid()) is not null
    and w.media_type::text = p_media_type
    and w.tmdb_id = p_tmdb_id
    and (
      w.score is not null
      or (w.comment is not null and btrim(w.comment) <> '')
    )
  order by w.watched_on desc, w.updated_at desc;
$$;

revoke all on function public.avaliacoes_do_titulo(text, integer) from public;
grant execute on function public.avaliacoes_do_titulo(text, integer) to authenticated, service_role;

create table if not exists public.bug_reports (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  screen text not null,
  description text not null
    check (char_length(btrim(description)) >= 10 and char_length(description) <= 4000),
  error_code text,
  screenshot_path text,
  device_info jsonb not null default '{}'::jsonb,
  status text not null default 'novo'
    check (status in ('novo', 'em_analise', 'resolvido')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists idx_bug_reports_status_created
  on public.bug_reports (status, created_at desc);

create index if not exists idx_bug_reports_user_created
  on public.bug_reports (user_id, created_at desc);

alter table public.bug_reports enable row level security;

drop policy if exists bug_reports_insert_own on public.bug_reports;
create policy bug_reports_insert_own
  on public.bug_reports
  for insert
  to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists bug_reports_select_own_or_director on public.bug_reports;
create policy bug_reports_select_own_or_director
  on public.bug_reports
  for select
  to authenticated
  using (user_id = (select auth.uid()) or public.is_director());

drop policy if exists bug_reports_update_director on public.bug_reports;
create policy bug_reports_update_director
  on public.bug_reports
  for update
  to authenticated
  using (public.is_director())
  with check (public.is_director());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'reportes',
  'reportes',
  false,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists reportes_insert_own on storage.objects;
create policy reportes_insert_own
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'reportes'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists reportes_select_own_or_director on storage.objects;
create policy reportes_select_own_or_director
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'reportes'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or public.is_director()
    )
  );
