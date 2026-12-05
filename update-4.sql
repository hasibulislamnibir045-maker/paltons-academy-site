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
