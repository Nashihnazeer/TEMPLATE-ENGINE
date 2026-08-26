-- Run this in the Supabase SQL Editor, or with `supabase db push`.
create table if not exists public.fitnesscoachtemplate_landing_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 120),
  config jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists fitnesscoachtemplate_landing_pages_updated_at_idx
  on public.fitnesscoachtemplate_landing_pages (updated_at desc);

alter table public.fitnesscoachtemplate_landing_pages enable row level security;

-- This is deliberately an anonymous, public builder policy for the current
-- no-login prototype. Replace it with owner-based policies when adding auth.
create policy "fitnesscoachtemplate_public_pages_read"
  on public.fitnesscoachtemplate_landing_pages for select to anon using (true);
create policy "fitnesscoachtemplate_anon_pages_insert"
  on public.fitnesscoachtemplate_landing_pages for insert to anon with check (true);
create policy "fitnesscoachtemplate_anon_pages_update"
  on public.fitnesscoachtemplate_landing_pages for update to anon using (true) with check (true);
create policy "fitnesscoachtemplate_anon_pages_delete"
  on public.fitnesscoachtemplate_landing_pages for delete to anon using (true);

create or replace function public.set_fitnesscoachtemplate_landing_page_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_fitnesscoachtemplate_landing_page_updated_at on public.fitnesscoachtemplate_landing_pages;
create trigger set_fitnesscoachtemplate_landing_page_updated_at
  before update on public.fitnesscoachtemplate_landing_pages
  for each row execute function public.set_fitnesscoachtemplate_landing_page_updated_at();
