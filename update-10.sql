-- আপডেট ১০: কোর্স অ্যাক্সেস কঠোর (অ্যাডমিন অনুমোদন ছাড়া নয়), বিজ্ঞাপন ব্যানার, কোর্সের ক্যালেন্ডার সংযোগ, রিভিউ/সাফল্যের বাড়তি ঘর
-- আগের সব update চালানো থাকতে হবে। একাধিকবার চালালেও সমস্যা নেই। কোনো ডেটা মোছে না।
begin;

-- ১) অ্যাক্সেস: প্রতিটি কোর্স আলাদা। শুধু ওই কোর্সের "active" ভর্তি (বা অ্যাডমিন) দেখতে পারবে
create or replace function public.has_access(p_course uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_admin() or exists (
    select 1 from public.enrollments e
    where e.user_id = (select auth.uid()) and e.course_id = p_course and e.status = 'active');
$$;

-- ২) ভর্তি: ফ্রি বা পেইড, সব ভর্তিই আগে "pending"। অ্যাডমিন অনুমোদন করলে (active) তবেই ক্লাস খুলবে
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
    then raise exception 'আপনার ভর্তির আবেদন যাচাই চলছে'; end if;
  fee := coalesce(c.discount_price, c.price, 0);
  if fee <= 0 then
    -- ফ্রি কোর্সও অ্যাডমিন অনুমোদনের অপেক্ষায় থাকবে
    insert into public.enrollments (user_id, course_id, status, amount, trx_id, pay_phone)
    values (uid, p_course, 'pending', 0, null, null)
    on conflict (user_id, course_id) do update set status = 'pending', amount = 0, trx_id = null, pay_phone = null;
    return 'pending';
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

-- অনুমোদনের সময় নিজে নিজে লেখা থাকবে
alter table public.enrollments add column if not exists approved_at timestamptz;
create or replace function public.stamp_approval()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status = 'active' and (tg_op = 'INSERT' or old.status is distinct from 'active') then new.approved_at := now(); end if;
  return new;
end; $$;
drop trigger if exists stamp_approval on public.enrollments;
create trigger stamp_approval before insert or update on public.enrollments for each row execute function public.stamp_approval();

-- ৩) কোর্সের ক্যালেন্ডার: ক্লাস যোগ করলে রুটিনে নিজে যুক্ত হবে (ক্লাস মুছলে রুটিনের লাইনও যাবে)
alter table public.events add column if not exists lesson_id uuid references public.lessons(id) on delete cascade;
create index if not exists events_lesson_idx on public.events (lesson_id);
alter table public.lessons add column if not exists description text;

-- ৪) হোম ও বইঘরের বিজ্ঞাপন ব্যানার (অফার, নতুন বই, নতুন কোর্স, নোটিশ)
create table if not exists public.site_banners (
  id uuid primary key default gen_random_uuid(),
  placement text not null default 'home',          -- home | books
  kind text not null default 'offer',              -- offer | book | course | notice
  title text not null,
  subtitle text,
  badge text,                                      -- ছোট ট্যাগ, যেমন "নতুন" বা "৩০% ছাড়"
  button_text text,
  link_url text,
  image_url text,
  theme text not null default 'indigo',            -- indigo | orange | green | rose | violet | blue
  sort_order int not null default 0,
  is_published boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now());
alter table public.site_banners enable row level security;
grant select on public.site_banners to anon, authenticated;
grant insert, update, delete on public.site_banners to authenticated;
drop policy if exists "banners read" on public.site_banners;
drop policy if exists "banners admin" on public.site_banners;
create policy "banners read" on public.site_banners for select to anon, authenticated using (
  public.is_admin() or (is_published and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at >= now())));
create policy "banners admin" on public.site_banners for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ৫) রিভিউ ও সাফল্য: অ্যাডমিনের লেখার অনুমতি + বাড়তি ঘর
alter table public.testimonials add column if not exists rating int not null default 5, add column if not exists wing text;
alter table public.student_success add column if not exists badge text;      -- যেমন "মেধাক্রম ১২", "GPA 5.00"
grant select on public.testimonials, public.student_success to anon, authenticated;
grant insert, update, delete on public.testimonials, public.student_success to authenticated;
drop policy if exists "success admin" on public.student_success;
create policy "success admin" on public.student_success for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "read student_success" on public.student_success;
create policy "read student_success" on public.student_success for select to anon, authenticated using (is_published or public.is_admin());

-- ৬) লাইভ আপডেট
do $$
declare t text;
begin
  foreach t in array array['site_banners','student_success','testimonials','events','lessons','enrollments'] loop
    begin execute format('alter publication supabase_realtime add table public.%I', t);
    exception when others then null; end;
  end loop;
end $$;

commit;

-- ===== ঐচ্ছিক: আগে যাদের ফ্রি কোর্সে নিজে নিজে "active" হয়ে গেছে, তাদের দেখতে (চালাতে চাইলে # তুলে দিন) =====
-- select e.id, p.email, c.title, e.created_at from public.enrollments e
--   join public.profiles p on p.id = e.user_id join public.courses c on c.id = e.course_id
--  where e.status = 'active' and coalesce(e.amount, 0) = 0 and e.trx_id is null order by e.created_at desc;
-- ওপরের তালিকা ঠিক থাকলে (যাদের অনুমোদন দেননি) তাদের আবার "pending" করতে:
-- update public.enrollments set status = 'pending' where status = 'active' and coalesce(amount, 0) = 0 and trx_id is null and approved_at is null;
