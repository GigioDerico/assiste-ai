-- Quem não informou o nome aparece como Cinéfilo nos selos, como no resto do app.
-- Antes, a turma via o começo do e-mail. O create or replace mantém as permissões.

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
set search_path = public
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
        'display_name', coalesce(nullif(btrim(p.display_name), ''), 'Cinéfilo'),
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
set search_path = public
as $$
  select
    s.temporada,
    s.user_id,
    s.criado_em,
    coalesce(nullif(btrim(p.display_name), ''), 'Cinéfilo') as display_name,
    p.avatar_url
  from public.selos s
  left join public.profiles p on p.id = s.user_id
  where auth.uid() is not null
    and s.tipo = p_tipo
    and s.tmdb_id = p_tmdb_id
  order by s.criado_em desc;
$$;
