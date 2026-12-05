-- Supabase SQL Editor-এ পুরোটা পেস্ট করে Run দিন (update-1.sql আগে চালানো থাকতে হবে)

-- ১) enrollments: পেমেন্ট যাচাইয়ের ঘর
alter table public.enrollments drop constraint if exists enrollments_status_check;
alter table public.enrollments add constraint enrollments_status_check
  check (status in ('pending','active','rejected','expired','cancelled'));
alter table public.enrollments
  add column if not exists trx_id text,
  add column if not exists pay_phone text,
  add column if not exists amount numeric(10,2) not null default 0;
create unique index if not exists enroll_trx_unique on public.enrollments (trx_id)
  where trx_id is not null and status <> 'rejected';

-- ২) লেসন (ভিডিও/নোট)
create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null, video_url text, notes_url text,
  sort_order int not null default 0,
  is_preview boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now());
alter table public.lessons enable row level security;

-- ৩) কে কোন কোর্স দেখতে পারবে
create or replace function public.has_access(p_course uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_admin() or exists (
    select 1 from public.enrollments e
    where e.user_id = (select auth.uid()) and e.course_id = p_course and e.status = 'active');
$$;

grant select on public.lessons to anon, authenticated;
grant insert, update, delete on public.lessons to authenticated;
create policy "লেসন: ফ্রি প্রিভিউ বা ভর্তিকৃত" on public.lessons for select to anon, authenticated
  using ((is_active and (is_preview or public.has_access(course_id))) or public.is_admin());
create policy "লেসন অ্যাডমিন" on public.lessons for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ৪) কোর্স পেজের ডেটা: লক করা লেসনের ভিডিও লিংক কখনো বের হয় না
create or replace function public.get_course(p_course uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'access', public.has_access(p_course),
    'status', (select e.status from public.enrollments e
               where e.user_id = (select auth.uid()) and e.course_id = p_course limit 1),
    'lessons', coalesce((select jsonb_agg(jsonb_build_object(
        'id', l.id, 'title', l.title, 'is_preview', l.is_preview,
        'locked', not (l.is_preview or public.has_access(p_course)),
        'video_url', case when l.is_preview or public.has_access(p_course) then l.video_url end,
        'notes_url', case when l.is_preview or public.has_access(p_course) then l.notes_url end)
        order by l.sort_order, l.created_at)
      from public.lessons l where l.course_id = p_course and l.is_active), '[]'::jsonb));
$$;
grant execute on function public.get_course(uuid) to anon, authenticated;

-- ৫) ভর্তি: ফ্রি কোর্স সাথে সাথে চালু, পেইড কোর্স bKash TrxID দিয়ে অনুমোদনের অপেক্ষায়
create or replace function public.enroll_course(p_course uuid, p_trx text default null, p_phone text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  c record; fee numeric;
  trx text := upper(trim(coalesce(p_trx, '')));
  ph text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
begin
  if uid is null then raise exception 'আগে লগইন করুন'; end if;
  select * into c from public.courses where id = p_course and status = 'published';
  if not found then raise exception 'কোর্স পাওয়া যায়নি'; end if;
  if exists (select 1 from public.enrollments where user_id = uid and course_id = p_course and status = 'active')
    then raise exception 'আপনি আগেই এই কোর্সে ভর্তি আছেন'; end if;
  if exists (select 1 from public.enrollments where user_id = uid and course_id = p_course and status = 'pending')
    then raise exception 'আপনার পেমেন্ট যাচাই চলছে'; end if;
  fee := coalesce(c.discount_price, c.price, 0);
  if fee <= 0 then
    insert into public.enrollments (user_id, course_id, status, amount) values (uid, p_course, 'active', 0)
    on conflict (user_id, course_id) do update set status = 'active';
    return 'active';
  end if;
  if trx !~ '^[A-Z0-9]{6,20}$' then raise exception 'সঠিক TrxID দিন (ইংরেজি অক্ষর ও সংখ্যা)'; end if;
  if ph !~ '^01\d{9}$' then raise exception 'আপনার bKash নম্বর দিন (01XXXXXXXXX)'; end if;
  if exists (select 1 from public.enrollments where trx_id = trx and status <> 'rejected')
    then raise exception 'এই TrxID আগেই ব্যবহার করা হয়েছে'; end if;
  insert into public.enrollments (user_id, course_id, status, trx_id, pay_phone, amount)
  values (uid, p_course, 'pending', trx, ph, fee)
  on conflict (user_id, course_id) do update set status = 'pending', trx_id = trx, pay_phone = ph, amount = fee;
  return 'pending';
end; $$;
revoke execute on function public.enroll_course(uuid, text, text) from public, anon;
grant execute on function public.enroll_course(uuid, text, text) to authenticated;
