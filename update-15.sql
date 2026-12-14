-- update-15.sql : বইঘর v3 — রিভিউ, কুপন, এলাকাভিত্তিক ডেলিভারি, অর্ডার টাইমলাইন, প্রি-অর্ডার/নোটিফাই, স্যাম্পল পড়া
-- Supabase → SQL Editor-এ একবার চালান (update-8 ও update-10 এর পরে)। আবার চালালেও সমস্যা নেই।

-- ১) বইয়ের নতুন তথ্য ------------------------------------------------------
alter table public.books add column if not exists publisher    text;
alter table public.books add column if not exists language     text;
alter table public.books add column if not exists pages        int;
alter table public.books add column if not exists isbn         text;
alter table public.books add column if not exists sample_url   text;               -- "একটু পড়ে দেখুন" PDF/লিংক
alter table public.books add column if not exists preorder     boolean not null default false; -- প্রি-অর্ডার (স্টক ০ হলেও অর্ডার চলবে)
alter table public.books add column if not exists release_date date;

-- ২) অর্ডারের নতুন তথ্য ------------------------------------------------------
alter table public.book_orders add column if not exists area        text;           -- dhaka | outside
alter table public.book_orders add column if not exists coupon_code text;
alter table public.book_orders add column if not exists discount    numeric not null default 0;
alter table public.book_orders add column if not exists pay_method  text not null default 'cod';  -- cod | bkash | nagad
alter table public.book_orders add column if not exists trx_id      text;
alter table public.book_order_items add column if not exists preorder boolean not null default false;

do $$ begin
  alter table public.book_orders drop constraint if exists book_orders_status_check;
  alter table public.book_orders add constraint book_orders_status_check
    check (status in ('pending','confirmed','processing','shipped','delivered','cancelled','returned'));
exception when others then null; end $$;

-- ৩) অর্ডারের টাইমলাইন (কখন কোন অবস্থায় গেল) --------------------------------
create table if not exists public.book_order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.book_orders(id) on delete cascade,
  status text not null,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists book_order_events_o on public.book_order_events(order_id, created_at);
alter table public.book_order_events enable row level security;
drop policy if exists "boe own" on public.book_order_events;
create policy "boe own" on public.book_order_events for select to authenticated
  using (public.is_admin() or exists (select 1 from public.book_orders o where o.id = order_id and o.user_id = (select auth.uid())));
grant select on public.book_order_events to authenticated;

create or replace function public.log_order_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.book_order_events (order_id, status) values (new.id, new.status);
  end if;
  return new;
end $$;
drop trigger if exists book_orders_log_status on public.book_orders;
create trigger book_orders_log_status after insert or update of status on public.book_orders
  for each row execute function public.log_order_status();

-- পুরোনো অর্ডারের জন্য অন্তত একটি ঘটনা বসানো (একবারই)
insert into public.book_order_events (order_id, status, created_at)
select o.id, o.status, o.created_at from public.book_orders o
where not exists (select 1 from public.book_order_events e where e.order_id = o.id);

-- ৪) রিভিউ ও রেটিং -----------------------------------------------------------
create table if not exists public.book_reviews (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text,
  rating int not null check (rating between 1 and 5),
  body text,
  verified boolean not null default false,       -- বইটি কিনেছেন (ট্রিগার নিজে বসায়)
  is_approved boolean not null default true,     -- অ্যাডমিন লুকাতে পারবেন
  created_at timestamptz not null default now(),
  unique (book_id, user_id)
);
create index if not exists book_reviews_b on public.book_reviews(book_id, created_at desc);
alter table public.book_reviews enable row level security;
drop policy if exists "br read" on public.book_reviews;
create policy "br read" on public.book_reviews for select to anon, authenticated using (is_approved or user_id = (select auth.uid()) or public.is_admin());
drop policy if exists "br add" on public.book_reviews;
create policy "br add" on public.book_reviews for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "br edit" on public.book_reviews;
create policy "br edit" on public.book_reviews for update to authenticated using (user_id = (select auth.uid()) or public.is_admin()) with check (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists "br del" on public.book_reviews;
create policy "br del" on public.book_reviews for delete to authenticated using (user_id = (select auth.uid()) or public.is_admin());
grant select on public.book_reviews to anon, authenticated;
grant insert, update, delete on public.book_reviews to authenticated;

create or replace function public.review_prepare() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.body := left(coalesce(trim(new.body), ''), 1500);
  new.name := left(coalesce(nullif(trim(new.name), ''), (select p.full_name from public.profiles p where p.id = new.user_id), 'পাঠক'), 60);
  new.verified := exists (
    select 1 from public.book_orders o join public.book_order_items i on i.order_id = o.id
    where o.user_id = new.user_id and i.book_id = new.book_id and o.status <> 'cancelled');
  if not public.is_admin() then new.is_approved := true; end if;   -- সাধারণ ব্যবহারকারী নিজে লুকাতে/দেখাতে পারবে না
  return new;
end $$;
drop trigger if exists book_reviews_prepare on public.book_reviews;
create trigger book_reviews_prepare before insert or update on public.book_reviews
  for each row execute function public.review_prepare();

-- গড় রেটিং (শুধু অনুমোদিত রিভিউ)
create or replace view public.book_rating_stats with (security_invoker = true) as
  select book_id, round(avg(rating)::numeric, 1) as avg_rating, count(*)::int as review_count
  from public.book_reviews where is_approved group by book_id;
grant select on public.book_rating_stats to anon, authenticated;

-- ৫) কুপন -------------------------------------------------------------------
create table if not exists public.book_coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  kind text not null default 'percent' check (kind in ('percent','flat','freeship')),
  value numeric not null default 0,
  min_order numeric not null default 0,
  max_discount numeric,
  starts_at timestamptz,
  ends_at timestamptz,
  usage_limit int,
  used_count int not null default 0,
  is_active boolean not null default true,
  note text,
  created_at timestamptz not null default now()
);
create unique index if not exists book_coupons_code on public.book_coupons (upper(code));
alter table public.book_coupons enable row level security;
drop policy if exists "bcp admin" on public.book_coupons;
create policy "bcp admin" on public.book_coupons for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.book_coupons to authenticated;

-- ডেলিভারি চার্জ হিসাব (সার্ভারে; settings: book_delivery_dhaka, book_delivery_outside, book_delivery_charge, free_delivery_min)
create or replace function public.book_ship(p_area text, p_sub numeric) returns numeric
language plpgsql stable security definer set search_path = '' as $$
declare s text; base numeric := 60; ship numeric; fm numeric := 0;
begin
  select value into s from public.site_settings where key = 'book_delivery_charge';
  if s ~ '^[0-9]+$' then base := s::numeric; end if;
  ship := base;
  select value into s from public.site_settings where key = case when p_area = 'dhaka' then 'book_delivery_dhaka' else 'book_delivery_outside' end;
  if s ~ '^[0-9]+$' then ship := s::numeric; end if;
  select value into s from public.site_settings where key = 'free_delivery_min';
  if s ~ '^[0-9]+$' then fm := s::numeric; end if;
  if fm > 0 and p_sub >= fm then ship := 0; end if;
  return ship;
end $$;
grant execute on function public.book_ship(text, numeric) to anon, authenticated;

-- কুপন যাচাই: {ok, message, kind, discount, free_shipping}
create or replace function public.check_coupon(p_code text, p_subtotal numeric default 0)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare c public.book_coupons; d numeric := 0;
begin
  select * into c from public.book_coupons where upper(code) = upper(trim(coalesce(p_code, ''))) and is_active;
  if not found then return jsonb_build_object('ok', false, 'message', 'কুপন কোডটি সঠিক নয়'); end if;
  if c.starts_at is not null and now() < c.starts_at then return jsonb_build_object('ok', false, 'message', 'কুপনটি এখনো চালু হয়নি'); end if;
  if c.ends_at is not null and now() > c.ends_at then return jsonb_build_object('ok', false, 'message', 'কুপনের মেয়াদ শেষ'); end if;
  if c.usage_limit is not null and c.used_count >= c.usage_limit then return jsonb_build_object('ok', false, 'message', 'কুপনটি আর ব্যবহার করা যাবে না'); end if;
  if coalesce(p_subtotal, 0) < c.min_order then return jsonb_build_object('ok', false, 'message', 'এই কুপনের জন্য কমপক্ষে ৳' || c.min_order::bigint || ' এর বই কিনতে হবে'); end if;
  if c.kind = 'percent' then d := round(p_subtotal * c.value / 100); if c.max_discount is not null then d := least(d, c.max_discount); end if;
  elsif c.kind = 'flat' then d := least(c.value, p_subtotal); end if;
  return jsonb_build_object('ok', true, 'kind', c.kind, 'discount', d, 'free_shipping', c.kind = 'freeship', 'message', case c.kind when 'freeship' then 'ফ্রি ডেলিভারি কুপন প্রয়োগ হয়েছে' else '৳' || d::bigint || ' ছাড় প্রয়োগ হয়েছে' end);
end $$;
grant execute on function public.check_coupon(text, numeric) to anon, authenticated;

-- ৬) স্টকে এলে জানান ----------------------------------------------------------
create table if not exists public.book_notify (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  phone text not null,
  user_id uuid default auth.uid(),
  created_at timestamptz not null default now(),
  unique (book_id, phone)
);
alter table public.book_notify enable row level security;
drop policy if exists "bn add" on public.book_notify;
create policy "bn add" on public.book_notify for insert to anon, authenticated with check (phone ~ '^01[0-9]{9}$');
drop policy if exists "bn admin" on public.book_notify;
create policy "bn admin" on public.book_notify for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant insert on public.book_notify to anon, authenticated;
grant select, update, delete on public.book_notify to authenticated;

-- ৭) অর্ডার দেওয়া (পুরোনো ৫-প্যারামিটার কলও চলবে) -----------------------------
drop function if exists public.place_order(text, text, text, text, jsonb);
create or replace function public.place_order(
  p_name text, p_phone text, p_address text, p_note text, p_items jsonb,
  p_area text default null, p_coupon text default null, p_pay text default 'cod', p_trx text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare oid uuid; it jsonb; b public.books; q int; sub numeric := 0; ship numeric; area text; pay text; cp jsonb; disc numeric := 0; code text; fs boolean := false; pre boolean;
begin
  if coalesce(trim(p_name),'') = '' or coalesce(trim(p_phone),'') = '' or coalesce(trim(p_address),'') = '' then raise exception 'নাম, মোবাইল ও ঠিকানা দিন'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'কার্ট খালি'; end if;
  area := case when p_area = 'dhaka' then 'dhaka' else 'outside' end;
  pay := case when p_pay in ('bkash','nagad') then p_pay else 'cod' end;
  if pay <> 'cod' and coalesce(trim(p_trx),'') = '' then raise exception 'TrxID দিন'; end if;
  insert into public.book_orders (user_id, name, phone, address, note, delivery_charge, area, pay_method, trx_id)
    values ((select auth.uid()), trim(p_name), trim(p_phone), trim(p_address), p_note, 0, area, pay, nullif(trim(p_trx),'')) returning id into oid;
  for it in select * from jsonb_array_elements(p_items) loop
    q := greatest(1, least(50, coalesce((it->>'qty')::int, 1)));
    select * into b from public.books where id = (it->>'id')::uuid and is_published for update;
    if not found then raise exception 'বইটি পাওয়া যায়নি'; end if;
    pre := b.preorder and b.stock < q;
    if b.stock < q and not b.preorder then raise exception '"%" বইটির স্টক কম (আছে %টি)', b.title, b.stock; end if;
    update public.books set stock = greatest(0, stock - q) where id = b.id;
    insert into public.book_order_items (order_id, book_id, title, price, qty, preorder) values (oid, b.id, b.title, coalesce(b.discount_price, b.price), q, pre);
    sub := sub + coalesce(b.discount_price, b.price) * q;
  end loop;
  ship := public.book_ship(area, sub);
  if coalesce(trim(p_coupon),'') <> '' then
    cp := public.check_coupon(p_coupon, sub);
    if (cp->>'ok')::boolean then
      disc := coalesce((cp->>'discount')::numeric, 0); fs := coalesce((cp->>'free_shipping')::boolean, false); code := upper(trim(p_coupon));
      if fs then ship := 0; end if;
      update public.book_coupons set used_count = used_count + 1 where upper(book_coupons.code) = code;
    else raise exception '%', cp->>'message'; end if;
  end if;
  update public.book_orders set subtotal = sub, delivery_charge = ship, discount = disc, coupon_code = code, total = greatest(0, sub - disc) + ship where id = oid;
  return oid;
end $$;
grant execute on function public.place_order(text, text, text, text, jsonb, text, text, text, text) to anon, authenticated;

-- ৮) কাস্টমার নিজে অর্ডার বাতিল (শুধু pending থাকলে) ও অ্যাডমিন স্ট্যাটাস বদল — স্টক ঠিকভাবে ফেরত আসে
create or replace function public.restock_order(p_order uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.books b set stock = b.stock + i.qty
  from public.book_order_items i where i.order_id = p_order and i.book_id = b.id and not i.preorder;
end $$;
revoke all on function public.restock_order(uuid) from public, anon, authenticated;

create or replace function public.cancel_my_order(p_order uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare o public.book_orders;
begin
  select * into o from public.book_orders where id = p_order and user_id = (select auth.uid()) for update;
  if not found then raise exception 'অর্ডারটি পাওয়া যায়নি'; end if;
  if o.status <> 'pending' then raise exception 'অর্ডার নিশ্চিত হয়ে গেছে, এখন বাতিল করতে ফোন করুন'; end if;
  perform public.restock_order(o.id);
  update public.book_orders set status = 'cancelled' where id = o.id;
  insert into public.book_order_events (order_id, status, note) values (o.id, 'cancelled', 'গ্রাহক নিজে বাতিল করেছেন');
end $$;
grant execute on function public.cancel_my_order(uuid) to authenticated;

create or replace function public.admin_set_order_status(p_order uuid, p_status text, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare o public.book_orders;
begin
  if not public.is_admin() then raise exception 'অনুমতি নেই'; end if;
  select * into o from public.book_orders where id = p_order for update;
  if not found then raise exception 'অর্ডার নেই'; end if;
  if p_status = o.status then return; end if;
  if p_status in ('cancelled','returned') and o.status not in ('cancelled','returned') then perform public.restock_order(o.id); end if;
  update public.book_orders set status = p_status where id = o.id;
  if coalesce(trim(p_note),'') <> '' then update public.book_order_events set note = trim(p_note) where id = (select id from public.book_order_events where order_id = o.id order by created_at desc limit 1); end if;
end $$;
grant execute on function public.admin_set_order_status(uuid, text, text) to authenticated;

do $$ begin
  begin alter publication supabase_realtime add table public.book_orders; exception when others then null; end;
  begin alter publication supabase_realtime add table public.book_reviews; exception when others then null; end;
end $$;
