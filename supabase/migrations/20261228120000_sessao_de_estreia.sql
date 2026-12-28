-- Sessão de estreia: passos do primeiro acesso e apresentação do app.
-- Rodar antes de publicar o código: o app passa a ler estas colunas no perfil.
alter table public.profiles
  add column onboarding_finished_at timestamptz,
  add column app_tour_seen_at timestamptz;

-- Quem já usa o app não refaz os passos nem recebe a apresentação.
update public.profiles
   set onboarding_finished_at = now(),
       app_tour_seen_at = now();

grant insert (onboarding_finished_at, app_tour_seen_at),
      update (onboarding_finished_at, app_tour_seen_at)
  on public.profiles to authenticated;
