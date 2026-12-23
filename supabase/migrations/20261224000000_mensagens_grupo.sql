-- Mensagens dos grupos: ficam 15 dias, no máximo 500 por grupo e 10 por minuto por pessoa.
create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.chat_groups (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by uuid references auth.users (id) on delete set null,
  constraint chat_messages_texto check (
    deleted_at is not null or char_length(btrim(body)) between 1 and 1000
  )
);
create index chat_messages_grupo_idx on public.chat_messages (group_id, created_at desc);
create index chat_messages_autor_idx on public.chat_messages (user_id, created_at desc);
alter table public.chat_messages enable row level security;

revoke all on public.chat_messages from anon, authenticated;
grant select, insert (group_id, body) on public.chat_messages to authenticated;
grant select, insert, update, delete on public.chat_messages to service_role;

create policy "membro le as mensagens" on public.chat_messages
  for select to authenticated using (
    public.pode_no_canal_do_grupo('grupo:' || group_id::text)
  );
create policy "membro escreve no grupo" on public.chat_messages
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and public.pode_no_canal_do_grupo('grupo:' || group_id::text)
  );

create function public.limitar_mensagens()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (
    select count(*) from public.chat_messages
    where user_id = new.user_id and created_at > now() - interval '1 minute'
  ) >= 10 then
    raise exception 'rate_limited';
  end if;
  return new;
end;
$$;

-- Corta o excesso do grupo e avisa a sala. Quem envia o aviso é o banco, não o aparelho.
create function public.publicar_mensagem()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from public.chat_messages
  where id in (
    select id from public.chat_messages
    where group_id = new.group_id
    order by created_at desc
    offset 500
  );
  perform realtime.send(
    (
      select jsonb_build_object(
        'id', new.id,
        'userId', new.user_id,
        'nome', coalesce(nullif(btrim(p.display_name), ''), 'Cinéfilo'),
        'avatarUrl', p.avatar_url,
        'texto', new.body,
        'enviadaEm', new.created_at
      )
      from (select 1) um
      left join public.profiles p on p.id = new.user_id
    ),
    'mensagem', 'grupo:' || new.group_id::text, true
  );
  return null;
end;
$$;

revoke all on function public.limitar_mensagens() from public, anon, authenticated;
revoke all on function public.publicar_mensagem() from public, anon, authenticated;
create trigger chat_messages_limite before insert on public.chat_messages
  for each row execute function public.limitar_mensagens();
create trigger chat_messages_publicar after insert on public.chat_messages
  for each row execute function public.publicar_mensagem();

create function public.apagar_mensagem(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  grupo uuid;
begin
  update public.chat_messages
     set deleted_at = now(), deleted_by = auth.uid(), body = ''
   where id = p_id
     and deleted_at is null
     and (user_id = auth.uid() or public.is_director())
  returning group_id into grupo;
  if grupo is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  perform realtime.send(
    jsonb_build_object('id', p_id), 'apagada', 'grupo:' || grupo::text, true
  );
end;
$$;

create function public.mensagens_do_grupo(p_id uuid, p_antes timestamptz default null)
returns table (
  id uuid, user_id uuid, display_name text, avatar_url text,
  body text, created_at timestamptz, apagada boolean
)
language sql stable security definer set search_path = public
as $$
  select m.id, m.user_id,
         coalesce(nullif(btrim(p.display_name), ''), 'Cinéfilo'),
         p.avatar_url, m.body, m.created_at, m.deleted_at is not null
  from public.chat_messages m
  left join public.profiles p on p.id = m.user_id
  where m.group_id = p_id
    and public.pode_no_canal_do_grupo('grupo:' || p_id::text)
    and m.created_at >= now() - interval '15 days'
    and (p_antes is null or m.created_at < p_antes)
  order by m.created_at desc
  limit 50;
$$;

revoke all on function public.apagar_mensagem(uuid) from public, anon;
revoke all on function public.mensagens_do_grupo(uuid, timestamptz) from public, anon;
grant execute on function public.apagar_mensagem(uuid) to authenticated;
grant execute on function public.mensagens_do_grupo(uuid, timestamptz) to authenticated;

-- Mensagem só entra pelo banco: pelo canal, o aparelho envia apenas presença.
drop policy "membro envia no canal do grupo" on realtime.messages;
create policy "membro envia presenca no canal do grupo" on realtime.messages
  for insert to authenticated with check (
    extension = 'presence'
    and public.pode_no_canal_do_grupo((select realtime.topic()))
  );

create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule(
  'apagar-mensagens-antigas',
  '17 3 * * *',
  $$ delete from public.chat_messages where created_at < now() - interval '15 days' $$
);
