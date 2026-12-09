-- Reference-data seed only. Run automatically by `supabase db reset` in
-- local/dev. Contains no family, person or land records — those are
-- fictional test fixtures (see tests/) or real data entered by users.
--
-- District names are well-established public administrative facts, but
-- official codes, subdivisions, Anchals, Halkas and Mauzas are intentionally
-- NOT seeded here: those must come from a verified source dataset (e.g. the
-- Directorate of Land Records and Survey or Census handbooks) per plan.md
-- section 3.2. Administrators add them through the app, with audit history.

insert into public.states (name, code) values ('Bihar', 'BR')
on conflict (code) do nothing;

do $$
declare
  v_state_id uuid;
  d text;
  districts text[] := array[
    'Araria', 'Arwal', 'Aurangabad', 'Banka', 'Begusarai', 'Bhagalpur', 'Bhojpur',
    'Buxar', 'Darbhanga', 'East Champaran (Motihari)', 'Gaya', 'Gopalganj',
    'Jamui', 'Jehanabad', 'Kaimur (Bhabua)', 'Katihar', 'Khagaria', 'Kishanganj',
    'Lakhisarai', 'Madhepura', 'Madhubani', 'Munger', 'Muzaffarpur', 'Nalanda',
    'Nawada', 'Patna', 'Purnia', 'Rohtas', 'Saharsa', 'Samastipur', 'Saran',
    'Sheikhpura', 'Sheohar', 'Sitamarhi', 'Siwan', 'Supaul', 'Vaishali',
    'West Champaran (Bettiah)'
  ];
begin
  select id into v_state_id from public.states where code = 'BR';

  foreach d in array districts loop
    insert into public.districts (state_id, name, source)
    values (v_state_id, d, 'Public administrative reference; official_code intentionally left unset pending verified source')
    on conflict (state_id, name) do nothing;
  end loop;
end
$$;
