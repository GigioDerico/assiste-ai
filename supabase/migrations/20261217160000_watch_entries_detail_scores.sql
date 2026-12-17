-- Adiciona os 3 detalhes opcionais de avaliação (1 a 5 estrelas) em watch_entries.
alter table public.watch_entries
  add column if not exists score_story smallint check (score_story between 1 and 5),
  add column if not exists score_acting smallint check (score_acting between 1 and 5),
  add column if not exists score_audiovisual smallint check (score_audiovisual between 1 and 5);
