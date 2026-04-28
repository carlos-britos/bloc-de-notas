create or replace function public.update_note_positions(
  p_updates jsonb
) returns void as $$
  update public.notes set
    position = (u->>'position')::int,
    updated_at = now()
  from jsonb_array_elements(p_updates) as u
  where notes.id = (u->>'id')::uuid
    and notes.user_id = auth.uid();
$$ language sql security invoker;
