-- Papéis (Diretor / Crítico) e tabela de convites com validade de 7 dias.

alter table public.profiles
  add column if not exists role text not null default 'critic'
    check (role in ('director', 'critic'));

-- Garante que o primeiro usuário já existente seja Diretor caso nenhum exista ainda.
do $$
begin
  if not exists (select 1 from public.profiles where role = 'director') then
    update public.profiles
    set role = 'director'
    where id = (
      select id from public.profiles order by created_at asc limit 1
    );
  end if;
end
$$;

create or replace function public.is_director()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'director'
  );
$$;

revoke all on function public.is_director() from public;
grant execute on function public.is_director() to authenticated, service_role;

create table if not exists public.invites (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  name text check (char_length(name) <= 80),
  role text not null default 'critic'
    check (role in ('director', 'critic')),
  note text check (char_length(note) <= 500),
  token uuid not null default gen_random_uuid() unique,
  invited_by uuid references auth.users (id) on delete set null,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'cancelled', 'expired')),
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  revoked_at timestamptz
);

create unique index if not exists invites_pending_email_idx
  on public.invites (lower(email))
  where status = 'pending';

alter table public.invites enable row level security;

create policy invites_select_director
  on public.invites
  for select
  to authenticated
  using (public.is_director());

create policy invites_insert_director
  on public.invites
  for insert
  to authenticated
  with check (public.is_director());

create policy invites_update_director
  on public.invites
  for update
  to authenticated
  using (public.is_director())
  with check (public.is_director());

create policy invites_delete_director
  on public.invites
  for delete
  to authenticated
  using (public.is_director());

-- Atualiza gatilho de criação de perfil para aplicar papel/nome de convite pendente
-- ou tornar Diretor o primeiro usuário cadastrado no projeto.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text := 'critic';
  v_name text := null;
  v_invite record;
begin
  select id, role, name
  into v_invite
  from public.invites
  where lower(email) = lower(coalesce(new.email, ''))
    and status = 'pending'
    and expires_at > now()
  order by created_at desc
  limit 1;

  if found then
    v_role := v_invite.role;
    v_name := v_invite.name;
    update public.invites
    set status = 'accepted',
        accepted_at = now()
    where id = v_invite.id;
  elsif not exists (select 1 from public.profiles where role = 'director') then
    v_role := 'director';
  end if;

  insert into public.profiles (id, role, display_name)
  values (new.id, v_role, v_name)
  on conflict (id) do update
    set role = coalesce(public.profiles.role, excluded.role),
        display_name = coalesce(public.profiles.display_name, excluded.display_name);

  return new;
end;
$$;
