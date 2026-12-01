-- Paste all of this into Supabase > SQL Editor and press Run. Safe to run again.

create table if not exists public.admins (user_id uuid primary key references auth.users(id) on delete cascade);

create table if not exists public.photos (
  id bigint generated always as identity primary key,
  path text not null,
  caption text not null default '' check (char_length(caption) <= 120),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.memories (
  id bigint generated always as identity primary key,
  event_date date,
  title text not null check (char_length(title) between 1 and 100),
  description text not null default '' check (char_length(description) <= 1000),
  photo_path text,
  created_at timestamptz not null default now()
);
create table if not exists public.notes (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 40),
  message text not null check (char_length(message) between 1 and 1000),
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

alter table public.admins enable row level security;   -- no policies: nobody can edit it from the website
alter table public.photos enable row level security;
alter table public.memories enable row level security;
alter table public.notes enable row level security;

revoke all on public.admins, public.photos, public.memories, public.notes from anon, authenticated;
grant select on public.photos, public.memories, public.notes to anon, authenticated;
grant insert, update, delete on public.photos, public.memories to authenticated;
grant insert (name, message) on public.notes to anon, authenticated;
grant delete on public.notes to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

drop policy if exists "view photos" on public.photos;
create policy "view photos" on public.photos for select using (true);
drop policy if exists "admin photos" on public.photos;
create policy "admin photos" on public.photos for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "view memories" on public.memories;
create policy "view memories" on public.memories for select using (true);
drop policy if exists "admin memories" on public.memories;
create policy "admin memories" on public.memories for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "read notes" on public.notes;
create policy "read notes" on public.notes for select using (true);
drop policy if exists "add notes" on public.notes;
create policy "add notes" on public.notes for insert with check (true);
drop policy if exists "admin delete notes" on public.notes;
create policy "admin delete notes" on public.notes for delete to authenticated using (public.is_admin());

-- Picture storage: anyone with a picture's link can view it, only you can add or remove
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('memories', 'memories', true, 52428800, array['image/jpeg','video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public = true, file_size_limit = 52428800, allowed_mime_types = array['image/jpeg','video/mp4','video/webm','video/quicktime'];

drop policy if exists "admin manages memory files" on storage.objects;
create policy "admin manages memory files" on storage.objects for all to authenticated
using (bucket_id = 'memories' and public.is_admin())
with check (bucket_id = 'memories' and public.is_admin());
