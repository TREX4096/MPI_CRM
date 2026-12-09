-- Tasks/reminders and in-app notifications (Phase 7). Email/WhatsApp
-- delivery is intentionally out of scope for the MVP per plan section 3.10.

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  title text not null,
  description text,
  related_entity_type text,
  related_entity_id uuid,
  assigned_to uuid references auth.users (id),
  due_date date,
  status text not null default 'open' check (status in ('open', 'in_progress', 'done', 'cancelled')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  body text,
  notification_type text not null,
  related_entity_type text,
  related_entity_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index tasks_family_idx on public.tasks (family_id);
create index tasks_assigned_to_idx on public.tasks (assigned_to);
create index notifications_user_idx on public.notifications (user_id, read_at);

create trigger tasks_set_updated_at before update on public.tasks for each row execute function public.set_updated_at();

alter table public.tasks enable row level security;
alter table public.notifications enable row level security;

create policy tasks_select on public.tasks
  for select using (public.is_active_family_member(family_id));

create policy tasks_insert on public.tasks
  for insert with check (public.can_edit_family_data(family_id));

create policy tasks_update on public.tasks
  for update
  using (public.can_edit_family_data(family_id) or assigned_to = auth.uid())
  with check (public.can_edit_family_data(family_id) or assigned_to = auth.uid());

create policy tasks_delete on public.tasks
  for delete using (public.is_family_admin(family_id));

-- Notifications are only ever readable/updatable by the user they belong to.
-- Inserts happen server-side via server actions using the recipient's own
-- RLS-respecting context, or a SECURITY DEFINER helper when triggered by
-- another family member's action (e.g. a reviewer notifying an uploader).
create policy notifications_select on public.notifications
  for select using (user_id = auth.uid());

create policy notifications_update on public.notifications
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.notify_family_member(
  p_family_id uuid,
  p_user_id uuid,
  p_title text,
  p_body text,
  p_notification_type text,
  p_related_entity_type text default null,
  p_related_entity_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if not public.is_active_family_member(p_family_id) then
    raise exception 'Caller is not an active member of this family';
  end if;

  if not exists (
    select 1 from public.family_memberships
    where family_id = p_family_id and user_id = p_user_id and status = 'active'
  ) then
    raise exception 'Recipient is not an active member of this family';
  end if;

  insert into public.notifications (family_id, user_id, title, body, notification_type, related_entity_type, related_entity_id)
  values (p_family_id, p_user_id, p_title, p_body, p_notification_type, p_related_entity_type, p_related_entity_id)
  returning id into v_id;

  return v_id;
end;
$$;
