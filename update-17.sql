-- update-17.sql : PDF ডাউনলোড সাবস্ক্রিপশন (অ্যাডমিন প্ল্যান/মূল্য ঠিক করবেন, অনুমোদন দিলে ওই অ্যাকাউন্ট PDF নামাতে পারবে)
-- Supabase → SQL Editor-এ একবার চালান (update-14 এর পরে)। বারবার চালালেও সমস্যা নেই।

create table if not exists public.pdf_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null, price numeric not null default 0, duration_days int not null default 30,
  note text, is_active boolean not null default true, sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.pdf_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  plan_id uuid references public.pdf_plans(id) on delete set null,
  plan_name text, amount numeric not null default 0,
  trx_id text, pay_phone text,
  status text not null default 'pending' check (status in ('pending','active','rejected','expired')),
  approved_at timestamptz, expires_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists pdf_subs_user on public.pdf_subscriptions (user_id, status);
create index if not exists pdf_subs_status on public.pdf_subscriptions (status, created_at desc);

alter table public.pdf_plans enable row level security;
alter table public.pdf_subscriptions enable row level security;

drop policy if exists "pdfp read" on public.pdf_plans;
create policy "pdfp read" on public.pdf_plans for select to anon, authenticated using (is_active or public.is_admin());
drop policy if exists "pdfp admin" on public.pdf_plans;
create policy "pdfp admin" on public.pdf_plans for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- সাবস্ক্রিপশন: নিজেরটা পড়া যাবে; তৈরি/অনুমোদন শুধু RPC দিয়ে; অ্যাডমিন সব পারবে
drop policy if exists "pdfs own" on public.pdf_subscriptions;
create policy "pdfs own" on public.pdf_subscriptions for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists "pdfs admin" on public.pdf_subscriptions;
create policy "pdfs admin" on public.pdf_subscriptions for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant select on public.pdf_plans to anon, authenticated;
grant all on public.pdf_plans to authenticated;
grant select on public.pdf_subscriptions to authenticated;
grant insert, update, delete on public.pdf_subscriptions to authenticated; -- RLS অনুযায়ী শুধু অ্যাডমিন

-- ১) শিক্ষার্থীর অনুরোধ
create or replace function public.request_pdf_subscription(p_plan uuid, p_trx text default null, p_phone text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  pl record;
  trx text := upper(trim(coalesce(p_trx, '')));
  ph text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
begin
  if uid is null then raise exception 'আগে লগইন করুন'; end if;
  select * into pl from public.pdf_plans where id = p_plan and is_active;
  if not found then raise exception 'প্ল্যানটি পাওয়া যায়নি'; end if;
  if exists (select 1 from public.pdf_subscriptions where user_id = uid and status = 'pending')
    then raise exception 'আপনার একটি অনুরোধ যাচাই চলছে'; end if;
  if pl.price > 0 then
    if trx !~ '^[A-Z0-9]{6,20}$' then raise exception 'সঠিক TrxID দিন (ইংরেজি অক্ষর ও সংখ্যা)'; end if;
    if ph !~ '^01\d{9}$' then raise exception 'আপনার bKash নম্বর দিন (01XXXXXXXXX)'; end if;
    if exists (select 1 from public.pdf_subscriptions where trx_id = trx and status <> 'rejected')
      then raise exception 'এই TrxID আগেই ব্যবহার হয়েছে'; end if;
  end if;
  insert into public.pdf_subscriptions (user_id, plan_id, plan_name, amount, trx_id, pay_phone, status)
  values (uid, pl.id, pl.name, pl.price, nullif(trx, ''), nullif(ph, ''), 'pending');
  return 'pending';
end; $$;
revoke execute on function public.request_pdf_subscription(uuid, text, text) from public, anon;
grant execute on function public.request_pdf_subscription(uuid, text, text) to authenticated;

-- ২) অ্যাডমিন অনুমোদন / বাতিল
create or replace function public.approve_pdf_subscription(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare s record; d int;
begin
  if not public.is_admin() then raise exception 'অনুমতি নেই'; end if;
  select * into s from public.pdf_subscriptions where id = p_id;
  if not found then raise exception 'অনুরোধ পাওয়া যায়নি'; end if;
  select coalesce(duration_days, 30) into d from public.pdf_plans where id = s.plan_id;
  d := coalesce(d, 30);
  -- আগের সক্রিয় মেয়াদ থাকলে তার পর থেকে যোগ হবে
  update public.pdf_subscriptions set status = 'active', approved_at = now(),
    expires_at = greatest(now(), coalesce((select max(expires_at) from public.pdf_subscriptions x where x.user_id = s.user_id and x.status = 'active' and x.id <> s.id), now())) + make_interval(days => d)
  where id = p_id;
end; $$;
create or replace function public.reject_pdf_subscription(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'অনুমতি নেই'; end if;
  update public.pdf_subscriptions set status = 'rejected' where id = p_id and status = 'pending';
end; $$;
revoke execute on function public.approve_pdf_subscription(uuid), public.reject_pdf_subscription(uuid) from public, anon;
grant execute on function public.approve_pdf_subscription(uuid), public.reject_pdf_subscription(uuid) to authenticated;

-- ৩) এই অ্যাকাউন্ট কি PDF নামাতে পারে? (অ্যাডমিন অথবা সক্রিয় ও মেয়াদ-বাকি সাবস্ক্রিপশন)
create or replace function public.can_download_pdf()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(public.is_admin(), false) or exists (
    select 1 from public.pdf_subscriptions
    where user_id = (select auth.uid()) and status = 'active' and (expires_at is null or expires_at > now()));
$$;
grant execute on function public.can_download_pdf() to anon, authenticated;

-- ৪) নিজের সাবস্ক্রিপশনের অবস্থা (মডালে দেখানোর জন্য)
create or replace function public.my_pdf_status()
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'allowed', public.can_download_pdf(),
    'expires_at', (select max(expires_at) from public.pdf_subscriptions where user_id = (select auth.uid()) and status = 'active' and (expires_at is null or expires_at > now())),
    'pending', exists (select 1 from public.pdf_subscriptions where user_id = (select auth.uid()) and status = 'pending'));
$$;
grant execute on function public.my_pdf_status() to authenticated;

do $$ begin
  begin alter publication supabase_realtime add table public.pdf_subscriptions; exception when others then null; end;
  begin alter publication supabase_realtime add table public.pdf_plans; exception when others then null; end;
end $$;

-- ঐচ্ছিক: পেমেন্ট নির্দেশনা site_settings-এ (key = pdf_pay_note) অ্যাডমিন "সেটিংস" পাতা বা নিচের মতো কুয়েরি দিয়ে বসাতে পারেন:
-- insert into public.site_settings(key, value) values ('pdf_pay_note', 'bKash Send Money করে TrxID দিন') on conflict (key) do update set value = excluded.value;
