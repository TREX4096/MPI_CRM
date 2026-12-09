-- Phase 1 foundation: family workspaces, profiles, membership and RLS helper functions.
-- Written early (alongside Phase 0) so every later table can rely on these helpers from the start.

create table public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  default_language text not null default 'en' check (default_language in ('en', 'hi')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger families_set_updated_at
  before update on public.families
  for each row execute function public.set_updated_at();

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  email text,
  phone text,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'hi')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- A profile row is created automatically whenever a new auth user signs up.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'display_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

create table public.family_memberships (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('super_admin', 'family_admin', 'family_editor', 'family_viewer')),
  status text not null default 'invited' check (status in ('invited', 'active', 'revoked')),
  invited_by uuid references auth.users (id),
  joined_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (family_id, user_id)
);

create trigger family_memberships_set_updated_at
  before update on public.family_memberships
  for each row execute function public.set_updated_at();

create index family_memberships_user_id_idx on public.family_memberships (user_id);
create index family_memberships_family_id_idx on public.family_memberships (family_id);

create table public.family_people (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  full_name text not null,
  name_hi text,
  relationship_label text,
  date_of_birth date,
  contact_phone text,
  contact_email text,
  notes text,
  active_status boolean not null default true,
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger family_people_set_updated_at
  before update on public.family_people
  for each row execute function public.set_updated_at();

create index family_people_family_id_idx on public.family_people (family_id);

-- ---------------------------------------------------------------------------
-- RLS helper functions. SECURITY DEFINER so the membership lookup itself is
-- not subject to RLS (avoids recursive policy evaluation on
-- family_memberships), while still only ever reasoning about auth.uid().
-- ---------------------------------------------------------------------------

create or replace function public.is_active_family_member(target_family_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.family_memberships fm
    where fm.family_id = target_family_id
      and fm.user_id = auth.uid()
      and fm.status = 'active'
  );
$$;

create or replace function public.has_family_role(target_family_id uuid, allowed_roles text[])
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.family_memberships fm
    where fm.family_id = target_family_id
      and fm.user_id = auth.uid()
      and fm.status = 'active'
      and fm.role = any (allowed_roles)
  );
$$;

-- Editors, admins and super-admins may create/modify land records; viewers may not.
create or replace function public.can_edit_family_data(target_family_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select public.has_family_role(target_family_id, array['super_admin', 'family_admin', 'family_editor']);
$$;

create or replace function public.is_family_admin(target_family_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select public.has_family_role(target_family_id, array['super_admin', 'family_admin']);
$$;

-- True if the current user and target_user are both active members of a shared family.
create or replace function public.shares_active_family_with(target_user uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.family_memberships mine
    join public.family_memberships theirs
      on theirs.family_id = mine.family_id
     and theirs.user_id = target_user
     and theirs.status = 'active'
    where mine.user_id = auth.uid()
      and mine.status = 'active'
  );
$$;

-- Bootstraps a brand-new family workspace and makes the caller its super_admin.
-- This is the only way a family row may be created; direct inserts are blocked by RLS.
create or replace function public.create_family_with_owner(family_name text, language_code text default 'en')
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_family_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  insert into public.families (name, default_language)
  values (family_name, coalesce(language_code, 'en'))
  returning id into new_family_id;

  insert into public.family_memberships (family_id, user_id, role, status, invited_by, joined_at)
  values (new_family_id, auth.uid(), 'super_admin', 'active', auth.uid(), now());

  return new_family_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.families enable row level security;
alter table public.profiles enable row level security;
alter table public.family_memberships enable row level security;
alter table public.family_people enable row level security;

-- families: visible to active members; only super_admin may update settings; no direct insert/delete.
create policy families_select on public.families
  for select
  using (public.is_active_family_member(id));

create policy families_update on public.families
  for update
  using (public.has_family_role(id, array['super_admin']))
  with check (public.has_family_role(id, array['super_admin']));

-- profiles: a user always sees their own profile, and sees profiles of people
-- who share an active family membership with them (for attributing records).
create policy profiles_select on public.profiles
  for select
  using (id = auth.uid() or public.shares_active_family_with(id));

create policy profiles_update_own on public.profiles
  for update
  using (id = auth.uid())
  with check (id = auth.uid());

create policy profiles_insert_own on public.profiles
  for insert
  with check (id = auth.uid());

-- family_memberships: members see memberships in their own families, or their
-- own membership row (so a newly invited user can see their pending invite).
create policy family_memberships_select on public.family_memberships
  for select
  using (user_id = auth.uid() or public.is_active_family_member(family_id));

-- Admins invite new members (insert); a user may also accept their own invite.
create policy family_memberships_insert on public.family_memberships
  for insert
  with check (public.is_family_admin(family_id));

create policy family_memberships_update on public.family_memberships
  for update
  using (
    public.is_family_admin(family_id)
    or (user_id = auth.uid() and status = 'invited')
  )
  with check (
    public.is_family_admin(family_id)
    or (user_id = auth.uid())
  );

-- No delete policy: memberships are revoked via status update, never removed,
-- so historical contributions and audit trails remain intact.

-- family_people: standard family-scoped CRUD, viewers read-only.
create policy family_people_select on public.family_people
  for select
  using (public.is_active_family_member(family_id));

create policy family_people_insert on public.family_people
  for insert
  with check (public.can_edit_family_data(family_id));

create policy family_people_update on public.family_people
  for update
  using (public.can_edit_family_data(family_id))
  with check (public.can_edit_family_data(family_id));
