-- Shared administrative-geography reference data (not family-owned: a Mauza
-- or district is a real-world place, not a family record). Readable by any
-- authenticated active family member; maintainable by any family admin, since
-- the MVP expects a small number of cooperating family workspaces. Nullable
-- parent/code fields are intentional: an unknown administrative level or
-- official code must never be fabricated.

create or replace function public.is_any_active_family_member()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.family_memberships fm
    where fm.user_id = auth.uid() and fm.status = 'active'
  );
$$;

create or replace function public.is_any_family_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.family_memberships fm
    where fm.user_id = auth.uid()
      and fm.status = 'active'
      and fm.role in ('super_admin', 'family_admin')
  );
$$;

create table public.states (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.districts (
  id uuid primary key default gen_random_uuid(),
  state_id uuid not null references public.states (id) on delete restrict,
  name text not null,
  name_hi text,
  official_code text,
  source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (state_id, name)
);

create table public.subdivisions (
  id uuid primary key default gen_random_uuid(),
  district_id uuid not null references public.districts (id) on delete restrict,
  name text not null,
  name_hi text,
  official_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.anchals (
  id uuid primary key default gen_random_uuid(),
  subdivision_id uuid references public.subdivisions (id) on delete restrict,
  district_id uuid not null references public.districts (id) on delete restrict,
  name text not null,
  name_hi text,
  official_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.halkas (
  id uuid primary key default gen_random_uuid(),
  anchal_id uuid not null references public.anchals (id) on delete restrict,
  name text not null,
  name_hi text,
  official_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.mauzas (
  id uuid primary key default gen_random_uuid(),
  halka_id uuid references public.halkas (id) on delete restrict,
  anchal_id uuid not null references public.anchals (id) on delete restrict,
  district_id uuid not null references public.districts (id) on delete restrict,
  name text not null,
  name_hi text,
  alternate_names text[],
  thana_number text,
  official_code text,
  source text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index districts_state_id_idx on public.districts (state_id);
create index subdivisions_district_id_idx on public.subdivisions (district_id);
create index anchals_district_id_idx on public.anchals (district_id);
create index halkas_anchal_id_idx on public.halkas (anchal_id);
create index mauzas_anchal_id_idx on public.mauzas (anchal_id);
create index mauzas_district_id_idx on public.mauzas (district_id);
create index mauzas_name_idx on public.mauzas using gin (to_tsvector('simple', coalesce(name, '') || ' ' || coalesce(name_hi, '')));

do $$
declare
  t text;
begin
  foreach t in array array['states', 'districts', 'subdivisions', 'anchals', 'halkas', 'mauzas'] loop
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at();', t || '_set_updated_at', t);
    execute format('alter table public.%I enable row level security;', t);
    execute format('create policy %I on public.%I for select using (public.is_any_active_family_member());', t || '_select', t);
    execute format('create policy %I on public.%I for insert with check (public.is_any_family_admin());', t || '_insert', t);
    execute format('create policy %I on public.%I for update using (public.is_any_family_admin()) with check (public.is_any_family_admin());', t || '_update', t);
  end loop;
end
$$;
