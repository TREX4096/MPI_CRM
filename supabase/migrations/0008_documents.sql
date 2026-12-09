-- Document vault: metadata, polymorphic links to records, and version
-- history. Actual bytes live in a private Supabase Storage bucket; this
-- table only ever stores the storage path, never a public URL.

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  category text not null check (category in (
    'khatiyan', 'land_receipt', 'lpc_application', 'lpc_certificate', 'naksha',
    'court_legal', 'deed', 'jamabandi', 'mutation', 'correction_application',
    'partition_inheritance', 'survey_report', 'demarcation_report', 'notice',
    'identity_authority', 'miscellaneous'
  )),
  document_type text,
  original_filename text not null,
  storage_bucket text not null default 'documents',
  storage_path text not null,
  mime_type text not null,
  size_bytes bigint not null,
  sha256_checksum text not null,
  document_number text,
  document_date date,
  issuing_authority text,
  language text,
  verification_status text not null default 'pending_review' check (verification_status in ('pending_review', 'verified', 'rejected', 'discrepancy_found')),
  uploaded_by uuid not null references auth.users (id),
  uploaded_at timestamptz not null default now(),
  reviewed_by uuid references auth.users (id),
  reviewed_at timestamptz,
  review_notes text,
  version_of_document_id uuid references public.documents (id) on delete set null,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.document_links (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  document_id uuid not null references public.documents (id) on delete cascade,
  entity_type text not null check (entity_type in (
    'land_parcel', 'khata', 'khatiyan_record', 'mauza', 'deed', 'ownership_interest',
    'jamabandi_record', 'land_receipt', 'lpc_application', 'mutation',
    'correction_application', 'court_case', 'family_person', 'map_sheet'
  )),
  entity_id uuid not null,
  relationship_label text,
  created_at timestamptz not null default now(),
  unique (document_id, entity_type, entity_id)
);

create table public.document_versions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  document_id uuid not null references public.documents (id) on delete cascade,
  version_number integer not null,
  storage_path text not null,
  checksum text not null,
  uploaded_by uuid not null references auth.users (id),
  uploaded_at timestamptz not null default now(),
  change_reason text,
  unique (document_id, version_number)
);

create index documents_family_id_idx on public.documents (family_id);
create index documents_category_idx on public.documents (family_id, category);
create index document_links_document_id_idx on public.document_links (document_id);
create index document_links_entity_idx on public.document_links (entity_type, entity_id);
create index document_versions_document_id_idx on public.document_versions (document_id);

create trigger documents_set_updated_at before update on public.documents for each row execute function public.set_updated_at();

create trigger documents_audit
  after insert or update or delete on public.documents
  for each row execute function public.audit_row_change();

-- Back-fill foreign keys to documents now that the table exists.
alter table public.khatiyan_records add constraint khatiyan_records_source_document_fk foreign key (source_document_id) references public.documents (id) on delete set null;
alter table public.deeds add constraint deeds_document_fk foreign key (document_id) references public.documents (id) on delete set null;
alter table public.parcel_relationships add constraint parcel_relationships_evidence_document_fk foreign key (evidence_document_id) references public.documents (id) on delete set null;
alter table public.ownership_interests add constraint ownership_interests_evidence_document_fk foreign key (evidence_document_id) references public.documents (id) on delete set null;
alter table public.land_events add constraint land_events_source_document_fk foreign key (source_document_id) references public.documents (id) on delete set null;

alter table public.documents enable row level security;
alter table public.document_links enable row level security;
alter table public.document_versions enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array['documents', 'document_links', 'document_versions'] loop
    execute format('create policy %I on public.%I for select using (public.is_active_family_member(family_id));', t || '_select', t);
    execute format('create policy %I on public.%I for insert with check (public.can_edit_family_data(family_id));', t || '_insert', t);
    execute format('create policy %I on public.%I for update using (public.can_edit_family_data(family_id)) with check (public.can_edit_family_data(family_id));', t || '_update', t);
  end loop;
end
$$;

-- Only verification (review) fields should change after upload for most
-- users; only an admin may delete a document record outright (the storage
-- object removal, if ever needed, happens via an admin-only server action).
create policy documents_delete on public.documents
  for delete
  using (public.is_family_admin(family_id));

-- ---------------------------------------------------------------------------
-- Private storage bucket + object-level policies.
-- Object paths must be `{family_id}/{document_id}/{filename}` so policies can
-- scope access by family without trusting any client-supplied metadata.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('documents', 'documents', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('maps', 'maps', false)
on conflict (id) do nothing;

create policy documents_storage_select on storage.objects
  for select
  using (
    bucket_id in ('documents', 'maps')
    and public.is_active_family_member((storage.foldername(name))[1]::uuid)
  );

create policy documents_storage_insert on storage.objects
  for insert
  with check (
    bucket_id in ('documents', 'maps')
    and public.can_edit_family_data((storage.foldername(name))[1]::uuid)
  );

create policy documents_storage_update on storage.objects
  for update
  using (
    bucket_id in ('documents', 'maps')
    and public.can_edit_family_data((storage.foldername(name))[1]::uuid)
  );

create policy documents_storage_delete on storage.objects
  for delete
  using (
    bucket_id in ('documents', 'maps')
    and public.is_family_admin((storage.foldername(name))[1]::uuid)
  );
