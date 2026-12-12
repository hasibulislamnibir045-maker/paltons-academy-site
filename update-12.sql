-- update-12.sql : প্রশ্নব্যাংকে ফোল্ডার সিস্টেম (উইং → ফোল্ডার → সাব-ফোল্ডার → প্রশ্নপত্র)
-- update-11.sql চালানোর পর একবার চালান। আগের বিশ্ববিদ্যালয়/ইউনিট ডেটা নতুন ফোল্ডারে নিজে থেকে চলে আসবে।
create table if not exists public.qb_folders (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.qb_folders(id) on delete cascade,
  wing text not null check (wing in ('job','university','nursing')),
  name text not null, description text, icon text,
  sort_order int not null default 0, is_published boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists qb_folders_p on public.qb_folders(wing, parent_id);
alter table public.qb_papers add column if not exists folder_id uuid references public.qb_folders(id) on delete cascade;
alter table public.qb_papers alter column unit_id drop not null;
create index if not exists qb_papers_f on public.qb_papers(folder_id);

-- আগের ডেটা: বিশ্ববিদ্যালয় → ফোল্ডার (university উইং), ইউনিট → সাব-ফোল্ডার
insert into public.qb_folders (id, parent_id, wing, name, description, sort_order, is_published)
  select id, null, 'university', name, description, sort_order, is_published from public.qb_universities on conflict (id) do nothing;
insert into public.qb_folders (id, parent_id, wing, name, description, sort_order, is_published)
  select id, university_id, 'university', name, description, sort_order, is_published from public.qb_units on conflict (id) do nothing;
update public.qb_papers set folder_id = unit_id where folder_id is null and unit_id is not null;

alter table public.qb_folders enable row level security;
drop policy if exists "qbf read" on public.qb_folders;
create policy "qbf read" on public.qb_folders for select to anon, authenticated using (is_published or public.is_admin());
drop policy if exists "qbf admin" on public.qb_folders;
create policy "qbf admin" on public.qb_folders for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select on public.qb_folders to anon, authenticated;
grant all on public.qb_folders to authenticated;
do $$ begin begin alter publication supabase_realtime add table public.qb_folders; exception when others then null; end; end $$;
