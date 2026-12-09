-- Jamabandi/Register-II, land receipts, LPC tracking and mutation/correction
-- applications. Status/source fields exist throughout so the UI can say
-- "last receipt recorded" rather than imply a confirmed legal position.

create table public.jamabandi_records (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  mauza_id uuid not null references public.mauzas (id) on delete restrict,
  jamabandi_number text,
  raiyat_name_as_recorded text not null,
  khata_number_as_recorded text,
  register_reference text,
  source_date date,
  source_document_id uuid references public.documents (id) on delete set null,
  verification_status text not null default 'pending_review' check (verification_status in ('pending_review', 'verified', 'rejected', 'discrepancy_found')),
  notes text,
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.jamabandi_parcels (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  jamabandi_record_id uuid not null references public.jamabandi_records (id) on delete cascade,
  parcel_id uuid not null references public.land_parcels (id) on delete restrict,
  area_as_recorded text,
  area_unit text,
  rent_as_recorded text,
  notes text,
  created_at timestamptz not null default now(),
  unique (jamabandi_record_id, parcel_id)
);

create table public.land_receipts (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  parcel_id uuid references public.land_parcels (id) on delete set null,
  jamabandi_record_id uuid references public.jamabandi_records (id) on delete set null,
  receipt_number text,
  financial_year text,
  payment_date date,
  amount numeric,
  currency text default 'INR',
  payer_name_as_recorded text,
  source_document_id uuid references public.documents (id) on delete set null,
  verification_status text not null default 'pending_review' check (verification_status in ('pending_review', 'verified', 'rejected', 'discrepancy_found')),
  notes text,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.lpc_applications (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  application_number text,
  applicant_family_person_id uuid references public.family_people (id) on delete set null,
  applicant_name_as_recorded text,
  mauza_id uuid not null references public.mauzas (id) on delete restrict,
  jamabandi_record_id uuid references public.jamabandi_records (id) on delete set null,
  application_date date,
  issuing_authority text,
  status text not null default 'not_applied' check (status in ('not_applied', 'preparing', 'submitted', 'objection_or_query', 'approved_issued', 'rejected', 'withdrawn', 'unknown')),
  last_status_checked_at date,
  status_source text,
  certificate_number text,
  issue_date date,
  assigned_to uuid references auth.users (id),
  follow_up_date date,
  notes text,
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.lpc_application_parcels (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  lpc_application_id uuid not null references public.lpc_applications (id) on delete cascade,
  parcel_id uuid not null references public.land_parcels (id) on delete restrict,
  unique (lpc_application_id, parcel_id)
);

create table public.mutations (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  application_number text,
  mutation_type text,
  application_date date,
  status text not null default 'submitted' check (status in ('submitted', 'under_process', 'query_raised', 'approved', 'rejected', 'appealed', 'withdrawn', 'unknown')),
  order_date date,
  order_document_id uuid references public.documents (id) on delete set null,
  authority text,
  source_reference text,
  assigned_to uuid references auth.users (id),
  follow_up_date date,
  notes text,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.mutation_parcels (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  mutation_id uuid not null references public.mutations (id) on delete cascade,
  parcel_id uuid not null references public.land_parcels (id) on delete restrict,
  unique (mutation_id, parcel_id)
);

create table public.correction_applications (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  application_number text,
  correction_type text,
  application_date date,
  status text not null default 'submitted' check (status in ('submitted', 'under_process', 'query_raised', 'approved', 'rejected', 'withdrawn', 'unknown')),
  authority text,
  order_date date,
  assigned_to uuid references auth.users (id),
  follow_up_date date,
  notes text,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index jamabandi_records_family_mauza_idx on public.jamabandi_records (family_id, mauza_id);
create index land_receipts_family_idx on public.land_receipts (family_id);
create index lpc_applications_family_idx on public.lpc_applications (family_id);
create index mutations_family_idx on public.mutations (family_id);
create index correction_applications_family_idx on public.correction_applications (family_id);

do $$
declare
  t text;
begin
  foreach t in array array['jamabandi_records', 'land_receipts', 'lpc_applications', 'mutations', 'correction_applications'] loop
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at();', t || '_set_updated_at', t);
  end loop;
end
$$;

alter table public.jamabandi_records enable row level security;
alter table public.jamabandi_parcels enable row level security;
alter table public.land_receipts enable row level security;
alter table public.lpc_applications enable row level security;
alter table public.lpc_application_parcels enable row level security;
alter table public.mutations enable row level security;
alter table public.mutation_parcels enable row level security;
alter table public.correction_applications enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array[
    'jamabandi_records', 'jamabandi_parcels', 'land_receipts', 'lpc_applications',
    'lpc_application_parcels', 'mutations', 'mutation_parcels', 'correction_applications'
  ] loop
    execute format('create policy %I on public.%I for select using (public.is_active_family_member(family_id));', t || '_select', t);
    execute format('create policy %I on public.%I for insert with check (public.can_edit_family_data(family_id));', t || '_insert', t);
    execute format('create policy %I on public.%I for update using (public.can_edit_family_data(family_id)) with check (public.can_edit_family_data(family_id));', t || '_update', t);
    execute format('create policy %I on public.%I for delete using (public.is_family_admin(family_id));', t || '_delete', t);
  end loop;
end
$$;
