-- Invite-by-email flow: an admin can only invite someone who already has an
-- account (no public signup access to family data). The email-to-user-id
-- lookup happens inside a SECURITY DEFINER function so the admin never
-- needs broad SELECT access to auth.users or to every profile on the
-- platform.

create or replace function public.invite_family_member(p_family_id uuid, p_email text, p_role text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_membership_id uuid;
begin
  if not public.is_family_admin(p_family_id) then
    raise exception 'Only family admins can invite members';
  end if;

  if p_role not in ('family_admin', 'family_editor', 'family_viewer') then
    raise exception 'Invalid role for invitation';
  end if;

  select id into v_user_id from auth.users where lower(email) = lower(p_email) limit 1;
  if v_user_id is null then
    raise exception 'No account found for that email. Ask them to create an account first, then invite them.';
  end if;

  insert into public.family_memberships (family_id, user_id, role, status, invited_by)
  values (p_family_id, v_user_id, p_role, 'invited', auth.uid())
  on conflict (family_id, user_id) do update
    set role = excluded.role, status = 'invited', invited_by = excluded.invited_by, joined_at = null
  where public.family_memberships.status = 'revoked'
  returning id into v_membership_id;

  if v_membership_id is null then
    raise exception 'That person already has a membership in this family.';
  end if;

  return v_membership_id;
end;
$$;

-- An admin needs to see the name/email of someone they are inviting or have
-- invited, even before that person's membership is active.
create or replace function public.is_visible_to_family_admin(target_user uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.family_memberships target_fm
    where target_fm.user_id = target_user
      and public.is_family_admin(target_fm.family_id)
  );
$$;

create policy profiles_select_for_family_admin on public.profiles
  for select
  using (public.is_visible_to_family_admin(id));
