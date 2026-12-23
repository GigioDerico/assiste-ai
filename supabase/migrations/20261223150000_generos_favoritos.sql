alter table public.profiles
  add column favorite_genres text[] not null default '{}'
    check (cardinality(favorite_genres) <= 5
      and favorite_genres <@ array['acao','aventura','animacao','comedia','crime',
        'documentario','drama','familia','fantasia','ficcao-cientifica','guerra',
        'historia','misterio','musica','romance','suspense','terror','faroeste']),
  add column genres_prompted_at timestamptz;

grant insert (favorite_genres, genres_prompted_at),
      update (favorite_genres, genres_prompted_at)
  on public.profiles to authenticated;
