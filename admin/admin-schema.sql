-- Supabase SQL Editor-এ চালান (update-1.sql ও update-2.sql আগে চালানো থাকতে হবে)
-- শুধু নতুন টেবিল যোগ হয়; কোনো পুরোনো টেবিল বা ডেটা বদলায় না।
create table if not exists public.site_settings (
  key text primary key,
  value text,
  updated_at timestamptz not null default now());
alter table public.site_settings enable row level security;
grant select on public.site_settings to anon, authenticated;
grant insert, update on public.site_settings to authenticated;
drop policy if exists "settings read" on public.site_settings;
drop policy if exists "settings admin insert" on public.site_settings;
drop policy if exists "settings admin update" on public.site_settings;
create policy "settings read" on public.site_settings for select to anon, authenticated using (true);
create policy "settings admin insert" on public.site_settings for insert to authenticated with check (public.is_admin());
create policy "settings admin update" on public.site_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());
