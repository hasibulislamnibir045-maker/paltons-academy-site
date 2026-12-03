-- Supabase SQL Editor-এ পুরোটা পেস্ট করে Run দিন
alter table public.profiles add column if not exists email text;
update public.profiles p set email = u.email from auth.users u where u.id = p.id;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, phone, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'), new.phone, new.email);
  return new;
end; $$;

create table public.teachers (
  id uuid primary key default gen_random_uuid(),
  name text not null, qualification text, photo_url text,
  sort_order int not null default 0, is_active boolean not null default true,
  created_at timestamptz not null default now());

create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  student_name text not null, course_name text, text text,
  video_url text, is_published boolean not null default true,
  created_at timestamptz not null default now());

create table public.notices (
  id uuid primary key default gen_random_uuid(),
  title text not null, body text, is_published boolean not null default true,
  created_at timestamptz not null default now());

alter table public.teachers enable row level security;
alter table public.testimonials enable row level security;
alter table public.notices enable row level security;

grant select on public.teachers, public.testimonials, public.notices to anon, authenticated;
grant insert, update, delete on public.teachers, public.testimonials, public.notices to authenticated;

create policy "শিক্ষক দেখা" on public.teachers for select to anon, authenticated using (is_active or public.is_admin());
create policy "শিক্ষক অ্যাডমিন" on public.teachers for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "রিভিউ দেখা" on public.testimonials for select to anon, authenticated using (is_published or public.is_admin());
create policy "রিভিউ অ্যাডমিন" on public.testimonials for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "নোটিশ দেখা" on public.notices for select to anon, authenticated using (is_published or public.is_admin());
create policy "নোটিশ অ্যাডমিন" on public.notices for all to authenticated using (public.is_admin()) with check (public.is_admin());
