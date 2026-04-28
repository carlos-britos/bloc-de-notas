create or replace function public.create_note_with_position(
  p_user_id uuid,
  p_title text,
  p_content jsonb
) returns public.notes as $$
  insert into public.notes (user_id, title, content, position)
  values (
    p_user_id,
    p_title,
    p_content,
    coalesce((select max(position) + 1 from public.notes where user_id = p_user_id), 0)
  )
  returning *;
$$ language sql security invoker;
