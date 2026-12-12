-- update-13.sql : পেমেন্ট যাচাই/অনুমোদনের সাথে সাথে টাকা "মোট আয়"-এ গোনা
-- Supabase → SQL Editor-এ চালান (update-10 এর পরে)।

-- কোর্স চালু (active) হওয়ার সময় amount ০ থাকলে কোর্সের মূল্য (ছাড় থাকলে ছাড়ের মূল্য) বসে যাবে
create or replace function public.fill_enrollment_amount() returns trigger
language plpgsql security definer set search_path = public as $$
declare fee numeric;
begin
  if new.status = 'active' and coalesce(new.amount, 0) = 0 and (tg_op = 'INSERT' or old.status is distinct from 'active') then
    select coalesce(nullif(c.discount_price, 0), c.price, 0) into fee from public.courses c where c.id = new.course_id;
    if coalesce(fee, 0) > 0 then new.amount := fee; end if;
  end if;
  return new;
end $$;

drop trigger if exists enrollments_fill_amount on public.enrollments;
create trigger enrollments_fill_amount before insert or update on public.enrollments
  for each row execute function public.fill_enrollment_amount();

-- আগের active ভর্তি যেগুলোর টাকা ০ দেখাচ্ছিল (TrxID আছে বা অ্যাডমিন অনুমোদন করেছেন) সেগুলো ঠিক করা
update public.enrollments e
   set amount = coalesce(nullif(c.discount_price, 0), c.price)
  from public.courses c
 where c.id = e.course_id and e.status = 'active' and coalesce(e.amount, 0) = 0
   and coalesce(c.price, 0) > 0 and (e.trx_id is not null or e.approved_at is not null);
