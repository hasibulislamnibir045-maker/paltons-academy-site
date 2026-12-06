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

-- ডিফল্ট বইয়ের ক্যাটাগরি (একবারই বসে)
insert into public.book_categories (name, sort_order)
select v.n, v.o from (values ('চাকরির প্রস্তুতি',1),('বিশ্ববিদ্যালয় ভর্তি',2),('নার্সিং',3),('একাডেমিক',4),('পল্টন স্যারের বই',5),('অন্যান্য বই',6)) as v(n,o)
where not exists (select 1 from public.book_categories);
