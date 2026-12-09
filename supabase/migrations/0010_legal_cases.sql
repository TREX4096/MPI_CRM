-- Court/dispute tracking. A case can affect multiple plots; closing one
-- linked case never implies a plot is "clear" (appeals/other cases may
-- remain open) — that judgement call is left to a human reviewer in the UI.

create table public.court_cases (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  case_number text,
  case_year text,
  case_type text,
  court_name text,
  court_location text,
  filing_date date,
  current_status text not null default 'information_pending' check (current_status in ('information_pending', 'notice_received', 'filed', 'ongoing', 'interim_order', 'decided', 'appeal_pending', 'closed', 'unknown')),
  assigned_to uuid references auth.users (id),
  next_hearing_date date,
  outcome_summary text,
  appeal_status text,
  notes text,
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.case_parties (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  case_id uuid not null references public.court_cases (id) on delete cascade,
  party_role text not null check (party_role in ('plaintiff', 'defendant', 'appellant', 'respondent', 'witness', 'other')),
  name_as_recorded text not null,
  family_person_id uuid references public.family_people (id) on delete set null,
  advocate_name text,
  notes text,
  created_at timestamptz not null default now()
);

create table public.case_parcels (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  case_id uuid not null references public.court_cases (id) on delete cascade,
  parcel_id uuid not null references public.land_parcels (id) on delete restrict,
  nature_of_involvement text,
  notes text,
  unique (case_id, parcel_id)
);

create table public.case_events (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  case_id uuid not null references public.court_cases (id) on delete cascade,
  event_date date,
  event_type text,
  order_summary text,
  next_date date,
  source_document_id uuid references public.documents (id) on delete set null,
  notes text,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

create index court_cases_family_idx on public.court_cases (family_id);
create index case_parties_case_idx on public.case_parties (case_id);
create index case_parcels_case_idx on public.case_parcels (case_id);
create index case_parcels_parcel_idx on public.case_parcels (parcel_id);
create index case_events_case_idx on public.case_events (case_id);

create trigger court_cases_set_updated_at before update on public.court_cases for each row execute function public.set_updated_at();

create trigger court_cases_audit
  after insert or update or delete on public.court_cases
  for each row execute function public.audit_row_change();

alter table public.land_events add constraint land_events_related_case_fk foreign key (related_case_id) references public.court_cases (id) on delete set null;

alter table public.court_cases enable row level security;
alter table public.case_parties enable row level security;
alter table public.case_parcels enable row level security;
alter table public.case_events enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array['court_cases', 'case_parties', 'case_parcels', 'case_events'] loop
    execute format('create policy %I on public.%I for select using (public.is_active_family_member(family_id));', t || '_select', t);
    execute format('create policy %I on public.%I for insert with check (public.can_edit_family_data(family_id));', t || '_insert', t);
    execute format('create policy %I on public.%I for update using (public.can_edit_family_data(family_id)) with check (public.can_edit_family_data(family_id));', t || '_update', t);
    execute format('create policy %I on public.%I for delete using (public.is_family_admin(family_id));', t || '_delete', t);
  end loop;
end
$$;
