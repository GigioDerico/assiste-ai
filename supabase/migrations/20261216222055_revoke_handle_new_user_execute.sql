-- Revoga permissão de execução pública da função SECURITY DEFINER de gatilho em auth.users.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
