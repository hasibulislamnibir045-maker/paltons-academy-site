-- update-14.sql : প্রশ্নব্যাংকে ফ্রি/পেইড + কোর্সে যুক্ত করা, প্রশ্ন সংখ্যা, লক করা প্রশ্নপত্রের প্রিভিউ
-- update-12.sql চালানোর পর একবার চালান। বারবার চালালেও সমস্যা নেই।

-- ১) ফ্রি/পেইড ও কোর্স-লিংক (ফোল্ডারে দিলে ভেতরের সব প্রশ্নপত্রে প্রযোজ্য)
alter table public.qb_papers  add column if not exists is_free  boolean not null default true;
alter table public.qb_papers  add column if not exists course_id uuid references public.courses(id) on delete set null;
alter table public.qb_folders add column if not exists is_free  boolean not null default true;
alter table public.qb_folders add column if not exists course_id uuid references public.courses(id) on delete set null;
create index if not exists qb_papers_course  on public.qb_papers(course_id)  where course_id is not null;
create index if not exists qb_folders_course on public.qb_folders(course_id) where course_id is not null;

-- ২) প্রশ্ন সংখ্যা সবসময় দেখানোর জন্য (লক করা প্রশ্নপত্রেও)
alter table public.qb_papers add column if not exists q_count int not null default 0;
create or replace function public.qb_sync_count() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op in ('INSERT','UPDATE') then
    update public.qb_papers set q_count = (select count(*) from public.qb_questions where paper_id = new.paper_id) where id = new.paper_id;
  end if;
  if tg_op in ('DELETE','UPDATE') and (tg_op = 'DELETE' or old.paper_id is distinct from new.paper_id) then
    update public.qb_papers set q_count = (select count(*) from public.qb_questions where paper_id = old.paper_id) where id = old.paper_id;
  end if;
  return null;
end $$;
drop trigger if exists qb_questions_count on public.qb_questions;
create trigger qb_questions_count after insert or update or delete on public.qb_questions for each row execute function public.qb_sync_count();
update public.qb_papers p set q_count = (select count(*) from public.qb_questions q where q.paper_id = p.id);

-- ৩) প্রশ্নপত্র পড়ার অনুমতি: নিজে বা কোনো ওপরের ফোল্ডার "পেইড + কোর্স-যুক্ত" হলে শুধু ওই কোর্সের শিক্ষার্থী (বা অ্যাডমিন) পড়তে পারবে
create or replace function public.qb_can_read(p_paper uuid) returns boolean
language sql stable security definer set search_path = public as $$
  with recursive ch as (
    select p.is_free, p.course_id, p.folder_id as nxt, 0 d from public.qb_papers p where p.id = p_paper
    union all
    select f.is_free, f.course_id, f.parent_id, ch.d + 1 from ch join public.qb_folders f on f.id = ch.nxt where ch.d < 20
  )
  select public.is_admin()
      or not exists (select 1 from ch where is_free = false and course_id is not null)
      or exists (select 1 from ch where is_free = false and course_id is not null and public.has_access(course_id));
$$;
grant execute on function public.qb_can_read(uuid) to anon, authenticated;

-- ৪) প্রশ্নের নিরাপত্তা: লক করা প্রশ্নপত্রের প্রশ্ন শুধু অনুমতিপ্রাপ্তরা দেখবে
drop policy if exists "qbq read" on public.qb_questions;
create policy "qbq read" on public.qb_questions for select to anon, authenticated
  using (public.is_admin() or (exists (select 1 from public.qb_papers p where p.id = paper_id and p.is_published) and public.qb_can_read(paper_id)));

-- ৫) লক করা প্রশ্নপত্রের প্রথম ২টি প্রশ্নের ঝাপসা প্রিভিউ (উত্তর ছাড়া)
create or replace function public.qb_paper_preview(p_paper uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('question', x.question, 'options', x.options) order by x.sort_order), '[]'::jsonb)
  from (select q.question, q.options, q.sort_order from public.qb_questions q
        join public.qb_papers p on p.id = q.paper_id and p.is_published
        where q.paper_id = p_paper order by q.sort_order limit 2) x;
$$;
grant execute on function public.qb_paper_preview(uuid) to anon, authenticated;
