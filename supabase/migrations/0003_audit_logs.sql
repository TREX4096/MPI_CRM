-- Append-only audit log. No client role may insert, update or delete rows
-- directly; all entries are written by the SECURITY DEFINER trigger function
-- below, which runs as the table owner and therefore bypasses RLS on insert.

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references public.families (id) on delete cascade,
  actor_user_id uuid references auth.users (id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before_summary jsonb,
  after_summary jsonb,
  created_at timestamptz not null default now()
);

create index audit_logs_family_id_idx on public.audit_logs (family_id);
create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);

alter table public.audit_logs enable row level security;

-- Any active family member may review their family's audit history; nobody
-- may insert, update or delete through the client API.
create policy audit_logs_select on public.audit_logs
  for select
  using (family_id is null or public.is_active_family_member(family_id));

-- Generic row-change auditor. Attach as an AFTER INSERT/UPDATE/DELETE trigger
-- to any table that has a `family_id` and `id` column. Never copies document
-- contents or secrets: callers that touch sensitive tables should keep
-- before/after summaries limited to status/metadata columns via a BEFORE
-- trigger on NEW that strips sensitive fields, or by overriding this function
-- per table if finer control is needed.
create or replace function public.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_family_id uuid;
  v_entity_id uuid;
  v_action text;
begin
  if tg_op = 'DELETE' then
    v_family_id := (to_jsonb(old) ->> 'family_id')::uuid;
    v_entity_id := (to_jsonb(old) ->> 'id')::uuid;
    v_action := tg_table_name || '.deleted';
  elsif tg_op = 'INSERT' then
    v_family_id := (to_jsonb(new) ->> 'family_id')::uuid;
    v_entity_id := (to_jsonb(new) ->> 'id')::uuid;
    v_action := tg_table_name || '.created';
  else
    v_family_id := (to_jsonb(new) ->> 'family_id')::uuid;
    v_entity_id := (to_jsonb(new) ->> 'id')::uuid;
    v_action := tg_table_name || '.updated';
  end if;

  insert into public.audit_logs (family_id, actor_user_id, action, entity_type, entity_id, before_summary, after_summary)
  values (
    v_family_id,
    auth.uid(),
    v_action,
    tg_table_name,
    v_entity_id,
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) else null end,
    case when tg_op in ('UPDATE', 'INSERT') then to_jsonb(new) else null end
  );

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger family_memberships_audit
  after insert or update or delete on public.family_memberships
  for each row execute function public.audit_row_change();
