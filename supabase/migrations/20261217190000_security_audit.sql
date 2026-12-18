-- Auth only creates application accounts with a server-supplied invite token.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  invitation public.invites%rowtype;
begin
  update public.invites
  set status = 'accepted', accepted_at = now()
  where token::text = new.raw_app_meta_data->>'invite_token'
    and lower(email) = lower(new.email)
    and status = 'pending' and expires_at > now()
  returning * into invitation;
  if not found then
    raise exception 'valid_invite_required';
  end if;
  insert into public.profiles (id, role, display_name)
  values (new.id, invitation.role, invitation.name);
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Prevent deletion/recreation of a profile independently from its Auth account.
revoke delete on public.profiles from anon, authenticated;

-- Normalize existing addresses for literal equality.
-- The existing pending-email unique index already uses lower(email).
update public.invites set email = lower(email) where email <> lower(email);

drop policy bug_reports_insert_own on public.bug_reports;
create policy bug_reports_insert_own on public.bug_reports
  for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'novo' and resolved_at is null);

-- Both administrative actions serialize on the same transaction lock.
create function public.cabine_change_role(actor_id uuid, target_id uuid, new_role text)
returns void language plpgsql set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(72170180000);
  if not exists (select 1 from profiles where id = actor_id and role = 'director') then
    raise exception 'forbidden';
  end if;
  if new_role = 'critic' and not exists
    (select 1 from profiles where role = 'director' and id <> target_id) then
    raise exception 'last_director';
  end if;
  update profiles set role = new_role where id = target_id;
end;
$$;

create function public.cabine_revoke_user(actor_id uuid, target_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(72170180000);
  if actor_id = target_id or not exists
    (select 1 from profiles where id = actor_id and role = 'director') then
    raise exception 'forbidden';
  end if;
  if not exists (select 1 from profiles where role = 'director' and id <> target_id) then
    raise exception 'last_director';
  end if;
  delete from auth.users where id = target_id;
end;
$$;
revoke all on function public.cabine_change_role(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.cabine_revoke_user(uuid, uuid) from public, anon, authenticated;
grant execute on function public.cabine_change_role(uuid, uuid, text) to service_role;
grant execute on function public.cabine_revoke_user(uuid, uuid) to service_role;
