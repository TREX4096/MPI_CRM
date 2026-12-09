-- Map sheets (uploaded cadastral/Naksha scans) and parcel geometry.
-- Geometry is stored as GeoJSON in jsonb for portability across Supabase
-- projects that may not have PostGIS enabled. If PostGIS is available on a
-- given project, add a `geom geometry(Geometry, 4326)` column and a
-- trigger/generated column deriving it from geometry_geojson in a follow-up,
-- project-specific migration — do not assume it here.

create table public.map_sheets (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  mauza_id uuid not null references public.mauzas (id) on delete restrict,
  survey_type text,
  survey_year text,
  sheet_number text,
  source text,
  original_document_id uuid references public.documents (id) on delete set null,
  image_storage_path text,
  crs text,
  georeferencing_status text not null default 'not_georeferenced' check (georeferencing_status in ('not_georeferenced', 'approximate', 'control_points_set', 'reviewed')),
  notes text,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.parcel_geometries (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  parcel_id uuid not null references public.land_parcels (id) on delete cascade,
  map_sheet_id uuid references public.map_sheets (id) on delete set null,
  geometry_geojson jsonb not null,
  geometry_source text not null check (geometry_source in ('user_supplied', 'georeferenced_scan', 'approximate_point', 'derived', 'unknown')),
  crs text not null default 'EPSG:4326',
  accuracy_meters numeric,
  verification_status text not null default 'pending_review' check (verification_status in ('pending_review', 'verified', 'rejected', 'discrepancy_found')),
  reviewed_by uuid references auth.users (id),
  reviewed_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.georeferencing_control_points (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  map_sheet_id uuid not null references public.map_sheets (id) on delete cascade,
  pixel_x numeric not null,
  pixel_y numeric not null,
  longitude numeric not null,
  latitude numeric not null,
  source_description text,
  accuracy_meters numeric,
  created_at timestamptz not null default now()
);

create index map_sheets_family_mauza_idx on public.map_sheets (family_id, mauza_id);
create index parcel_geometries_parcel_idx on public.parcel_geometries (parcel_id);
create index georeferencing_control_points_sheet_idx on public.georeferencing_control_points (map_sheet_id);

create trigger map_sheets_set_updated_at before update on public.map_sheets for each row execute function public.set_updated_at();
create trigger parcel_geometries_set_updated_at before update on public.parcel_geometries for each row execute function public.set_updated_at();

create trigger parcel_geometries_audit
  after insert or update or delete on public.parcel_geometries
  for each row execute function public.audit_row_change();

alter table public.map_sheets enable row level security;
alter table public.parcel_geometries enable row level security;
alter table public.georeferencing_control_points enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array['map_sheets', 'parcel_geometries', 'georeferencing_control_points'] loop
    execute format('create policy %I on public.%I for select using (public.is_active_family_member(family_id));', t || '_select', t);
    execute format('create policy %I on public.%I for insert with check (public.can_edit_family_data(family_id));', t || '_insert', t);
    execute format('create policy %I on public.%I for update using (public.can_edit_family_data(family_id)) with check (public.can_edit_family_data(family_id));', t || '_update', t);
    execute format('create policy %I on public.%I for delete using (public.is_family_admin(family_id));', t || '_delete', t);
  end loop;
end
$$;
