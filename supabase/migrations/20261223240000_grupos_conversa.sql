-- Grupos de conversa ao vivo. As mensagens não são guardadas: passam só pelo Realtime.
create table public.chat_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 3 and 60),
  created_by uuid not null default auth.uid() references auth.users (id) on delete cascade,
  approved_at timestamptz,
  approved_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.chat_group_members (
  group_id uuid not null references public.chat_groups (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

alter table public.chat_groups enable row level security;
alter table public.chat_group_members enable row level security;

revoke all on public.chat_groups, public.chat_group_members from anon, authenticated;
grant select, delete, insert (name) on public.chat_groups to authenticated;
grant select, delete, insert (group_id) on public.chat_group_members to authenticated;
grant select, insert, update, delete on public.chat_groups, public.chat_group_members
  to service_role;

create policy "le grupo aprovado, proprio ou como diretor" on public.chat_groups
  for select to authenticated using (
    approved_at is not null
    or created_by = (select auth.uid())
    or (select public.is_director())
  );
create policy "cria grupo pendente" on public.chat_groups
  for insert to authenticated with check (
    created_by = (select auth.uid()) and approved_at is null and approved_by is null
  );
create policy "apaga o proprio grupo ou como diretor" on public.chat_groups
  for delete to authenticated using (
    created_by = (select auth.uid()) or (select public.is_director())
  );

create policy "le a propria associacao" on public.chat_group_members
  for select to authenticated using (user_id = (select auth.uid()));
create policy "entra em grupo aprovado" on public.chat_group_members
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.chat_groups g
      where g.id = group_id and g.approved_at is not null
    )
  );
create policy "sai do grupo" on public.chat_group_members
  for delete to authenticated using (user_id = (select auth.uid()));

create function public.incluir_criador_no_grupo()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.chat_group_members (group_id, user_id) values (new.id, new.created_by);
  return new;
end;
$$;
revoke all on function public.incluir_criador_no_grupo() from public, anon, authenticated;
create trigger chat_groups_incluir_criador
  after insert on public.chat_groups
  for each row execute function public.incluir_criador_no_grupo();

create function public.aprovar_grupo(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_director() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.chat_groups
     set approved_at = now(), approved_by = auth.uid()
   where id = p_id and approved_at is null;
end;
$$;

create function public.grupos_visiveis()
returns table (
  id uuid, name text, created_by uuid, criador text,
  aprovado boolean, membros bigint, sou_membro boolean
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
         )
  from public.chat_groups g
  left join public.profiles p on p.id = g.created_by
  where (select auth.uid()) is not null
    and (
      g.approved_at is not null
      or g.created_by = (select auth.uid())
      or (select public.is_director())
    )
  order by (g.approved_at is not null), lower(g.name);
$$;

create function public.pode_no_canal_do_grupo(topico text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.chat_group_members m
    join public.chat_groups g on g.id = m.group_id and g.approved_at is not null
    where m.user_id = (select auth.uid()) and 'grupo:' || g.id::text = topico
  );
$$;

revoke all on function public.aprovar_grupo(uuid) from public, anon;
revoke all on function public.grupos_visiveis() from public, anon;
revoke all on function public.pode_no_canal_do_grupo(text) from public, anon;
grant execute on function public.aprovar_grupo(uuid) to authenticated;
grant execute on function public.grupos_visiveis() to authenticated;
grant execute on function public.pode_no_canal_do_grupo(text) to authenticated;

-- Canal privado do grupo (realtime.messages já tem RLS ligado).
create policy "membro recebe no canal do grupo" on realtime.messages
  for select to authenticated using (
    extension in ('broadcast', 'presence')
    and public.pode_no_canal_do_grupo((select realtime.topic()))
  );
create policy "membro envia no canal do grupo" on realtime.messages
  for insert to authenticated with check (
    extension in ('broadcast', 'presence')
    and public.pode_no_canal_do_grupo((select realtime.topic()))
  );
