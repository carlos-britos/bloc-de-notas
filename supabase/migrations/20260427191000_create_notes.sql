create table public.notes (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null default '',
  content jsonb not null default '{}',
  position integer not null default 0,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create index notes_user_id_idx on public.notes(user_id);
create index notes_position_idx on public.notes(user_id, position);

alter table public.notes enable row level security;

create policy "Los usuarios pueden ver sus propias notas"
  on public.notes for select using (auth.uid() = user_id);

create policy "Los usuarios pueden crear sus propias notas"
  on public.notes for insert with check (auth.uid() = user_id);

create policy "Los usuarios pueden actualizar sus propias notas"
  on public.notes for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Los usuarios pueden eliminar sus propias notas"
  on public.notes for delete using (auth.uid() = user_id);

create trigger on_notes_updated
  before update on public.notes
  for each row execute function public.handle_updated_at();
