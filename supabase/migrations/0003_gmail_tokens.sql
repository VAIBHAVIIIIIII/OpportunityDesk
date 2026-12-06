-- Server-only OAuth token storage for Gmail API sending
create table public.user_oauth_tokens (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  provider text not null default 'google',
  provider_email text,
  access_token text not null,
  refresh_token text,
  expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);

-- Strictly lock down from client browser access; only service role reads/writes tokens
alter table public.user_oauth_tokens enable row level security;
