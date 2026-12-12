-- update-11.sql : রুটিন PDF, বিশ্ববিদ্যালয়ভিত্তিক প্রশ্নব্যাংক (বিশ্ববিদ্যালয় → ইউনিট → প্রশ্নপত্র → MCQ), পরীক্ষার ধরন
-- Supabase → SQL Editor-এ একবার চালান (আগে update-10.sql চালানো থাকতে হবে)।

-- ১) রুটিন PDF
alter table public.events  add column if not exists pdf_url text;
alter table public.courses add column if not exists routine_pdf_url text;

-- ২) পরীক্ষার ধরন: mcq বা model (লিখিত পরীক্ষা kind='written' দিয়েই চেনা যায়)
alter table public.exams add column if not exists category text not null default 'mcq';

-- ৩) প্রশ্নব্যাংক
create table if not exists public.qb_universities (
  id uuid primary key default gen_random_uuid(),
  name text not null, short_name text, logo_url text, description text,
  sort_order int not null default 0, is_published boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.qb_units (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.qb_universities(id) on delete cascade,
  name text not null, description text,
  sort_order int not null default 0, is_published boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.qb_papers (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.qb_units(id) on delete cascade,
  title text not null, year int, session text,
  duration_min int not null default 60, full_marks numeric, negative_mark numeric not null default 0.25,
  pdf_url text, solution_url text,
  sort_order int not null default 0, is_published boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.qb_questions (
  id uuid primary key default gen_random_uuid(),
  paper_id uuid not null references public.qb_papers(id) on delete cascade,
  question text not null, options jsonb not null, answer int not null, explanation text, subject text,
  sort_order int not null default 0
);
create table if not exists public.qb_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  paper_id uuid not null references public.qb_papers(id) on delete cascade,
  mode text not null default 'practice',
  correct int not null default 0, wrong int not null default 0, skipped int not null default 0, total int not null default 0,
  score numeric not null default 0, answers jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists qb_units_u on public.qb_units(university_id);
create index if not exists qb_papers_u on public.qb_papers(unit_id);
create index if not exists qb_questions_p on public.qb_questions(paper_id, sort_order);
create index if not exists qb_attempts_u on public.qb_attempts(user_id, created_at desc);

alter table public.qb_universities enable row level security;
alter table public.qb_units        enable row level security;
alter table public.qb_papers       enable row level security;
alter table public.qb_questions    enable row level security;
alter table public.qb_attempts     enable row level security;

drop policy if exists "qbu read" on public.qb_universities;
create policy "qbu read" on public.qb_universities for select to anon, authenticated using (is_published or public.is_admin());
drop policy if exists "qbu admin" on public.qb_universities;
create policy "qbu admin" on public.qb_universities for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "qbn read" on public.qb_units;
create policy "qbn read" on public.qb_units for select to anon, authenticated using (is_published or public.is_admin());
drop policy if exists "qbn admin" on public.qb_units;
create policy "qbn admin" on public.qb_units for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "qbp read" on public.qb_papers;
create policy "qbp read" on public.qb_papers for select to anon, authenticated using (is_published or public.is_admin());
drop policy if exists "qbp admin" on public.qb_papers;
create policy "qbp admin" on public.qb_papers for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "qbq read" on public.qb_questions;
create policy "qbq read" on public.qb_questions for select to anon, authenticated
  using (public.is_admin() or exists (select 1 from public.qb_papers p where p.id = paper_id and p.is_published));
drop policy if exists "qbq admin" on public.qb_questions;
create policy "qbq admin" on public.qb_questions for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "qba own" on public.qb_attempts;
create policy "qba own" on public.qb_attempts for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists "qba add" on public.qb_attempts;
create policy "qba add" on public.qb_attempts for insert to authenticated with check (user_id = (select auth.uid()));

grant select on public.qb_universities, public.qb_units, public.qb_papers, public.qb_questions to anon, authenticated;
grant select, insert on public.qb_attempts to authenticated;
grant all on public.qb_universities, public.qb_units, public.qb_papers, public.qb_questions to authenticated;

do $$ begin
  begin alter publication supabase_realtime add table public.qb_papers; exception when others then null; end;
  begin alter publication supabase_realtime add table public.qb_universities; exception when others then null; end;
  begin alter publication supabase_realtime add table public.qb_units; exception when others then null; end;
end $$;
