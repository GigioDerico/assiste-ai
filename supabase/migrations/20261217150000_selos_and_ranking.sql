-- Selo Assiste Aí (recomendação por filme e por temporada de série) e ranking Em cartaz.

create table public.selos (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tmdb_id integer not null,
  tipo text not null check (tipo in ('filme', 'temporada')),
  temporada integer,
  criado_em timestamptz not null default now(),
  constraint selos_temporada_ok check (
    (tipo = 'filme' and temporada is null) or
    (tipo = 'temporada' and temporada is not null and temporada >= 0)
  )
);

-- Um selo por pessoa por filme ou temporada.
create unique index selos_unico
  on public.selos (user_id, tipo, tmdb_id, coalesce(temporada, -1));

create index selos_criado_em on public.selos (criado_em desc);
create index selos_titulo_idx on public.selos (tipo, tmdb_id, temporada);

alter table public.selos enable row level security;

-- Todos os usuários autenticados veem os selos (o ranking e recomendações são da turma).
create policy selos_ler on public.selos
  for select
  to authenticated
  using (true);

-- Só a própria pessoa cria, e só para filmes ou temporadas já marcados como assistidos.
create policy selos_criar on public.selos
  for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.watch_entries a
      where a.user_id = (select auth.uid())
        and a.tmdb_id = selos.tmdb_id
        and (
          (selos.tipo = 'filme' and a.media_type = 'movie' and a.season_number is null)
          or
          (selos.tipo = 'temporada' and a.media_type = 'tv' and a.season_number = selos.temporada)
        )
    )
  );

-- Só a própria pessoa tira o próprio selo; não existe update.
create policy selos_tirar on public.selos
  for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- Desmarcar assistido apaga o selo correspondente do mesmo filme ou temporada.
create or replace function public.apagar_selo_ao_desmarcar()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.media_type = 'movie' and old.season_number is null then
    delete from public.selos s
    where s.user_id = old.user_id
      and s.tipo = 'filme'
      and s.tmdb_id = old.tmdb_id
      and s.temporada is null;
  elsif old.media_type = 'tv' and old.season_number is not null then
    delete from public.selos s
    where s.user_id = old.user_id
      and s.tipo = 'temporada'
      and s.tmdb_id = old.tmdb_id
      and s.temporada = old.season_number;
  end if;
  return old;
end
$$;

create trigger selos_ao_desmarcar
  after delete on public.watch_entries
  for each row
  execute function public.apagar_selo_ao_desmarcar();

-- Consulta do ranking Em cartaz (semana começa na segunda em America/Sao_Paulo).
-- SECURITY DEFINER para resolver display_name e avatar_url de todos os recomendadores sem abrir a tabela profiles inteira.
create or replace function public.ranking_selos(
  periodo text default 'semana',
  limite int default 50
)
returns table (
  tipo text,
  tmdb_id integer,
  temporada integer,
  total integer,
  ultimo_selo timestamptz,
  quem jsonb,
  title text,
  year integer,
  poster_path text
)
language sql
stable
security definer
set search_path = public, auth
as $$
  with inicio as (
    select case periodo
      when 'semana' then date_trunc('week',  now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo'
      when 'mes'    then date_trunc('month', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo'
      when 'ano'    then date_trunc('year',  now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo'
      else '-infinity'::timestamptz
    end as desde
  )
  select
    s.tipo,
    s.tmdb_id,
    s.temporada,
    count(*)::int as total,
    max(s.criado_em) as ultimo_selo,
    jsonb_agg(
      jsonb_build_object(
        'user_id', s.user_id,
        'display_name', coalesce(
          nullif(trim(p.display_name), ''),
          nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
          'Sócio'
        ),
        'avatar_url', p.avatar_url
      )
      order by s.criado_em desc
    ) as quem,
    t.title,
    t.year::integer as year,
    t.poster_path
  from public.selos s
  cross join inicio
  left join public.profiles p on p.id = s.user_id
  left join auth.users u on u.id = s.user_id
  left join public.titles t
    on t.tmdb_id = s.tmdb_id
   and t.media_type = (
     case when s.tipo = 'filme' then 'movie'::public.media_type else 'tv'::public.media_type end
   )
  where auth.uid() is not null
    and s.criado_em >= inicio.desde
  group by s.tipo, s.tmdb_id, s.temporada, t.title, t.year, t.poster_path
  order by total desc, ultimo_selo desc
  limit greatest(1, least(coalesce(limite, 50), 100));
$$;

-- Consulta os selos de um filme ou das temporadas de uma série com nome e avatar de quem recomendou.
create or replace function public.selos_do_titulo(
  p_tipo text,
  p_tmdb_id integer
)
returns table (
  temporada integer,
  user_id uuid,
  criado_em timestamptz,
  display_name text,
  avatar_url text
)
language sql
stable
security definer
set search_path = public, auth
as $$
  select
    s.temporada,
    s.user_id,
    s.criado_em,
    coalesce(
      nullif(trim(p.display_name), ''),
      nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
      'Sócio'
    ) as display_name,
    p.avatar_url
  from public.selos s
  left join public.profiles p on p.id = s.user_id
  left join auth.users u on u.id = s.user_id
  where auth.uid() is not null
    and s.tipo = p_tipo
    and s.tmdb_id = p_tmdb_id
  order by s.criado_em desc;
$$;

revoke all on function public.ranking_selos(text, int) from public;
grant execute on function public.ranking_selos(text, int) to authenticated;

revoke all on function public.selos_do_titulo(text, integer) from public;
grant execute on function public.selos_do_titulo(text, integer) to authenticated;
