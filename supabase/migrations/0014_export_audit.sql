-- Exports are not row changes, so the generic audit trigger never fires for
-- them. This lets any active family member record their own export event
-- without being granted general INSERT access to the append-only audit log.
create or replace function public.log_export_event(p_family_id uuid, p_action text, p_entity_type text)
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

  insert into public.audit_logs (family_id, actor_user_id, action, entity_type, entity_id)
  values (p_family_id, auth.uid(), p_action, p_entity_type, null)
  returning id into v_id;

  return v_id;
end;
$$;
