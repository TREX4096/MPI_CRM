-- Deeds, and the parties/parcels linked to them. A deed may cover multiple
-- parcels; a parcel may be referenced by multiple deeds over time.

create table public.deeds (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  deed_number text,
  deed_type text not null check (deed_type in ('sale', 'gift', 'partition', 'exchange', 'settlement', 'will', 'court_decree', 'other', 'unknown')),
  registration_date date,
  registration_year text,
  registration_office text,
  book_volume_page text,
  consideration_amount numeric,
  currency text default 'INR',
  document_id uuid,
  source text,
  notes text,
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.deed_parties (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  deed_id uuid not null references public.deeds (id) on delete cascade,
  party_role text not null check (party_role in ('seller', 'purchaser', 'donor', 'donee', 'testator', 'beneficiary', 'witness', 'other')),
  person_name_as_recorded text not null,
  family_person_id uuid references public.family_people (id) on delete set null,
  address_as_recorded text,
  notes text,
  created_at timestamptz not null default now()
);

create table public.deed_parcels (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  deed_id uuid not null references public.deeds (id) on delete cascade,
  parcel_id uuid not null references public.land_parcels (id) on delete restrict,
  transferred_area_value numeric,
  transferred_area_unit text,
  share_numerator numeric,
  share_denominator numeric,
  notes text,
  created_at timestamptz not null default now(),
  unique (deed_id, parcel_id)
);

create index deeds_family_id_idx on public.deeds (family_id);
create index deed_parties_deed_id_idx on public.deed_parties (deed_id);
create index deed_parcels_deed_id_idx on public.deed_parcels (deed_id);
create index deed_parcels_parcel_id_idx on public.deed_parcels (parcel_id);

create trigger deeds_set_updated_at before update on public.deeds for each row execute function public.set_updated_at();

create trigger deeds_audit
  after insert or update or delete on public.deeds
  for each row execute function public.audit_row_change();

alter table public.deeds enable row level security;
alter table public.deed_parties enable row level security;
alter table public.deed_parcels enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array['deeds', 'deed_parties', 'deed_parcels'] loop
    execute format('create policy %I on public.%I for select using (public.is_active_family_member(family_id));', t || '_select', t);
    execute format('create policy %I on public.%I for insert with check (public.can_edit_family_data(family_id));', t || '_insert', t);
    execute format('create policy %I on public.%I for update using (public.can_edit_family_data(family_id)) with check (public.can_edit_family_data(family_id));', t || '_update', t);
    execute format('create policy %I on public.%I for delete using (public.is_family_admin(family_id));', t || '_delete', t);
  end loop;
end
$$;
