-- ICP Targeter CRM Schema
-- Run via Supabase SQL Editor or: supabase db push

create schema if not exists crm;

-- Enums
create type crm.deal_stage as enum (
  'lead', 'discovery', 'proposal', 'negotiation', 'won', 'lost'
);

create type crm.enrichment_status as enum (
  'pending', 'enriched', 'failed', 'manual'
);

create type crm.lookalike_status as enum (
  'pending', 'running', 'completed', 'failed'
);

create type crm.outreach_status as enum (
  'draft', 'sent', 'archived'
);

create type crm.user_role as enum (
  'admin', 'bd_manager', 'viewer'
);

-- User profiles (extends auth.users)
create table crm.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  role crm.user_role not null default 'bd_manager',
  created_at timestamptz not null default now()
);

-- Companies
create table crm.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  domain text,
  industry text,
  employee_count integer,
  revenue_estimate numeric(14,2),
  location text,
  growth_metrics jsonb default '{}',
  technographics jsonb default '{}',
  icp_score numeric(5,2) default 0,
  enrichment_source text,
  enrichment_status crm.enrichment_status default 'manual',
  lookalike_run_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_companies_domain on crm.companies(domain);
create unique index idx_companies_domain_unique on crm.companies(domain) where domain is not null;
create index idx_companies_industry on crm.companies(industry);
create index idx_companies_icp_score on crm.companies(icp_score desc);

-- Contacts
create table crm.contacts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references crm.companies(id) on delete cascade,
  full_name text not null,
  title text,
  email text,
  linkedin_url text,
  activity_log jsonb default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_contacts_company on crm.contacts(company_id);

-- Deals
create table crm.deals (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  company_id uuid not null references crm.companies(id) on delete cascade,
  contact_id uuid references crm.contacts(id) on delete set null,
  amount numeric(12,2),
  stage crm.deal_stage not null default 'lead',
  close_date date,
  owner_id uuid references auth.users(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_deals_stage on crm.deals(stage);
create index idx_deals_owner on crm.deals(owner_id);
create index idx_deals_company on crm.deals(company_id);

-- ICP Profiles
create table crm.icp_profiles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  source_company_ids uuid[] not null default '{}',
  synthesized_criteria jsonb not null default '{}',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Lookalike Runs
create table crm.lookalike_runs (
  id uuid primary key default gen_random_uuid(),
  icp_profile_id uuid not null references crm.icp_profiles(id) on delete cascade,
  status crm.lookalike_status not null default 'pending',
  total_found integer default 0,
  api_metadata jsonb default '{}',
  error_message text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

alter table crm.companies
  add constraint fk_companies_lookalike_run
  foreign key (lookalike_run_id) references crm.lookalike_runs(id) on delete set null;

-- Outreach Campaigns
create table crm.outreach_campaigns (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid references crm.deals(id) on delete set null,
  contact_id uuid references crm.contacts(id) on delete set null,
  company_id uuid references crm.companies(id) on delete set null,
  subject_line text,
  executive_summary text,
  pain_points jsonb default '[]',
  creative_angle text,
  email_sequence jsonb default '[]',
  market_outlook_id uuid,
  status crm.outreach_status not null default 'draft',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Market Outlooks
create table crm.market_outlooks (
  id uuid primary key default gen_random_uuid(),
  industry text not null,
  region text,
  focus_areas text[] default '{}',
  query_prompt text not null,
  narrative text,
  citations jsonb default '[]',
  search_results jsonb default '[]',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table crm.outreach_campaigns
  add constraint fk_outreach_market_outlook
  foreign key (market_outlook_id) references crm.market_outlooks(id) on delete set null;

-- Updated_at triggers
create or replace function crm.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger companies_updated_at before update on crm.companies
  for each row execute function crm.set_updated_at();
create trigger contacts_updated_at before update on crm.contacts
  for each row execute function crm.set_updated_at();
create trigger deals_updated_at before update on crm.deals
  for each row execute function crm.set_updated_at();
create trigger outreach_updated_at before update on crm.outreach_campaigns
  for each row execute function crm.set_updated_at();

-- Auto-create profile on signup
create or replace function crm.handle_new_user()
returns trigger as $$
begin
  insert into crm.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)));
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function crm.handle_new_user();

-- RLS
alter table crm.profiles enable row level security;
alter table crm.companies enable row level security;
alter table crm.contacts enable row level security;
alter table crm.deals enable row level security;
alter table crm.icp_profiles enable row level security;
alter table crm.lookalike_runs enable row level security;
alter table crm.outreach_campaigns enable row level security;
alter table crm.market_outlooks enable row level security;

-- Authenticated users (single-tenant internal tool) can access all CRM data
create policy "Authenticated users can read profiles" on crm.profiles for select to authenticated using (true);
create policy "Users can update own profile" on crm.profiles for update to authenticated using (auth.uid() = id);

create policy "Authenticated CRUD companies" on crm.companies for all to authenticated using (true) with check (true);
create policy "Authenticated CRUD contacts" on crm.contacts for all to authenticated using (true) with check (true);
create policy "Authenticated CRUD deals" on crm.deals for all to authenticated using (true) with check (true);
create policy "Authenticated CRUD icp_profiles" on crm.icp_profiles for all to authenticated using (true) with check (true);
create policy "Authenticated CRUD lookalike_runs" on crm.lookalike_runs for all to authenticated using (true) with check (true);
create policy "Authenticated CRUD outreach_campaigns" on crm.outreach_campaigns for all to authenticated using (true) with check (true);
create policy "Authenticated CRUD market_outlooks" on crm.market_outlooks for all to authenticated using (true) with check (true);

-- Realtime
alter publication supabase_realtime add table crm.deals;
alter publication supabase_realtime add table crm.lookalike_runs;
alter publication supabase_realtime add table crm.companies;

-- Grant schema access
grant usage on schema crm to authenticated, service_role;
grant all on all tables in schema crm to authenticated, service_role;
grant all on all sequences in schema crm to authenticated, service_role;
