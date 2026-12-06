-- Enable UUID extension
create extension if not exists "pgcrypto";

-- 1. User Profiles & Credits
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  target_roles text[] default '{}',
  credits integer not null default 5,
  gmail_connected boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Resumes
create table public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  file_path text not null,
  file_name text not null,
  raw_text text,
  parsed_profile jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Shared Company Cache
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  domain text unique not null,
  name text not null,
  website_url text not null,
  summary text,
  products jsonb not null default '[]'::jsonb,
  signals jsonb not null default '[]'::jsonb,
  last_researched_at timestamptz,
  created_at timestamptz not null default now()
);

-- 4. Company Contacts
create table public.company_contacts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  title text,
  email text,
  email_verified boolean not null default false,
  profile_url text,
  source text,
  created_at timestamptz not null default now()
);

-- 5. Async Research Jobs
create table public.research_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  company_id uuid references public.companies(id) on delete set null,
  requested_input text not null,
  status text not null default 'queued',
  error_message text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

-- 6. Role- & Resume-Tailored Proposals
create table public.proposals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  resume_id uuid references public.resumes(id) on delete set null,
  track text,
  signal_summary text not null,
  evidence_url text,
  inferred_challenge text not null,
  proposed_solution text not null,
  expected_outcome text,
  fit_score integer check (fit_score between 0 and 100),
  review_notes text,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

-- 7. Outreach Emails & Application Tracker
create table public.outreach_emails (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  proposal_id uuid not null references public.proposals(id) on delete cascade,
  contact_id uuid references public.company_contacts(id) on delete set null,
  recipient_email text,
  subject text not null,
  body text not null,
  send_method text not null default 'manual',
  status text not null default 'draft',
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

-- 8. Credit Ledger
create table public.credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null,
  reason text not null,
  reference_id uuid,
  created_at timestamptz not null default now()
);

-- Row-Level Security
alter table public.profiles enable row level security;
alter table public.resumes enable row level security;
alter table public.companies enable row level security;
alter table public.company_contacts enable row level security;
alter table public.research_jobs enable row level security;
alter table public.proposals enable row level security;
alter table public.outreach_emails enable row level security;
alter table public.credit_transactions enable row level security;

create policy "Users manage own profile" on public.profiles for all using (auth.uid() = id);
create policy "Users manage own resumes" on public.resumes for all using (auth.uid() = user_id);
create policy "Authenticated users read companies" on public.companies for select to authenticated using (true);
create policy "Authenticated users read contacts" on public.company_contacts for select to authenticated using (true);
create policy "Users manage own jobs" on public.research_jobs for all using (auth.uid() = user_id);
create policy "Users manage own proposals" on public.proposals for all using (auth.uid() = user_id);
create policy "Users manage own outreach" on public.outreach_emails for all using (auth.uid() = user_id);
create policy "Users read own credits" on public.credit_transactions for select using (auth.uid() = user_id);
