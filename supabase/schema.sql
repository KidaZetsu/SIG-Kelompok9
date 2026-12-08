-- Jalankan di Supabase: SQL Editor > New query > Run
create table if not exists public.titik_edit (
  kode text primary key,
  fields jsonb not null default '{}'::jsonb,
  foto text[],
  updated_at timestamptz not null default now()
);
alter table public.titik_edit enable row level security;
drop policy if exists "baca publik" on public.titik_edit;
drop policy if exists "admin tulis" on public.titik_edit;
create policy "baca publik" on public.titik_edit for select using (true);
create policy "admin tulis" on public.titik_edit for all to authenticated using (true) with check (true);

insert into storage.buckets (id, name, public) values ('foto', 'foto', true) on conflict (id) do nothing;
drop policy if exists "foto baca" on storage.objects;
drop policy if exists "foto tulis" on storage.objects;
drop policy if exists "foto ubah" on storage.objects;
drop policy if exists "foto hapus" on storage.objects;
create policy "foto baca" on storage.objects for select using (bucket_id = 'foto');
create policy "foto tulis" on storage.objects for insert to authenticated with check (bucket_id = 'foto');
create policy "foto ubah" on storage.objects for update to authenticated using (bucket_id = 'foto');
create policy "foto hapus" on storage.objects for delete to authenticated using (bucket_id = 'foto');
