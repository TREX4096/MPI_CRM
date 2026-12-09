-- Family-owned land identity: Khata, Khatiyan records, parcels (Khesra) and
-- the relationships between parcels over time (subdivision, merger, etc).
-- Khata/Khesra identifiers are stored as text to preserve leading zeros and
-- local formats; uniqueness is scoped, never global, since Khesra numbers
-- repeat across different Mauzas and survey contexts.

create table public.khatas (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  mauza_id uuid not null references public.mauzas (id) on delete restrict,
  khata_number text not null,
  survey_type text,
  survey_year text,
  source_notes text,
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.khatiyan_records (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  mauza_id uuid not null references public.mauzas (id) on delete restrict,
  khata_id uuid references public.khatas (id) on delete set null,
  survey_type text,
  survey_year text,
  raiyat_name_as_recorded text not null,
  record_reference text,
  source_document_id uuid,
  notes text,
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.land_parcels (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  mauza_id uuid not null references public.mauzas (id) on delete restrict,
  khata_id uuid references public.khatas (id) on delete set null,
  khesra_number text not null,
  sub_plot_number text,
  survey_type text,
  survey_year text,
  original_area_value numeric,
  original_area_unit text,
  original_area_text text,
  area_sqm numeric,
  land_classification_as_recorded text,
  normalized_land_classification text,
  boundary_north text,
  boundary_east text,
  boundary_south text,
  boundary_west text,
  parcel_status text not null default 'active' check (parcel_status in ('active', 'subdivided', 'merged', 'renumbered', 'disputed', 'transferred', 'sold', 'archived')),
  notes text,
  archived_at timestamptz,
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index land_parcels_identity_key on public.land_parcels (
  family_id, mauza_id, coalesce(khata_id::text, ''), coalesce(survey_type, ''), coalesce(survey_year, ''), khesra_number, coalesce(sub_plot_number, '')
);

create table public.parcel_relationships (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  source_parcel_id uuid not null references public.land_parcels (id) on delete cascade,
  target_parcel_id uuid not null references public.land_parcels (id) on delete cascade,
  relationship_type text not null check (relationship_type in ('subdivided_into', 'merged_into', 'renumbered_to', 'corresponds_to', 'adjacent_to')),
  effective_date date,
  evidence_document_id uuid,
  notes text,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

create index khatas_family_mauza_idx on public.khatas (family_id, mauza_id);
create index khatiyan_records_family_mauza_idx on public.khatiyan_records (family_id, mauza_id);
create index land_parcels_family_mauza_idx on public.land_parcels (family_id, mauza_id);
create index land_parcels_khesra_idx on public.land_parcels (family_id, khesra_number);
create index parcel_relationships_source_idx on public.parcel_relationships (source_parcel_id);
create index parcel_relationships_target_idx on public.parcel_relationships (target_parcel_id);

create trigger khatas_set_updated_at before update on public.khatas for each row execute function public.set_updated_at();
create trigger khatiyan_records_set_updated_at before update on public.khatiyan_records for each row execute function public.set_updated_at();
create trigger land_parcels_set_updated_at before update on public.land_parcels for each row execute function public.set_updated_at();

create trigger land_parcels_audit
  after insert or update or delete on public.land_parcels
  for each row execute function public.audit_row_change();

alter table public.khatas enable row level security;
alter table public.khatiyan_records enable row level security;
alter table public.land_parcels enable row level security;
alter table public.parcel_relationships enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array['khatas', 'khatiyan_records', 'land_parcels', 'parcel_relationships'] loop
    execute format('create policy %I on public.%I for select using (public.is_active_family_member(family_id));', t || '_select', t);
    execute format('create policy %I on public.%I for insert with check (public.can_edit_family_data(family_id));', t || '_insert', t);
    execute format('create policy %I on public.%I for update using (public.can_edit_family_data(family_id)) with check (public.can_edit_family_data(family_id));', t || '_update', t);
    execute format('create policy %I on public.%I for delete using (public.is_family_admin(family_id));', t || '_delete', t);
  end loop;
end
$$;
