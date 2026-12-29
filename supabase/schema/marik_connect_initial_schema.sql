-- MARIK CONNECT initial schema draft.
-- Review and test locally before applying to the shared hosted Supabase project.
-- All objects are prefixed to isolate this app from Marik Production Management and Marik+.

create table if not exists public.marik_connect_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text not null check (char_length(display_name) between 1 and 80),
  headline text check (headline is null or char_length(headline) <= 120),
  bio text check (bio is null or char_length(bio) <= 2000),
  city text,
  country text not null default 'Kenya',
  account_type text not null default 'creative'
    check (account_type in ('creative','client','production_company','equipment_provider')),
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.marik_connect_portfolio_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text check (description is null or char_length(description) <= 3000),
  media_url text,
  thumbnail_url text,
  item_type text not null default 'link' check (item_type in ('image','video','link')),
  status text not null default 'draft' check (status in ('draft','published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.marik_connect_job_posts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 5 and 140),
  description text not null check (char_length(description) between 20 and 10000),
  category text not null,
  location text,
  work_mode text not null default 'on_site' check (work_mode in ('on_site','remote','hybrid')),
  employment_type text not null default 'freelance'
    check (employment_type in ('freelance','contract','full_time','part_time','internship')),
  budget_min numeric(12,2) check (budget_min is null or budget_min >= 0),
  budget_max numeric(12,2) check (budget_max is null or budget_max >= 0),
  currency char(3) not null default 'KES',
  status text not null default 'draft' check (status in ('draft','open','closed')),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint marik_connect_job_budget_order check (
    budget_min is null or budget_max is null or budget_max >= budget_min
  )
);

create table if not exists public.marik_connect_job_applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.marik_connect_job_posts(id) on delete cascade,
  applicant_id uuid not null references auth.users(id) on delete cascade,
  cover_note text not null check (char_length(cover_note) between 10 and 5000),
  proposed_rate numeric(12,2) check (proposed_rate is null or proposed_rate >= 0),
  currency char(3) not null default 'KES',
  status text not null default 'submitted'
    check (status in ('submitted','shortlisted','rejected','withdrawn','accepted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(job_id, applicant_id)
);

create table if not exists public.marik_connect_service_listings (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 5 and 120),
  description text not null check (char_length(description) between 20 and 5000),
  category text not null,
  location text,
  starting_price numeric(12,2) check (starting_price is null or starting_price >= 0),
  currency char(3) not null default 'KES',
  status text not null default 'draft' check (status in ('draft','active','paused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Updated timestamps. SECURITY INVOKER is the default; no elevated privileges are needed.
create or replace function public.marik_connect_set_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists marik_connect_profiles_updated_at on public.marik_connect_profiles;
create trigger marik_connect_profiles_updated_at
before update on public.marik_connect_profiles
for each row execute function public.marik_connect_set_updated_at();

drop trigger if exists marik_connect_portfolio_updated_at on public.marik_connect_portfolio_items;
create trigger marik_connect_portfolio_updated_at
before update on public.marik_connect_portfolio_items
for each row execute function public.marik_connect_set_updated_at();

drop trigger if exists marik_connect_jobs_updated_at on public.marik_connect_job_posts;
create trigger marik_connect_jobs_updated_at
before update on public.marik_connect_job_posts
for each row execute function public.marik_connect_set_updated_at();

drop trigger if exists marik_connect_applications_updated_at on public.marik_connect_job_applications;
create trigger marik_connect_applications_updated_at
before update on public.marik_connect_job_applications
for each row execute function public.marik_connect_set_updated_at();

drop trigger if exists marik_connect_services_updated_at on public.marik_connect_service_listings;
create trigger marik_connect_services_updated_at
before update on public.marik_connect_service_listings
for each row execute function public.marik_connect_set_updated_at();

-- RLS is enabled on every new exposed table.
alter table public.marik_connect_profiles enable row level security;
alter table public.marik_connect_portfolio_items enable row level security;
alter table public.marik_connect_job_posts enable row level security;
alter table public.marik_connect_job_applications enable row level security;
alter table public.marik_connect_service_listings enable row level security;

-- Profiles: public profiles are discoverable; private profiles are visible only to their owner.
drop policy if exists "marik_connect_profiles_read_public_or_self" on public.marik_connect_profiles;
create policy "marik_connect_profiles_read_public_or_self"
on public.marik_connect_profiles for select
to anon, authenticated
using (is_public = true or (select auth.uid()) = id);

drop policy if exists "marik_connect_profiles_insert_self" on public.marik_connect_profiles;
create policy "marik_connect_profiles_insert_self"
on public.marik_connect_profiles for insert
to authenticated
with check ((select auth.uid()) = id);

drop policy if exists "marik_connect_profiles_update_self" on public.marik_connect_profiles;
create policy "marik_connect_profiles_update_self"
on public.marik_connect_profiles for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

-- Portfolio: published work is public only when its owner's profile is public.
drop policy if exists "marik_connect_portfolio_read_published_or_owner" on public.marik_connect_portfolio_items;
create policy "marik_connect_portfolio_read_published_or_owner"
on public.marik_connect_portfolio_items for select
to anon, authenticated
using (
  (status = 'published' and exists (
    select 1 from public.marik_connect_profiles p
    where p.id = owner_id and p.is_public = true
  ))
  or (select auth.uid()) = owner_id
);

drop policy if exists "marik_connect_portfolio_insert_owner" on public.marik_connect_portfolio_items;
create policy "marik_connect_portfolio_insert_owner"
on public.marik_connect_portfolio_items for insert
to authenticated
with check ((select auth.uid()) = owner_id);

drop policy if exists "marik_connect_portfolio_update_owner" on public.marik_connect_portfolio_items;
create policy "marik_connect_portfolio_update_owner"
on public.marik_connect_portfolio_items for update
to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

drop policy if exists "marik_connect_portfolio_delete_owner" on public.marik_connect_portfolio_items;
create policy "marik_connect_portfolio_delete_owner"
on public.marik_connect_portfolio_items for delete
to authenticated
using ((select auth.uid()) = owner_id);

-- Jobs: open listings are public; owners can manage their own drafts and listings.
drop policy if exists "marik_connect_jobs_read_open_or_owner" on public.marik_connect_job_posts;
create policy "marik_connect_jobs_read_open_or_owner"
on public.marik_connect_job_posts for select
to anon, authenticated
using (status = 'open' or (select auth.uid()) = client_id);

drop policy if exists "marik_connect_jobs_insert_owner" on public.marik_connect_job_posts;
create policy "marik_connect_jobs_insert_owner"
on public.marik_connect_job_posts for insert
to authenticated
with check ((select auth.uid()) = client_id);

drop policy if exists "marik_connect_jobs_update_owner" on public.marik_connect_job_posts;
create policy "marik_connect_jobs_update_owner"
on public.marik_connect_job_posts for update
to authenticated
using ((select auth.uid()) = client_id)
with check ((select auth.uid()) = client_id);

drop policy if exists "marik_connect_jobs_delete_owner" on public.marik_connect_job_posts;
create policy "marik_connect_jobs_delete_owner"
on public.marik_connect_job_posts for delete
to authenticated
using ((select auth.uid()) = client_id);

-- Applications: applicants see their own submissions; job owners see applications to their jobs.
drop policy if exists "marik_connect_applications_read_applicant_or_job_owner" on public.marik_connect_job_applications;
create policy "marik_connect_applications_read_applicant_or_job_owner"
on public.marik_connect_job_applications for select
to authenticated
using (
  (select auth.uid()) = applicant_id
  or exists (
    select 1 from public.marik_connect_job_posts j
    where j.id = job_id and j.client_id = (select auth.uid())
  )
);

drop policy if exists "marik_connect_applications_insert_applicant" on public.marik_connect_job_applications;
create policy "marik_connect_applications_insert_applicant"
on public.marik_connect_job_applications for insert
to authenticated
with check (
  (select auth.uid()) = applicant_id
  and exists (
    select 1 from public.marik_connect_job_posts j
    where j.id = job_id and j.status = 'open' and j.client_id <> (select auth.uid())
  )
);

drop policy if exists "marik_connect_applications_update_job_owner" on public.marik_connect_job_applications;
create policy "marik_connect_applications_update_job_owner"
on public.marik_connect_job_applications for update
to authenticated
using (
  exists (
    select 1 from public.marik_connect_job_posts j
    where j.id = job_id and j.client_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.marik_connect_job_posts j
    where j.id = job_id and j.client_id = (select auth.uid())
  )
);

-- Services: active listings are public; providers manage their own listings.
drop policy if exists "marik_connect_services_read_active_or_owner" on public.marik_connect_service_listings;
create policy "marik_connect_services_read_active_or_owner"
on public.marik_connect_service_listings for select
to anon, authenticated
using (status = 'active' or (select auth.uid()) = provider_id);

drop policy if exists "marik_connect_services_insert_owner" on public.marik_connect_service_listings;
create policy "marik_connect_services_insert_owner"
on public.marik_connect_service_listings for insert
to authenticated
with check ((select auth.uid()) = provider_id);

drop policy if exists "marik_connect_services_update_owner" on public.marik_connect_service_listings;
create policy "marik_connect_services_update_owner"
on public.marik_connect_service_listings for update
to authenticated
using ((select auth.uid()) = provider_id)
with check ((select auth.uid()) = provider_id);

drop policy if exists "marik_connect_services_delete_owner" on public.marik_connect_service_listings;
create policy "marik_connect_services_delete_owner"
on public.marik_connect_service_listings for delete
to authenticated
using ((select auth.uid()) = provider_id);

-- Explicit least-privilege grants for the app roles.
grant select on public.marik_connect_profiles to anon, authenticated;
grant insert, update on public.marik_connect_profiles to authenticated;

grant select on public.marik_connect_portfolio_items to anon, authenticated;
grant insert, update, delete on public.marik_connect_portfolio_items to authenticated;

grant select on public.marik_connect_job_posts to anon, authenticated;
grant insert, update, delete on public.marik_connect_job_posts to authenticated;

grant select on public.marik_connect_job_applications to authenticated;
grant insert, update on public.marik_connect_job_applications to authenticated;

grant select on public.marik_connect_service_listings to anon, authenticated;
grant insert, update, delete on public.marik_connect_service_listings to authenticated;

-- No DELETE grant on profiles: account deletion is handled through an authenticated account workflow.
