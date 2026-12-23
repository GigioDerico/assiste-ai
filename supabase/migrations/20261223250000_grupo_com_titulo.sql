-- Todo grupo novo é sobre um filme ou série. Colunas anuláveis para não apagar grupos já criados.
alter table public.chat_groups
  add column media_type public.media_type,
  add column tmdb_id int,
  add constraint chat_groups_titulo_fkey foreign key (media_type, tmdb_id)
    references public.titles (media_type, tmdb_id),
  add constraint chat_groups_titulo_completo
    check ((media_type is null) = (tmdb_id is null));

grant insert (media_type, tmdb_id) on public.chat_groups to authenticated;

drop policy "cria grupo pendente" on public.chat_groups;
create policy "cria grupo pendente" on public.chat_groups
  for insert to authenticated with check (
    created_by = (select auth.uid())
    and approved_at is null and approved_by is null
    and tmdb_id is not null
  );

drop function public.grupos_visiveis();
create function public.grupos_visiveis()
returns table (
  id uuid, name text, created_by uuid, criador text,
  aprovado boolean, membros bigint, sou_membro boolean,
  titulo text, poster_path text,
  media_type public.media_type, tmdb_id int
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
         t.title, t.poster_path, g.media_type, g.tmdb_id
  from public.chat_groups g
  left join public.profiles p on p.id = g.created_by
  left join public.titles t on t.media_type = g.media_type and t.tmdb_id = g.tmdb_id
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

-- Pessoas do grupo: só para quem está nele, ou o Diretor.
create function public.membros_do_grupo(p_id uuid)
returns table (user_id uuid, display_name text, avatar_url text)
language sql stable security definer set search_path = public
as $$
  select m.user_id,
         coalesce(nullif(btrim(p.display_name), ''), 'Cinéfilo'),
         p.avatar_url
  from public.chat_group_members m
  left join public.profiles p on p.id = m.user_id
  where m.group_id = p_id
    and (
      (select public.is_director())
      or exists (
        select 1 from public.chat_group_members eu
        where eu.group_id = p_id and eu.user_id = (select auth.uid())
      )
    )
  order by lower(p.display_name), m.joined_at;
$$;
revoke all on function public.membros_do_grupo(uuid) from public, anon;
grant execute on function public.membros_do_grupo(uuid) to authenticated;
