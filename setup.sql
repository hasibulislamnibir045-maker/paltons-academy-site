-- একটাই ফাইল: পুরোটা কপি করে Supabase → SQL Editor-এ পেস্ট করে Run দিন (update-1, update-2 আগে চালানো থাকতে হবে)। বারবার চালানো যায়।
-- Supabase → SQL Editor-এ পুরোটা পেস্ট করে Run দিন (update-1.sql ও update-2.sql আগে চালানো থাকতে হবে)
-- একাধিকবার চালালেও সমস্যা নেই। কোনো পুরোনো ডেটা মোছে না।
begin;

-- ১) প্রোফাইল ও কোর্সের বাড়তি ঘর
alter table public.profiles
  add column if not exists avatar_url text,
  add column if not exists address text,
  add column if not exists institution text,
  add column if not exists guardian_phone text;
alter table public.courses add column if not exists description text;

-- নিজের রোল নিজে বদলানো বন্ধ (SQL Editor থেকে বা অ্যাডমিন পারবেন)
create or replace function public.protect_role()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.role is distinct from old.role and (select auth.uid()) is not null and not public.is_admin() then
    raise exception 'রোল বদলানোর অনুমতি নেই';
  end if;
  return new;
end; $$;
drop trigger if exists protect_role on public.profiles;
create trigger protect_role before update on public.profiles for each row execute function public.protect_role();

create or replace function public.update_my_profile(p_name text, p_phone text, p_address text, p_institution text, p_guardian text, p_avatar text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'আগে লগইন করুন'; end if;
  if coalesce(trim(p_name), '') = '' then raise exception 'নাম দিন'; end if;
  update public.profiles set full_name = trim(p_name), phone = nullif(trim(p_phone), ''), address = nullif(trim(p_address), ''),
    institution = nullif(trim(p_institution), ''), guardian_phone = nullif(trim(p_guardian), ''), avatar_url = nullif(trim(p_avatar), '')
  where id = (select auth.uid());
end; $$;

-- ২) অ্যাডমিন যেন সব ম্যানেজ করতে পারেন
do $$
declare t text;
begin
  foreach t in array array['profiles','courses','wings','enrollments','admissions'] loop
    execute format('drop policy if exists "v3 admin all" on public.%I', t);
    execute format('create policy "v3 admin all" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;
drop policy if exists "v3 own profile" on public.profiles;
create policy "v3 own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
drop policy if exists "v3 own enrollments" on public.enrollments;
create policy "v3 own enrollments" on public.enrollments for select to authenticated using (user_id = (select auth.uid()));

-- ৩) সাইট সেটিংস
create table if not exists public.site_settings (key text primary key, value text, updated_at timestamptz not null default now());
alter table public.site_settings enable row level security;
grant select on public.site_settings to anon, authenticated;
grant insert, update on public.site_settings to authenticated;
drop policy if exists "settings read" on public.site_settings;
drop policy if exists "settings admin insert" on public.site_settings;
drop policy if exists "settings admin update" on public.site_settings;
create policy "settings read" on public.site_settings for select to anon, authenticated using (true);
create policy "settings admin insert" on public.site_settings for insert to authenticated with check (public.is_admin());
create policy "settings admin update" on public.site_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ৪) লেসন সম্পন্ন করার হিসাব
create table if not exists public.lesson_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  done_at timestamptz not null default now(),
  primary key (user_id, lesson_id));
alter table public.lesson_progress enable row level security;
grant select, insert, delete on public.lesson_progress to authenticated;
drop policy if exists "own progress" on public.lesson_progress;
create policy "own progress" on public.lesson_progress for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ৫) পরীক্ষা। প্রশ্ন ও সঠিক উত্তর শুধু অ্যাডমিন সরাসরি দেখতে পারেন
create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete cascade,  -- খালি = সবার জন্য ফ্রি
  title text not null,
  duration_min int not null default 20 check (duration_min between 1 and 300),
  negative_mark numeric(4,2) not null default 0 check (negative_mark between 0 and 1),
  pass_percent int not null default 40 check (pass_percent between 0 and 100),
  max_attempts int not null default 0,  -- ০ = যতবার ইচ্ছা
  starts_at timestamptz, ends_at timestamptz,
  is_published boolean not null default false,
  created_at timestamptz not null default now());
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  question text not null, options jsonb not null, answer int not null,
  explanation text, sort_order int not null default 0);
create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  paper jsonb not null,               -- পরীক্ষা শুরুর সময়ের প্রশ্নপত্র
  answers jsonb not null default '{}',
  started_at timestamptz not null default now(),
  deadline timestamptz not null,
  submitted_at timestamptz,
  correct int, wrong int, skipped int, score numeric(7,2), total int);
create unique index if not exists one_open_attempt on public.attempts (exam_id, user_id) where submitted_at is null;

do $$
declare t text;
begin
  foreach t in array array['exams','questions','attempts'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "v3 admin all" on public.%I', t);
    execute format('create policy "v3 admin all" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

create or replace function public.can_take(p_exam uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select (select auth.uid()) is not null and exists (
    select 1 from public.exams x where x.id = p_exam and
      (public.is_admin() or (x.is_published and (x.course_id is null or public.has_access(x.course_id)))));
$$;

create or replace function public.list_exams()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', x.id, 'title', x.title, 'course_id', x.course_id, 'course', c.title,
    'duration_min', x.duration_min, 'negative_mark', x.negative_mark, 'starts_at', x.starts_at, 'ends_at', x.ends_at,
    'max_attempts', x.max_attempts,
    'questions', (select count(*) from public.questions q where q.exam_id = x.id),
    'used', (select count(*) from public.attempts a where a.exam_id = x.id and a.user_id = (select auth.uid()) and a.submitted_at is not null)
  ) order by x.created_at desc), '[]'::jsonb)
  from public.exams x left join public.courses c on c.id = x.course_id
  where x.is_published and public.can_take(x.id);
$$;

-- সঠিক উত্তর ছাড়া প্রশ্নপত্র
create or replace function public.attempt_view(a public.attempts)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('attempt_id', a.id, 'answers', a.answers,
    'seconds_left', greatest(0, floor(extract(epoch from a.deadline - now())))::int,
    'title', x.title, 'negative_mark', x.negative_mark,
    'questions', (select jsonb_agg(jsonb_build_object('q', e->'q', 'o', e->'o') order by n)
                  from jsonb_array_elements(a.paper) with ordinality t(e, n)))
  from public.exams x where x.id = a.exam_id;
$$;

create or replace function public.grade_attempt(p_attempt uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare a public.attempts; neg numeric; c int; w int; n int;
begin
  select * into a from public.attempts where id = p_attempt and submitted_at is null for update;
  if not found then return; end if;
  select negative_mark into neg from public.exams where id = a.exam_id;
  select count(*) filter (where a.answers->>((i-1)::text) = e->>'a'),
         count(*) filter (where a.answers->>((i-1)::text) is not null and a.answers->>((i-1)::text) <> e->>'a'),
         count(*)
    into c, w, n from jsonb_array_elements(a.paper) with ordinality t(e, i);
  update public.attempts set submitted_at = least(now(), deadline), correct = c, wrong = w, skipped = n - c - w,
    total = n, score = c - w * neg where id = p_attempt;
end; $$;

create or replace function public.start_exam(p_exam uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); x public.exams; a public.attempts; paper jsonb;
begin
  if not public.can_take(p_exam) then raise exception 'এই পরীক্ষায় আপনার প্রবেশাধিকার নেই'; end if;
  select * into x from public.exams where id = p_exam;
  select * into a from public.attempts where exam_id = p_exam and user_id = uid and submitted_at is null;
  if found then
    if a.deadline > now() then return public.attempt_view(a); end if;
    perform public.grade_attempt(a.id);
    return jsonb_build_object('finished', a.id);
  end if;
  if x.starts_at is not null and now() < x.starts_at then raise exception 'পরীক্ষা এখনো শুরু হয়নি'; end if;
  if x.ends_at is not null and now() > x.ends_at then raise exception 'পরীক্ষার সময় শেষ হয়ে গেছে'; end if;
  if x.max_attempts > 0 and (select count(*) from public.attempts where exam_id = p_exam and user_id = uid) >= x.max_attempts
    then raise exception 'আর পরীক্ষা দেওয়ার সুযোগ নেই'; end if;
  select jsonb_agg(jsonb_build_object('q', question, 'o', options, 'a', answer, 'e', explanation) order by sort_order)
    into paper from public.questions where exam_id = p_exam;
  if paper is null then raise exception 'এই পরীক্ষায় এখনো প্রশ্ন যোগ হয়নি'; end if;
  insert into public.attempts (exam_id, user_id, paper, deadline)
  values (p_exam, uid, paper, least(now() + make_interval(mins => x.duration_min), coalesce(x.ends_at, 'infinity')))
  returning * into a;
  return public.attempt_view(a);
end; $$;

-- উত্তর সেভ; p_final = true হলে জমা। সময় শেষের ৩০ সেকেন্ড পরের উত্তর নেওয়া হয় না
create or replace function public.save_exam_answers(p_attempt uuid, p_answers jsonb, p_final boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.attempts set answers = coalesce(p_answers, '{}')
  where id = p_attempt and user_id = (select auth.uid()) and submitted_at is null and now() <= deadline + interval '30 seconds';
  if p_final and exists (select 1 from public.attempts where id = p_attempt and user_id = (select auth.uid()))
    then perform public.grade_attempt(p_attempt); end if;
end; $$;

create or replace function public.get_result(p_attempt uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare a public.attempts; x public.exams; show boolean;
begin
  select * into a from public.attempts where id = p_attempt and submitted_at is not null
    and (user_id = (select auth.uid()) or public.is_admin());
  if not found then raise exception 'ফলাফল পাওয়া যায়নি'; end if;
  select * into x from public.exams where id = a.exam_id;
  show := public.is_admin() or x.ends_at is null or now() > x.ends_at;  -- নির্ধারিত সময়ের পরীক্ষায় শেষ হওয়ার পর উত্তর দেখা যাবে
  return jsonb_build_object('exam_id', x.id, 'title', x.title, 'correct', a.correct, 'wrong', a.wrong, 'skipped', a.skipped,
    'score', a.score, 'total', a.total, 'passed', a.score >= a.total * x.pass_percent / 100.0,
    'answers', a.answers, 'paper', case when show then a.paper end);
end; $$;

create or replace function public.my_results()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'title', x.title, 'score', a.score, 'total', a.total,
    'passed', a.score >= a.total * x.pass_percent / 100.0, 'at', a.submitted_at) order by a.submitted_at desc), '[]'::jsonb)
  from public.attempts a join public.exams x on x.id = a.exam_id
  where a.user_id = (select auth.uid()) and a.submitted_at is not null;
$$;

-- মেধা তালিকা: প্রত্যেকের প্রথমবারের ফল
create or replace function public.leaderboard(p_exam uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(r) order by r.score desc, r.seconds), '[]'::jsonb) from (
    select * from (
      select distinct on (a.user_id) coalesce(p.full_name, 'শিক্ষার্থী') as name, a.score, a.total,
        extract(epoch from a.submitted_at - a.started_at)::int as seconds, a.user_id = (select auth.uid()) as me
      from public.attempts a join public.profiles p on p.id = a.user_id
      where a.exam_id = p_exam and a.submitted_at is not null and public.can_take(p_exam)
      order by a.user_id, a.started_at) f
    order by score desc, seconds limit 50) r;
$$;

-- অ্যাডমিন: পরীক্ষা ও সব প্রশ্ন একসাথে সেভ
create or replace function public.save_exam(p_id uuid, p_exam jsonb, p_questions jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid := coalesce(p_id, gen_random_uuid()); r public.exams;
begin
  if not public.is_admin() then raise exception 'অনুমতি নেই'; end if;
  r := jsonb_populate_record(null::public.exams, p_exam);
  insert into public.exams (id, course_id, title, duration_min, negative_mark, pass_percent, max_attempts, starts_at, ends_at, is_published)
  values (v, r.course_id, r.title, r.duration_min, r.negative_mark, r.pass_percent, r.max_attempts, r.starts_at, r.ends_at, r.is_published)
  on conflict (id) do update set course_id = excluded.course_id, title = excluded.title, duration_min = excluded.duration_min,
    negative_mark = excluded.negative_mark, pass_percent = excluded.pass_percent, max_attempts = excluded.max_attempts,
    starts_at = excluded.starts_at, ends_at = excluded.ends_at, is_published = excluded.is_published;
  delete from public.questions where exam_id = v;
  insert into public.questions (exam_id, question, options, answer, explanation, sort_order)
  select v, e->>'q', e->'o', (e->>'a')::int, e->>'e', n from jsonb_array_elements(p_questions) with ordinality t(e, n);
  return v;
end; $$;

-- অ্যাডমিন: আবেদন অনুমোদন; ইমেইল মিললে কোর্স সাথে সাথে চালু
create or replace function public.approve_admission(p_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare a public.admissions; uid uuid;
begin
  if not public.is_admin() then raise exception 'অনুমতি নেই'; end if;
  update public.admissions set status = 'approved' where id = p_id returning * into a;
  if a.course_id is null or a.email is null then return 'approved'; end if;
  select id into uid from public.profiles where lower(email) = lower(trim(a.email)) limit 1;
  if uid is null then return 'approved'; end if;
  insert into public.enrollments (user_id, course_id, status) values (uid, a.course_id, 'active')
  on conflict (user_id, course_id) do update set status = 'active';
  return 'enrolled';
end; $$;

-- ৬) কে কোন ফাংশন চালাতে পারবে
revoke execute on function public.grade_attempt(uuid), public.attempt_view(public.attempts) from public, anon, authenticated;
revoke execute on function public.update_my_profile(text,text,text,text,text,text), public.list_exams(), public.start_exam(uuid),
  public.save_exam_answers(uuid,jsonb,boolean), public.get_result(uuid), public.my_results(), public.leaderboard(uuid),
  public.save_exam(uuid,jsonb,jsonb), public.approve_admission(uuid), public.can_take(uuid) from public, anon;
grant execute on function public.update_my_profile(text,text,text,text,text,text), public.list_exams(), public.start_exam(uuid),
  public.save_exam_answers(uuid,jsonb,boolean), public.get_result(uuid), public.my_results(), public.leaderboard(uuid),
  public.save_exam(uuid,jsonb,jsonb), public.approve_admission(uuid), public.can_take(uuid) to authenticated;
commit;

-- ৭) নিজেকে অ্যাডমিন বানাতে (আগে সাইটে অ্যাকাউন্ট খুলুন), নিচের লাইনে ইমেইল বসিয়ে আলাদা করে চালান:
-- update public.profiles set role = 'admin' where email = 'apnar-email@gmail.com';
-- Supabase SQL Editor-এ চালান (update-3.sql আগে চালানো থাকতে হবে)। একাধিকবার চালানো যায়।
begin;
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  event_date date not null,
  event_time text,
  kind text not null default 'class',
  wing_id uuid references public.wings(id) on delete set null,  -- খালি = দুই উইং
  is_published boolean not null default true,
  created_at timestamptz not null default now());
alter table public.events enable row level security;
grant select on public.events to anon, authenticated;
grant insert, update, delete on public.events to authenticated;
drop policy if exists "events read" on public.events;
drop policy if exists "events admin" on public.events;
create policy "events read" on public.events for select to anon, authenticated using (is_published or public.is_admin());
create policy "events admin" on public.events for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- উইং-এর নাম সবাই দেখতে পারে
grant select on public.wings to anon, authenticated;

-- ক্যালেন্ডারে পরীক্ষার তারিখ: শুধু নাম ও সময় বের হয়, প্রশ্ন নয়
create or replace function public.exam_schedule()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'title', x.title, 'starts_at', x.starts_at, 'wing_id', c.wing_id) order by x.starts_at), '[]'::jsonb)
  from public.exams x left join public.courses c on c.id = x.course_id
  where x.is_published and x.starts_at is not null and x.starts_at > now() - interval '90 days'
    and (c.id is null or c.status = 'published');
$$;
grant execute on function public.exam_schedule() to anon, authenticated;
commit;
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
-- ধাপ ২: বিশ্ববিদ্যালয় উইং + স্টুডেন্টের নিজের ছবি আপলোডের অনুমতি (বারবার চালালেও সমস্যা নেই)
insert into public.wings (name, slug)
select 'University Wing', 'university' where not exists (select 1 from public.wings where name ilike 'Univ%' or slug = 'university');

do $$ begin
  if to_regclass('storage.buckets') is null then return; end if;
  insert into storage.buckets (id, name, public) values ('files', 'files', true) on conflict (id) do nothing;
  execute 'drop policy if exists "avatars own" on storage.objects';
  execute 'create policy "avatars own" on storage.objects for all to authenticated
    using (bucket_id = ''files'' and name like ''avatars/'' || auth.uid()::text || ''/%'')
    with check (bucket_id = ''files'' and name like ''avatars/'' || auth.uid()::text || ''/%'')';
end $$;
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
-- ধাপ ৪–৮: স্মার্ট রুটিন, প্রাইভেট ক্লাস লিংক, লাইভ আপডেট (Realtime), বই-এর দোকান।
-- আগের update-গুলো চালানো থাকতে হবে। একাধিকবার চালালেও সমস্যা নেই।

-- ১) রুটিনের বাড়তি তথ্য
alter table public.events add column if not exists end_time text;
alter table public.events add column if not exists teacher text;
alter table public.events add column if not exists subject text;
alter table public.events add column if not exists class_type text default 'live';
alter table public.events add column if not exists description text;

-- ২) প্রাইভেট ক্লাস/গ্রুপ লিংক: শুধু অ্যাডমিন ও ভর্তি থাকা শিক্ষার্থী দেখবে
create table if not exists public.event_links (
  event_id uuid primary key references public.events(id) on delete cascade,
  class_link text,
  group_link text);
alter table public.event_links enable row level security;
grant select on public.event_links to authenticated;
grant insert, update, delete on public.event_links to authenticated;
drop policy if exists "links read" on public.event_links;
drop policy if exists "links admin" on public.event_links;
create policy "links read" on public.event_links for select to authenticated using (
  public.is_admin() or exists (select 1 from public.events e where e.id = event_id and e.course_id is not null and public.has_access(e.course_id)));
create policy "links admin" on public.event_links for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ৩) লাইভ আপডেট (Realtime)
do $$
declare t text;
begin
  foreach t in array array['events','event_links','exams','enrollments','lessons','question_banks','courses'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when others then null;
    end;
  end loop;
end $$;

-- ৪) বই-এর দোকান
create table if not exists public.book_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now());
create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text,
  description text,
  details text,
  price numeric not null default 0,
  discount_price numeric,
  stock int not null default 0,
  cover_url text,
  gallery text,
  category_id uuid references public.book_categories(id) on delete set null,
  is_featured boolean not null default false,
  is_new boolean not null default false,
  is_best boolean not null default false,
  is_published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now());
create table if not exists public.book_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  phone text not null,
  address text not null,
  note text,
  subtotal numeric not null default 0,
  delivery_charge numeric not null default 0,
  total numeric not null default 0,
  status text not null default 'pending' check (status in ('pending','confirmed','processing','shipped','delivered','cancelled')),
  created_at timestamptz not null default now());
create table if not exists public.book_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.book_orders(id) on delete cascade,
  book_id uuid references public.books(id) on delete set null,
  title text not null,
  price numeric not null,
  qty int not null check (qty > 0));

alter table public.book_categories enable row level security;
alter table public.books enable row level security;
alter table public.book_orders enable row level security;
alter table public.book_order_items enable row level security;
grant select on public.book_categories, public.books to anon, authenticated;
grant insert, update, delete on public.book_categories, public.books, public.book_orders, public.book_order_items to authenticated;
grant select on public.book_orders, public.book_order_items to authenticated;
do $$
declare t text;
begin
  foreach t in array array['book_categories','books','book_orders','book_order_items'] loop
    execute format('drop policy if exists "bk admin" on public.%I', t);
    execute format('create policy "bk admin" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;
drop policy if exists "bk cat read" on public.book_categories;
create policy "bk cat read" on public.book_categories for select to anon, authenticated using (true);
drop policy if exists "bk read" on public.books;
create policy "bk read" on public.books for select to anon, authenticated using (is_published or public.is_admin());
drop policy if exists "bk own orders" on public.book_orders;
create policy "bk own orders" on public.book_orders for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "bk own items" on public.book_order_items;
create policy "bk own items" on public.book_order_items for select to authenticated using (exists (select 1 from public.book_orders o where o.id = order_id and o.user_id = (select auth.uid())));

-- অর্ডার দেওয়া: দাম সার্ভার থেকেই ধরা হয়, স্টক কমে। লগইন ছাড়াও অর্ডার করা যায়।
create or replace function public.place_order(p_name text, p_phone text, p_address text, p_note text, p_items jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare oid uuid; it jsonb; b public.books; q int; sub numeric := 0; ship numeric := 60; s text;
begin
  if coalesce(trim(p_name),'') = '' or coalesce(trim(p_phone),'') = '' or coalesce(trim(p_address),'') = '' then raise exception 'নাম, মোবাইল ও ঠিকানা দিন'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'কার্ট খালি'; end if;
  select value into s from public.site_settings where key = 'book_delivery_charge';
  if s ~ '^[0-9]+$' then ship := s::numeric; end if;
  insert into public.book_orders (user_id, name, phone, address, note, delivery_charge) values ((select auth.uid()), trim(p_name), trim(p_phone), trim(p_address), p_note, ship) returning id into oid;
  for it in select * from jsonb_array_elements(p_items) loop
    q := greatest(1, least(50, coalesce((it->>'qty')::int, 1)));
    select * into b from public.books where id = (it->>'id')::uuid and is_published for update;
    if not found then raise exception 'বইটি পাওয়া যায়নি'; end if;
    if b.stock < q then raise exception '"%" বইটির স্টক কম (আছে %টি)', b.title, b.stock; end if;
    update public.books set stock = stock - q where id = b.id;
    insert into public.book_order_items (order_id, book_id, title, price, qty) values (oid, b.id, b.title, coalesce(b.discount_price, b.price), q);
    sub := sub + coalesce(b.discount_price, b.price) * q;
  end loop;
  update public.book_orders set subtotal = sub, total = sub + ship where id = oid;
  return oid;
end $$;
grant execute on function public.place_order(text, text, text, text, jsonb) to anon, authenticated;
grant execute on function public.place_order(text, text, text, text, jsonb) to anon, authenticated;

-- ডিফল্ট বইয়ের ক্যাটাগরি (একবারই বসে)
insert into public.book_categories (name, sort_order)
select v.n, v.o from (values ('চাকরির প্রস্তুতি',1),('বিশ্ববিদ্যালয় ভর্তি',2),('নার্সিং',3),('একাডেমিক',4),('পল্টন স্যারের বই',5),('অন্যান্য বই',6)) as v(n,o)
where not exists (select 1 from public.book_categories);
