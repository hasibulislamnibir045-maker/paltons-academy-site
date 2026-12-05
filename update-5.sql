-- কোর্সের রুটিন, হিসাব, লিখিত পরীক্ষা ও ফাইল আপলোড (update-3, update-4 এর পরে)
begin;
alter table public.courses add column if not exists total_classes int not null default 0;
alter table public.events
  add column if not exists course_id uuid references public.courses(id) on delete cascade,
  add column if not exists status text not null default 'scheduled';
alter table public.exams
  add column if not exists kind text not null default 'mcq',
  add column if not exists paper_text text,
  add column if not exists paper_url text,
  add column if not exists full_marks numeric(6,2);

-- প্রকাশিত কোর্স ও উইং সবাই দেখবে
drop policy if exists "v5 public courses" on public.courses;
create policy "v5 public courses" on public.courses for select to anon, authenticated using (status = 'published');
drop policy if exists "v5 public wings" on public.wings;
create policy "v5 public wings" on public.wings for select to anon, authenticated using (true);
grant select on public.courses, public.wings to anon, authenticated;

create table if not exists public.written_submissions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  answer_text text, answer_url text,
  marks numeric(6,2), feedback text,
  submitted_at timestamptz not null default now(),
  unique (exam_id, user_id));
alter table public.written_submissions enable row level security;
grant select, update, delete on public.written_submissions to authenticated;
drop policy if exists "written admin" on public.written_submissions;
create policy "written admin" on public.written_submissions for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- সবার জন্য কোর্সের সারাংশ। ভিডিও/নোট লিংক, প্রশ্ন বা শিক্ষার্থীর নাম বের হয় না
create or replace function public.public_overview()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(c.id, jsonb_build_object(
    'total', c.total_classes,
    'done', (select count(*) from public.lessons l where l.course_id = c.id and l.is_active),
    'notes', (select count(*) from public.lessons l where l.course_id = c.id and l.is_active and l.notes_url is not null),
    'students', (select count(*) from public.enrollments e where e.course_id = c.id and e.status = 'active'),
    'exams', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'title', x.title, 'kind', x.kind, 'starts_at', x.starts_at) order by x.created_at desc)
                       from public.exams x where x.course_id = c.id and x.is_published), '[]'::jsonb),
    'routine', coalesce((select jsonb_agg(jsonb_build_object('title', v.title, 'date', v.event_date, 'time', v.event_time, 'kind', v.kind, 'status', v.status) order by v.event_date)
                         from public.events v where v.course_id = c.id and v.is_published), '[]'::jsonb)
  )), '{}'::jsonb)
  from public.courses c where c.status = 'published';
$$;
grant execute on function public.public_overview() to anon, authenticated;

create or replace function public.list_exams()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', x.id, 'title', x.title, 'kind', x.kind, 'full_marks', x.full_marks, 'course_id', x.course_id, 'course', c.title,
    'duration_min', x.duration_min, 'negative_mark', x.negative_mark, 'starts_at', x.starts_at, 'ends_at', x.ends_at,
    'max_attempts', x.max_attempts,
    'questions', (select count(*) from public.questions q where q.exam_id = x.id),
    'used', (select count(*) from public.attempts a where a.exam_id = x.id and a.user_id = (select auth.uid()) and a.submitted_at is not null)
          + (select count(*) from public.written_submissions w where w.exam_id = x.id and w.user_id = (select auth.uid()))
  ) order by x.created_at desc), '[]'::jsonb)
  from public.exams x left join public.courses c on c.id = x.course_id
  where x.is_published and public.can_take(x.id);
$$;

create or replace function public.get_written(p_exam uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare x public.exams;
begin
  if not public.can_take(p_exam) then raise exception 'এই পরীক্ষায় আপনার প্রবেশাধিকার নেই'; end if;
  select * into x from public.exams where id = p_exam and kind = 'written';
  if not found then raise exception 'পরীক্ষা পাওয়া যায়নি'; end if;
  if x.starts_at is not null and now() < x.starts_at and not public.is_admin() then raise exception 'পরীক্ষা এখনো শুরু হয়নি'; end if;
  return jsonb_build_object('title', x.title, 'paper_text', x.paper_text, 'paper_url', x.paper_url, 'full_marks', x.full_marks,
    'ends_at', x.ends_at, 'open', x.ends_at is null or now() <= x.ends_at,
    'mine', (select jsonb_build_object('answer_text', w.answer_text, 'answer_url', w.answer_url, 'marks', w.marks, 'feedback', w.feedback, 'at', w.submitted_at)
             from public.written_submissions w where w.exam_id = p_exam and w.user_id = (select auth.uid())));
end; $$;

create or replace function public.submit_written(p_exam uuid, p_text text, p_url text)
returns void language plpgsql security definer set search_path = '' as $$
declare v jsonb := public.get_written(p_exam); n int;
begin
  if not (v->>'open')::boolean then raise exception 'জমা দেওয়ার সময় শেষ'; end if;
  if coalesce(trim(p_text), '') = '' and coalesce(trim(p_url), '') = '' then raise exception 'উত্তর লিখুন অথবা ফাইলের লিংক দিন'; end if;
  insert into public.written_submissions as w (exam_id, user_id, answer_text, answer_url)
  values (p_exam, (select auth.uid()), nullif(trim(p_text), ''), nullif(trim(p_url), ''))
  on conflict (exam_id, user_id) do update set answer_text = excluded.answer_text, answer_url = excluded.answer_url, submitted_at = now()
    where w.marks is null;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'খাতা দেখা হয়ে গেছে, আর বদলানো যাবে না'; end if;
end; $$;
revoke execute on function public.get_written(uuid), public.submit_written(uuid,text,text), public.list_exams() from public, anon;
grant execute on function public.get_written(uuid), public.submit_written(uuid,text,text), public.list_exams() to authenticated;

-- ফাইল আপলোড: সবাই লিংক দিয়ে পড়তে পারবে, আপলোড শুধু অ্যাডমিন
do $$
begin
  if to_regclass('storage.buckets') is null then return; end if;
  insert into storage.buckets (id, name, public) values ('files', 'files', true) on conflict (id) do nothing;
  execute 'drop policy if exists "files admin" on storage.objects';
  execute 'create policy "files admin" on storage.objects for all to authenticated using (bucket_id = ''files'' and public.is_admin()) with check (bucket_id = ''files'' and public.is_admin())';
end $$;
commit;
