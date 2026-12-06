-- ধাপ ৩: প্রশ্নব্যাংক ও PDF নোট (গুগল ড্রাইভ লিংক)। বারবার চালালেও সমস্যা নেই।
create table if not exists public.question_banks (
  id uuid primary key default gen_random_uuid(),
  wing text not null default 'university' check (wing in ('university','job','nursing')),
  category text not null default '',
  title text not null,
  description text,
  drive_url text not null,
  thumbnail_url text,
  kind text not null default 'question' check (kind in ('question','notes')),
  is_published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.question_banks enable row level security;
drop policy if exists "qb public read" on public.question_banks;
create policy "qb public read" on public.question_banks for select to anon, authenticated using (is_published or public.is_admin());
drop policy if exists "qb admin all" on public.question_banks;
create policy "qb admin all" on public.question_banks for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant usage on schema public to anon, authenticated;
grant select on public.question_banks to anon, authenticated;
grant insert, update, delete on public.question_banks to authenticated;
