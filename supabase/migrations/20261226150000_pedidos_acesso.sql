-- Pedidos de acesso de quem não tem convite. Só há pedidos em aberto: a função
-- cabine apaga o pedido quando o Diretor convida ou dispensa.
create table public.access_requests (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and char_length(email) <= 254),
  name text not null check (char_length(name) between 1 and 80),
  phone text check (phone ~ '^[0-9]{10,15}$'),
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now()
);
alter table public.access_requests enable row level security;
-- sem políticas: só a função cabine (chave de serviço) lê e grava
revoke all on public.access_requests from anon, authenticated;
grant select, insert, delete on public.access_requests to service_role;

-- Devolve false quando o limite do dia acabou. O limite vem antes de tudo para que
-- a resposta nunca revele se o e-mail já tem conta ou já pediu acesso.
create function public.registrar_pedido_acesso(
  p_email text, p_nome text, p_telefone text, p_recado text
)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('pedido_acesso'));
  if (
    select count(*) from public.access_requests
    where created_at > now() - interval '1 day'
  ) >= 100 then
    return false;
  end if;
  insert into public.access_requests (email, name, phone, note)
  select p_email, p_nome, p_telefone, p_recado
  where not exists (select 1 from auth.users u where lower(u.email) = p_email)
  on conflict (email) do nothing;
  return true;
end;
$$;
revoke all on function public.registrar_pedido_acesso(text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.registrar_pedido_acesso(text, text, text, text)
  to service_role;
