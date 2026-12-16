-- update-18: লিখিত ব্যাচ (খাতা জমা, স্যারের নম্বর, ফলাফল)। update-17 এর পরে চালান।
begin;
alter table public.exams
  add column if not exists written_questions jsonb not null default '[]',
  add column if not exists answer_key_text text,
  add column if not exists answer_key_url text,
  add column if not exists show_merit boolean not null default true;
alter table public.written_submissions
  add column if not exists answers jsonb not null default '{}',
  add column if not exists answer_files jsonb not null default '[]',
  add column if not exists started_at timestamptz,
  add column if not exists status text not null default 'submitted',
  add column if not exists auto_submitted boolean not null default false,
  add column if not exists roll int,
  add column if not exists batch_name text,
  add column if not exists question_marks jsonb not null default '{}',
  add column if not exists checked_at timestamptz,
  add column if not exists time_taken_sec int;

-- ব্যক্তিগত বাকেট: শিক্ষার্থী নিজের ফোল্ডারে আপলোড করে, অ্যাডমিন সব দেখে
do $$
begin
  if to_regclass('storage.buckets') is null then return; end if;
  insert into storage.buckets (id, name, public) values ('written-answers', 'written-answers', false) on conflict (id) do nothing;
  execute 'drop policy if exists "wa own insert" on storage.objects';
  execute 'drop policy if exists "wa own read" on storage.objects';
  execute 'drop policy if exists "wa own delete" on storage.objects';
  execute 'drop policy if exists "wa admin" on storage.objects';
  execute 'create policy "wa own insert" on storage.objects for insert to authenticated with check (bucket_id = ''written-answers'' and (storage.foldername(name))[1] = (select auth.uid())::text)';
  execute 'create policy "wa own read" on storage.objects for select to authenticated using (bucket_id = ''written-answers'' and (storage.foldername(name))[1] = (select auth.uid())::text)';
  execute 'create policy "wa own delete" on storage.objects for delete to authenticated using (bucket_id = ''written-answers'' and (storage.foldername(name))[1] = (select auth.uid())::text)';
  execute 'create policy "wa admin" on storage.objects for all to authenticated using (bucket_id = ''written-answers'' and public.is_admin()) with check (bucket_id = ''written-answers'' and public.is_admin())';
end $$;

-- পরীক্ষার তথ্য + নিজের খাতা (উত্তরপত্র শুধু দেখা শেষ হলে)
create or replace function public.get_written(p_exam uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare x public.exams; w public.written_submissions; c text; dl timestamptz; nm text;
begin
  if not public.can_take(p_exam) then raise exception 'এই পরীক্ষায় আপনার প্রবেশাধিকার নেই'; end if;
  select * into x from public.exams where id = p_exam and kind = 'written';
  if not found then raise exception 'পরীক্ষা পাওয়া যায়নি'; end if;
  if x.starts_at is not null and now() < x.starts_at and not public.is_admin() then raise exception 'পরীক্ষা এখনো শুরু হয়নি'; end if;
  select * into w from public.written_submissions where exam_id = p_exam and user_id = (select auth.uid());
  select title into c from public.courses where id = x.course_id;
  select full_name into nm from public.profiles where id = (select auth.uid());
  dl := least(coalesce(x.ends_at, 'infinity'::timestamptz), case when w.started_at is not null then w.started_at + make_interval(mins => x.duration_min) else 'infinity'::timestamptz end);
  return jsonb_build_object('title', x.title, 'paper_text', x.paper_text, 'paper_url', x.paper_url, 'full_marks', x.full_marks,
    'ends_at', x.ends_at, 'duration_min', x.duration_min, 'server_now', now(), 'show_merit', x.show_merit,
    'open', (x.ends_at is null or now() <= x.ends_at) and (w.id is null or w.status <> 'checked'),
    'questions', x.written_questions, 'batch_name', c, 'student_name', nm,
    'deadline', case when dl = 'infinity' then null else dl end,
    'answer_key_text', case when w.status = 'checked' then x.answer_key_text end,
    'answer_key_url', case when w.status = 'checked' then x.answer_key_url end,
    'mine', case when w.id is null then null else jsonb_build_object('answer_text', w.answer_text, 'answer_url', w.answer_url,
      'answers', w.answers, 'files', w.answer_files, 'status', case when w.marks is not null then 'checked' else w.status end,
      'marks', w.marks, 'feedback', w.feedback, 'at', w.submitted_at, 'started_at', w.started_at, 'roll', w.roll,
      'question_marks', w.question_marks, 'auto', w.auto_submitted) end);
end; $$;

-- পরীক্ষা শুরু: টাইমার এখান থেকে চলে (সার্ভারের সময়)
create or replace function public.start_written(p_exam uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare x public.exams; n int; cname text;
begin
  if not public.can_take(p_exam) then raise exception 'এই পরীক্ষায় আপনার প্রবেশাধিকার নেই'; end if;
  select * into x from public.exams where id = p_exam and kind = 'written';
  if not found then raise exception 'পরীক্ষা পাওয়া যায়নি'; end if;
  if x.starts_at is not null and now() < x.starts_at then raise exception 'পরীক্ষা এখনো শুরু হয়নি'; end if;
  if x.ends_at is not null and now() > x.ends_at then raise exception 'পরীক্ষার সময় শেষ'; end if;
  select count(*) + 1 into n from public.written_submissions where exam_id = p_exam;
  select title into cname from public.courses where id = x.course_id;
  insert into public.written_submissions (exam_id, user_id, status, started_at, roll, batch_name)
  values (p_exam, (select auth.uid()), 'draft', now(), n, coalesce(cname, x.title))
  on conflict (exam_id, user_id) do update set started_at = coalesce(public.written_submissions.started_at, now());
  return public.get_written(p_exam);
end; $$;

-- খসড়া সেভ (অটো-সেভ)
create or replace function public.save_written_draft(p_exam uuid, p_answers jsonb, p_files jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.written_submissions set answers = coalesce(p_answers, '{}'), answer_files = coalesce(p_files, '[]')
  where exam_id = p_exam and user_id = (select auth.uid()) and status = 'draft' and marks is null;
end; $$;

-- চূড়ান্ত জমা (সময় শেষের পর ৯০ সেকেন্ড ছাড়)
create or replace function public.submit_written2(p_exam uuid, p_answers jsonb, p_files jsonb, p_auto boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v jsonb; n int; dl timestamptz; s timestamptz;
begin
  v := public.get_written(p_exam);
  select started_at into s from public.written_submissions where exam_id = p_exam and user_id = (select auth.uid());
  if s is null then raise exception 'আগে পরীক্ষা শুরু করুন'; end if;
  dl := nullif(v->>'deadline', '')::timestamptz;
  if dl is not null and now() > dl + interval '90 seconds' then raise exception 'জমা দেওয়ার সময় শেষ হয়ে গেছে'; end if;
  if coalesce(p_answers, '{}'::jsonb) = '{}'::jsonb and coalesce(jsonb_array_length(p_files), 0) = 0 then raise exception 'কিছু লিখুন অথবা খাতার ছবি দিন'; end if;
  update public.written_submissions set answers = coalesce(p_answers, '{}'), answer_files = coalesce(p_files, '[]'),
    status = 'submitted', submitted_at = now(), auto_submitted = coalesce(p_auto, false),
    time_taken_sec = extract(epoch from now() - started_at)::int
  where exam_id = p_exam and user_id = (select auth.uid()) and marks is null;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'খাতা দেখা হয়ে গেছে, আর বদলানো যাবে না'; end if;
  return public.get_written(p_exam);
end; $$;

-- ফলাফল: নম্বর, র‍্যাঙ্ক, মেধাতালিকা (স্যার চাইলে)
create or replace function public.written_result(p_exam uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me numeric; rk int; tot int; x public.exams;
begin
  if not public.can_take(p_exam) then raise exception 'প্রবেশাধিকার নেই'; end if;
  select * into x from public.exams where id = p_exam;
  select marks into me from public.written_submissions where exam_id = p_exam and user_id = (select auth.uid());
  if me is null then return null; end if;
  select count(*) filter (where marks > me) + 1, count(*) into rk, tot from public.written_submissions where exam_id = p_exam and marks is not null;
  return jsonb_build_object('marks', me, 'rank', rk, 'total', tot,
    'top', case when x.show_merit then (select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from (
        select coalesce(p.full_name, 'শিক্ষার্থী') as name, w.marks, w.user_id = (select auth.uid()) as me
        from public.written_submissions w join public.profiles p on p.id = w.user_id
        where w.exam_id = p_exam and w.marks is not null order by w.marks desc limit 10) t) else '[]'::jsonb end);
end; $$;

-- আগের সরল ফর্ম চালু থাকবে
create or replace function public.submit_written(p_exam uuid, p_text text, p_url text)
returns void language plpgsql security definer set search_path = '' as $$
declare v jsonb := public.get_written(p_exam); n int;
begin
  if not (v->>'open')::boolean then raise exception 'জমা দেওয়ার সময় শেষ'; end if;
  if coalesce(trim(p_text), '') = '' and coalesce(trim(p_url), '') = '' then raise exception 'উত্তর লিখুন অথবা ফাইলের লিংক দিন'; end if;
  insert into public.written_submissions as w (exam_id, user_id, answer_text, answer_url, status)
  values (p_exam, (select auth.uid()), nullif(trim(p_text), ''), nullif(trim(p_url), ''), 'submitted')
  on conflict (exam_id, user_id) do update set answer_text = excluded.answer_text, answer_url = excluded.answer_url, submitted_at = now(), status = 'submitted'
    where w.marks is null;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'খাতা দেখা হয়ে গেছে, আর বদলানো যাবে না'; end if;
end; $$;

-- অ্যাডমিন নম্বর দিলে স্বয়ংক্রিয়ভাবে checked
create or replace function public.written_mark_trg() returns trigger language plpgsql as $$
begin
  if new.marks is not null and (tg_op = 'INSERT' or old.marks is distinct from new.marks) then new.status := 'checked'; new.checked_at := now(); end if;
  return new;
end; $$;
drop trigger if exists written_mark on public.written_submissions;
create trigger written_mark before insert or update on public.written_submissions for each row execute function public.written_mark_trg();

revoke execute on function public.get_written(uuid), public.start_written(uuid), public.save_written_draft(uuid,jsonb,jsonb), public.submit_written2(uuid,jsonb,jsonb,boolean), public.written_result(uuid), public.submit_written(uuid,text,text) from public, anon;
grant execute on function public.get_written(uuid), public.start_written(uuid), public.save_written_draft(uuid,jsonb,jsonb), public.submit_written2(uuid,jsonb,jsonb,boolean), public.written_result(uuid), public.submit_written(uuid,text,text) to authenticated;
-- হোম/উইং পেজের জন্য: exams-এ category ও ends_at যোগ (আগের ফিল্ড ঠিক আছে)
create or replace function public.public_overview()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(c.id, jsonb_build_object(
    'total', c.total_classes,
    'done', (select count(*) from public.lessons l where l.course_id = c.id and l.is_active),
    'notes', (select count(*) from public.lessons l where l.course_id = c.id and l.is_active and l.notes_url is not null),
    'students', (select count(*) from public.enrollments e where e.course_id = c.id and e.status = 'active'),
    'exams', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'title', x.title, 'kind', x.kind, 'category', x.category, 'starts_at', x.starts_at, 'ends_at', x.ends_at) order by x.created_at desc)
                       from public.exams x where x.course_id = c.id and x.is_published), '[]'::jsonb),
    'routine', coalesce((select jsonb_agg(jsonb_build_object('title', v.title, 'date', v.event_date, 'time', v.event_time, 'kind', v.kind, 'status', v.status) order by v.event_date)
                         from public.events v where v.course_id = c.id and v.is_published), '[]'::jsonb)
  )), '{}'::jsonb)
  from public.courses c where c.status = 'published';
$$;
grant execute on function public.public_overview() to anon, authenticated;
commit;
