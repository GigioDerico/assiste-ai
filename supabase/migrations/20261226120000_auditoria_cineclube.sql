-- Correções da auditoria do Cineclube e da importação do IMDb.

-- 1. Limite por minuto. A trava por pessoa faz a contagem valer também para
-- envios simultâneos; ela se solta no fim da transação.
create or replace function public.limitar_mensagens()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('chat_limite'), hashtext(new.user_id::text));
  if (
    select count(*) from public.chat_messages
    where user_id = new.user_id and created_at > now() - interval '1 minute'
  ) >= 10 then
    raise exception 'rate_limited';
  end if;
  return new;
end;
$$;

-- edited_at da mensagem só guarda a última edição; para contar é preciso o registro.
create table public.chat_edit_log (
  user_id uuid not null references auth.users (id) on delete cascade,
  edited_at timestamptz not null default now()
);
create index chat_edit_log_usuario on public.chat_edit_log (user_id, edited_at);
alter table public.chat_edit_log enable row level security;
-- sem políticas: só a função editar_mensagem lê e grava
revoke all on public.chat_edit_log from anon, authenticated;

create or replace function public.editar_mensagem(p_id uuid, p_body text)
returns void language plpgsql security definer set search_path = public as $$
declare
  grupo uuid;
begin
  perform pg_advisory_xact_lock(hashtext('chat_limite'), hashtext(auth.uid()::text));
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

  delete from public.chat_edit_log
   where user_id = auth.uid() and edited_at <= now() - interval '1 minute';
  if (select count(*) from public.chat_edit_log where user_id = auth.uid()) >= 10 then
    raise exception 'rate_limited';
  end if;
  insert into public.chat_edit_log (user_id) values (auth.uid());

  perform realtime.send(
    jsonb_build_object('id', p_id, 'texto', p_body),
    'editada', 'grupo:' || grupo::text, true
  );
end;
$$;

-- 2. Cota diária da importação do IMDb: 20 mil linhas por pessoa.
create table public.imdb_import_quota (
  user_id uuid primary key references auth.users (id) on delete cascade,
  dia date not null default current_date,
  linhas int not null
);
alter table public.imdb_import_quota enable row level security;
-- sem políticas: só a função importar_imdb (chave de serviço) consome
revoke all on public.imdb_import_quota from anon, authenticated;

-- Uma instrução só: chamadas simultâneas não passam do limite.
create function public.consumir_cota_importacao(p_usuario uuid, p_linhas int)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  insert into public.imdb_import_quota as q (user_id, linhas)
  values (p_usuario, p_linhas)
  on conflict (user_id) do update
    set dia = current_date,
        linhas = p_linhas + case when q.dia = current_date then q.linhas else 0 end
    where p_linhas + case when q.dia = current_date then q.linhas else 0 end <= 20000;
  return found;
end;
$$;
revoke all on function public.consumir_cota_importacao(uuid, int)
  from public, anon, authenticated;
grant execute on function public.consumir_cota_importacao(uuid, int) to service_role;

-- 3. Grupo com aprovação só mostra as pessoas a quem está nele ou ao Diretor,
-- a mesma regra de membros_do_grupo. O total de membros continua visível.
create or replace function public.grupos_visiveis()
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
         case when g.entry = 'open' or eu.user_id is not null or (select public.is_director())
         then coalesce((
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
         ), '[]'::jsonb) else '[]'::jsonb end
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
