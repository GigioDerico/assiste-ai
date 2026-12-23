alter table public.invites
  add column phone text check (phone is null or phone ~ '^[0-9]{10,15}$'),
  add column whatsapp_shared_at timestamptz;
