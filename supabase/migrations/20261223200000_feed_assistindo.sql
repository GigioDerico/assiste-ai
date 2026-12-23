-- Feed "Na sala agora": único caminho para ler o que outras pessoas estão assistindo.
create function public.assistindo_agora_feed(limite int default 20)
returns table (
  user_id uuid, display_name text, avatar_url text,
  media_type public.media_type, tmdb_id int,
  season_number smallint, episode_number smallint,
  updated_at timestamptz, title text, poster_path text
)
language sql stable security definer set search_path = public
as $$
  select w.user_id,
         coalesce(nullif(btrim(p.display_name), ''), 'Cinéfilo'),
         p.avatar_url, w.media_type, w.tmdb_id,
         w.season_number, w.episode_number, w.updated_at,
         t.title, t.poster_path
  from public.watching_now w
  join public.profiles p on p.id = w.user_id and p.show_watching
  join public.titles t on t.media_type = w.media_type and t.tmdb_id = w.tmdb_id
  where (select auth.uid()) is not null
    and w.updated_at >= now() - interval '7 days'
  order by w.updated_at desc
  limit greatest(1, least(coalesce(limite, 20), 100));
$$;

revoke all on function public.assistindo_agora_feed(int) from public, anon;
grant execute on function public.assistindo_agora_feed(int) to authenticated;
