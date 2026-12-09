-- আপডেট ৯: রিভিউতে ছবি + নতুন "শিক্ষার্থীদের সাফল্য" সেকশন
-- ১) রিভিউ (testimonials) টেবিলে ছবির ঘর যোগ
alter table public.testimonials
  add column if not exists photo_url text;

-- ২) শিক্ষার্থীদের সাফল্য টেবিল (ছবি বা ভিডিও দুটোই রাখা যায়)
create table if not exists public.student_success (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  name text,
  course_title text,
  description text,
  wing text,                       -- university | job | nursing (খালি রাখলে সব)
  photo_url text,
  video_url text,                 -- ইউটিউব/ড্রাইভ লিংক
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.student_success enable row level security;

-- সবাই পড়তে পারবে, লেখা যাবে না (অ্যাডমিন service_role দিয়ে করবে)
drop policy if exists "read student_success" on public.student_success;
create policy "read student_success" on public.student_success
  for select to anon, authenticated using (true);

grant select on public.student_success to anon, authenticated;
