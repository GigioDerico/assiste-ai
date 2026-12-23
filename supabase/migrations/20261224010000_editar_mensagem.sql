-- O autor edita a própria mensagem até 15 minutos depois de enviar.
alter table public.chat_messages add column edited_at timestamptz;

create function public.editar_mensagem(p_id uuid, p_body text)
returns void language plpgsql security definer set search_path = public as $$
declare
  grupo uuid;
begin
  update public.chat_messages
     set body = p_body, edited_at = now()
   where id = p_id
     and user_id = auth.uid()
     and deleted_at is null
     and created_at >= now() - interval '15 minutes'
     and public.pode_no_canal_do_grupo('grupo:' || group_id::text)
  returning group_id into grupo;
  if grupo is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  perform realtime.send(
    jsonb_build_object('id', p_id, 'texto', p_body),
    'editada', 'grupo:' || grupo::text, true
  );
end;
$$;
revoke all on function public.editar_mensagem(uuid, text) from public, anon;
grant execute on function public.editar_mensagem(uuid, text) to authenticated;

drop function public.mensagens_do_grupo(uuid, timestamptz);
create function public.mensagens_do_grupo(p_id uuid, p_antes timestamptz default null)
returns table (
  id uuid, user_id uuid, display_name text, avatar_url text,
  body text, created_at timestamptz, apagada boolean, editada boolean
)
language sql stable security definer set search_path = public
as $$
  select m.id, m.user_id,
         coalesce(nullif(btrim(p.display_name), ''), 'Cinéfilo'),
         p.avatar_url, m.body, m.created_at,
         m.deleted_at is not null, m.edited_at is not null
  from public.chat_messages m
  left join public.profiles p on p.id = m.user_id
  where m.group_id = p_id
    and public.pode_no_canal_do_grupo('grupo:' || p_id::text)
    and m.created_at >= now() - interval '15 days'
    and (p_antes is null or m.created_at < p_antes)
  order by m.created_at desc
  limit 50;
$$;
revoke all on function public.mensagens_do_grupo(uuid, timestamptz) from public, anon;
grant execute on function public.mensagens_do_grupo(uuid, timestamptz) to authenticated;
