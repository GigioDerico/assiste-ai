-- Cineclube V2: descrição, entrada aberta ou com aprovação do dono, não lidas
-- e "Na sala agora" só para quem divide um grupo.
alter table public.chat_groups
  add column description text check (char_length(description) <= 140),
  add column entry text not null default 'open' check (entry in ('open', 'approval'));
grant insert (description, entry) on public.chat_groups to authenticated;

-- O título passa a ser opcional.
drop policy "cria grupo pendente" on public.chat_groups;
create policy "cria grupo pendente" on public.chat_groups
  for insert to authenticated with check (
    created_by = (select auth.uid()) and approved_at is null and approved_by is null
  );

alter table public.chat_group_members
  add column last_read_at timestamptz not null default now();

-- Entrar direto só em grupo aberto.
drop policy "entra em grupo aprovado" on public.chat_group_members;
create policy "entra em grupo aberto" on public.chat_group_members
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.chat_groups g
      where g.id = group_id and g.approved_at is not null and g.entry = 'open'
    )
  );

create table public.chat_join_requests (
  group_id uuid not null references public.chat_groups (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
alter table public.chat_join_requests enable row level security;
revoke all on public.chat_join_requests from anon, authenticated;
grant select, delete, insert (group_id) on public.chat_join_requests to authenticated;
grant select, insert, update, delete on public.chat_join_requests to service_role;
create policy "le o proprio pedido" on public.chat_join_requests
  for select to authenticated using (user_id = (select auth.uid()));
create policy "pede para entrar" on public.chat_join_requests
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.chat_groups g
      where g.id = group_id and g.approved_at is not null and g.entry = 'approval'
    )
  );
create policy "cancela o proprio pedido" on public.chat_join_requests
  for delete to authenticated using (user_id = (select auth.uid()));

create function public.eh_dono_do_grupo(p_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.chat_groups
    where id = p_id and created_by = (select auth.uid())
  );
$$;

create function public.pedidos_do_grupo(p_id uuid)
returns table (user_id uuid, display_name text, avatar_url text)
language sql stable security definer set search_path = public
as $$
  select r.user_id,
         coalesce(nullif(btrim(p.display_name), ''), 'Cinéfilo'),
         p.avatar_url
  from public.chat_join_requests r
  left join public.profiles p on p.id = r.user_id
  where r.group_id = p_id and public.eh_dono_do_grupo(p_id)
  order by r.created_at;
$$;

create function public.responder_pedido(p_grupo uuid, p_usuario uuid, p_aceitar boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.eh_dono_do_grupo(p_grupo) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.chat_join_requests
   where group_id = p_grupo and user_id = p_usuario;
  if found and p_aceitar then
    insert into public.chat_group_members (group_id, user_id)
    values (p_grupo, p_usuario)
    on conflict do nothing;
  end if;
end;
$$;

create function public.marcar_lido(p_id uuid)
returns void language sql security definer set search_path = public as $$
  update public.chat_group_members set last_read_at = now()
   where group_id = p_id and user_id = (select auth.uid());
$$;

revoke all on function public.eh_dono_do_grupo(uuid) from public, anon;
revoke all on function public.pedidos_do_grupo(uuid) from public, anon;
revoke all on function public.responder_pedido(uuid, uuid, boolean) from public, anon;
revoke all on function public.marcar_lido(uuid) from public, anon;
grant execute on function public.eh_dono_do_grupo(uuid) to authenticated;
grant execute on function public.pedidos_do_grupo(uuid) to authenticated;
grant execute on function public.responder_pedido(uuid, uuid, boolean) to authenticated;
grant execute on function public.marcar_lido(uuid) to authenticated;

drop function public.grupos_visiveis();
create function public.grupos_visiveis()
returns table (
  id uuid, name text, created_by uuid, criador text,
  aprovado boolean, membros bigint, sou_membro boolean,
  titulo text, poster_path text,
  media_type public.media_type, tmdb_id int,
  ultima_texto text, ultima_autor text, ultima_em timestamptz,
  ultima_autor_id uuid, descricao text, entrada text, criado_em timestamptz,
  nao_lidas bigint, pedi boolean, pedidos bigint, amostra jsonb
)
language sql stable security definer set search_path = public
as $$
  select g.id, g.name, g.created_by,
         coalesce(nullif(btrim(p.display_name), ''), 'Cinéfilo'),
         g.approved_at is not null,
         (select count(*) from public.chat_group_members m where m.group_id = g.id),
         eu.user_id is not null,
         t.title, t.poster_path, g.media_type, g.tmdb_id,
         u.body, u.autor, u.created_at, u.user_id,
         g.description, g.entry, g.created_at,
         case when eu.user_id is null or g.approved_at is null then 0 else (
           select count(*) from public.chat_messages m
           where m.group_id = g.id
             and m.deleted_at is null
             and m.user_id <> eu.user_id
             and m.created_at > eu.last_read_at
             and m.created_at >= now() - interval '15 days'
         ) end,
         exists (
           select 1 from public.chat_join_requests r
           where r.group_id = g.id and r.user_id = (select auth.uid())
         ),
         case when g.created_by = (select auth.uid()) then (
           select count(*) from public.chat_join_requests r where r.group_id = g.id
         ) else 0 end,
         coalesce((
           select jsonb_agg(jsonb_build_object('nome', a.nome, 'avatarUrl', a.avatar_url))
           from (
             select coalesce(nullif(btrim(mp.display_name), ''), 'Cinéfilo') as nome,
                    mp.avatar_url
             from public.chat_group_members m
             left join public.profiles mp on mp.id = m.user_id
             where m.group_id = g.id
             order by m.joined_at
             limit 4
           ) a
         ), '[]'::jsonb)
  from public.chat_groups g
  left join public.profiles p on p.id = g.created_by
  left join public.titles t on t.media_type = g.media_type and t.tmdb_id = g.tmdb_id
  left join public.chat_group_members eu
    on eu.group_id = g.id and eu.user_id = (select auth.uid())
  left join lateral (
    select left(m.body, 120) as body,
           coalesce(nullif(btrim(a.display_name), ''), 'Cinéfilo') as autor,
           m.created_at, m.user_id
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

drop function public.assistindo_agora_feed(int);
create function public.assistindo_agora_feed(limite int default 20)
returns table (
  user_id uuid, display_name text, avatar_url text,
  media_type public.media_type, tmdb_id int,
  season_number smallint, episode_number smallint,
  updated_at timestamptz, title text, poster_path text, grupo text
)
language sql stable security definer set search_path = public
as $$
  select w.user_id,
         coalesce(nullif(btrim(p.display_name), ''), 'Cinéfilo'),
         p.avatar_url, w.media_type, w.tmdb_id,
         w.season_number, w.episode_number, w.updated_at,
         t.title, t.poster_path, c.name
  from public.watching_now w
  join public.profiles p on p.id = w.user_id and p.show_watching
  join public.titles t on t.media_type = w.media_type and t.tmdb_id = w.tmdb_id
  -- Precisa dividir um grupo aprovado; mostra um deles, de preferência o do título.
  join lateral (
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
  where w.updated_at >= now() - interval '7 days'
  order by w.updated_at desc
  limit greatest(1, least(coalesce(limite, 20), 100));
$$;
revoke all on function public.assistindo_agora_feed(int) from public, anon;
grant execute on function public.assistindo_agora_feed(int) to authenticated;
