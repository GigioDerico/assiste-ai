-- Impede que a própria pessoa mude o papel (role) em profiles.
-- As políticas de RLS de profiles deixam o dono atualizar a linha inteira; sem esta
-- migração, um Crítico logado conseguia gravar role = 'director' em si mesmo.
-- O papel só muda pela função cabine (chave de serviço) e pelo gatilho de cadastro.
--
-- O app grava profiles com upsert (insert ... on conflict (id) do update), e o
-- PostgREST põe no SET todas as colunas enviadas, inclusive id. Por isso id entra
-- nos dois grants; a RLS continua exigindo id = auth.uid().

revoke insert, update on public.profiles from anon, authenticated;

grant insert (id, theme, show_translate, display_name, avatar_url)
  on public.profiles to authenticated;

grant update (id, theme, show_translate, display_name, avatar_url)
  on public.profiles to authenticated;
