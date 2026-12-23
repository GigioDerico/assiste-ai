-- "Meus grupos" mostra a última mensagem. Só quem está no grupo recebe o texto.
drop function public.grupos_visiveis();
create function public.grupos_visiveis()
returns table (
  id uuid, name text, created_by uuid, criador text,
  aprovado boolean, membros bigint, sou_membro boolean,
  titulo text, poster_path text,
  media_type public.media_type, tmdb_id int,
  ultima_texto text, ultima_autor text, ultima_em timestamptz
)
language sql stable security definer set search_path = public
as $$
  select g.id, g.name, g.created_by,
         coalesce(nullif(btrim(p.display_name), ''), 'Cinéfilo'),
         g.approved_at is not null,
         (select count(*) from public.chat_group_members m where m.group_id = g.id),
         exists (
           select 1 from public.chat_group_members m
           where m.group_id = g.id and m.user_id = (select auth.uid())
         ),
         t.title, t.poster_path, g.media_type, g.tmdb_id,
         u.body, u.autor, u.created_at
  from public.chat_groups g
  left join public.profiles p on p.id = g.created_by
  left join public.titles t on t.media_type = g.media_type and t.tmdb_id = g.tmdb_id
  left join lateral (
    select left(m.body, 120) as body,
           coalesce(nullif(btrim(a.display_name), ''), 'Cinéfilo') as autor,
           m.created_at
    from public.chat_messages m
    left join public.profiles a on a.id = m.user_id
    where m.group_id = g.id
      and m.deleted_at is null
      and m.created_at >= now() - interval '15 days'
      and public.pode_no_canal_do_grupo('grupo:' || g.id::text)
    order by m.created_at desc
    limit 1
  ) u on true
  where (select auth.uid()) is not null
    and (
      g.approved_at is not null
      or g.created_by = (select auth.uid())
      or (select public.is_director())
    )
  order by (g.approved_at is not null), lower(g.name);
$$;
revoke all on function public.grupos_visiveis() from public, anon;
grant execute on function public.grupos_visiveis() to authenticated;
