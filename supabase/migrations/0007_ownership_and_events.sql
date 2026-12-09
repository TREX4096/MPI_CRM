-- Ownership interests (current and historical) and the land-event timeline.
-- Sale/transfer never deletes a prior ownership row; it sets valid_until and
-- a new row begins, so history stays visible. Share totals are validated in
-- application code as a warning, never a blocking constraint: an incomplete
-- or unknown share must still be recordable.

create table public.ownership_interests (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  parcel_id uuid not null references public.land_parcels (id) on delete restrict,
  family_person_id uuid not null references public.family_people (id) on delete restrict,
  share_numerator numeric,
  share_denominator numeric,
  interest_type text not null check (interest_type in ('undivided_share', 'demarcated_portion', 'full', 'unknown')),
  acquisition_type text not null check (acquisition_type in ('purchase', 'inheritance', 'gift', 'partition', 'exchange', 'court_decree', 'settlement', 'other', 'unknown')),
  valid_from date,
  valid_until date,
  source_deed_id uuid references public.deeds (id) on delete set null,
  evidence_document_id uuid,
  verification_status text not null default 'pending_review' check (verification_status in ('pending_review', 'verified', 'rejected', 'discrepancy_found')),
  reviewer_id uuid references auth.users (id),
  reviewed_at timestamptz,
  notes text,
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.land_events (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  parcel_id uuid not null references public.land_parcels (id) on delete cascade,
  event_type text not null check (event_type in ('acquired', 'transferred', 'sold', 'partitioned', 'merged', 'subdivided', 'renumbered', 'dispute_opened', 'dispute_closed', 'other')),
  event_date date,
  summary text not null,
  source_document_id uuid,
  related_deed_id uuid references public.deeds (id) on delete set null,
  related_case_id uuid,
  created_by uuid references auth.users (id),
  notes text,
  created_at timestamptz not null default now()
);

create index ownership_interests_parcel_idx on public.ownership_interests (parcel_id);
create index ownership_interests_person_idx on public.ownership_interests (family_person_id);
create index land_events_parcel_idx on public.land_events (parcel_id);

create trigger ownership_interests_set_updated_at before update on public.ownership_interests for each row execute function public.set_updated_at();

create trigger ownership_interests_audit
  after insert or update or delete on public.ownership_interests
  for each row execute function public.audit_row_change();

alter table public.ownership_interests enable row level security;
alter table public.land_events enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array['ownership_interests', 'land_events'] loop
    execute format('create policy %I on public.%I for select using (public.is_active_family_member(family_id));', t || '_select', t);
    execute format('create policy %I on public.%I for insert with check (public.can_edit_family_data(family_id));', t || '_insert', t);
    execute format('create policy %I on public.%I for update using (public.can_edit_family_data(family_id)) with check (public.can_edit_family_data(family_id));', t || '_update', t);
    execute format('create policy %I on public.%I for delete using (public.is_family_admin(family_id));', t || '_delete', t);
  end loop;
end
$$;
