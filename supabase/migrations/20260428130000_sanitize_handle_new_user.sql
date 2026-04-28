create or replace function public.handle_new_user()
returns trigger as $$ begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    left(new.raw_user_meta_data->>'full_name', 100),
    case
      when new.raw_user_meta_data->>'avatar_url' ~ '^https?://'
      then left(new.raw_user_meta_data->>'avatar_url', 500)
      else null
    end
  );
  return new;
end; $$ language plpgsql security definer;
