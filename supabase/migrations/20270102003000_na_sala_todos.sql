-- Libera "Na sala" no Cineclube para todas as pessoas do app que deixam
-- `show_watching = true`, sem exigir dividir um grupo aprovado em comum.
create or replace function public.assistindo_agora_feed(limite int default 20)
returns table (
  user_id uuid,
  display_name text,
  avatar_url text,
  media_type public.media_type,
  tmdb_id int,
  season_number smallint,
  episode_number smallint,
  updated_at timestamptz,
  title text,
  poster_path text,
  grupo text
)
language sql
stable
security definer
set search_path = public
as $$
  select w.user_id,
         coalesce(nullif(btrim(p.display_name), ''), 'Cinéfilo'),
         p.avatar_url,
         w.media_type,
         w.tmdb_id,
         w.season_number,
         w.episode_number,
         w.updated_at,
         t.title,
         t.poster_path,
         c.name
  from public.watching_now w
  join public.profiles p on p.id = w.user_id and p.show_watching
  join public.titles t on t.media_type = w.media_type and t.tmdb_id = w.tmdb_id
  left join lateral (
    select g.name
    from public.chat_group_members eu
    join public.chat_group_members dele
      on dele.group_id = eu.group_id and dele.user_id = w.user_id
    join public.chat_groups g on g.id = eu.group_id and g.approved_at is not null
    where eu.user_id = (select auth.uid())
    order by (g.media_type = w.media_type and g.tmdb_id = w.tmdb_id) desc nulls last,
             lower(g.name)
    limit 1
  ) c on true
  where (select auth.uid()) is not null
    and w.updated_at >= now() - interval '7 days'
  order by w.updated_at desc
  limit greatest(1, least(coalesce(limite, 20), 100));
$$;
revoke all on function public.assistindo_agora_feed(int) from public, anon;
grant execute on function public.assistindo_agora_feed(int) to authenticated;
