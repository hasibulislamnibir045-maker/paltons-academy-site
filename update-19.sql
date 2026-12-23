-- update-19: অ্যাডমিন যেকোনো শিক্ষার্থীর পাসওয়ার্ড রিসেট করতে পারবে
-- Supabase → SQL Editor এ পুরোটা পেস্ট করে Run করুন (বারবার চালালেও সমস্যা নেই)।
-- service_role key কোডে রাখা হয়নি; কাজটা SECURITY DEFINER ফাংশনে হয় এবং শুধু অ্যাডমিন চালাতে পারে।

create extension if not exists pgcrypto with schema extensions;

create or replace function public.admin_set_password(target uuid, new_password text)
returns void
language plpgsql
security definer
set search_path = public, extensions, auth
as $$
begin
  if not public.is_admin() then
    raise exception 'শুধু অ্যাডমিন এটি করতে পারবেন';
  end if;
  if new_password is null or length(new_password) < 6 then
    raise exception 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে';
  end if;
  if exists (select 1 from public.profiles p where p.id = target and p.role in ('admin','super_admin')) then
    raise exception 'অ্যাডমিনের পাসওয়ার্ড এখান থেকে বদলানো যায় না (সেটিংস থেকে নিজেরটা বদলান)';
  end if;
  update auth.users
     set encrypted_password = extensions.crypt(new_password, extensions.gen_salt('bf')),
         email_confirmed_at = coalesce(email_confirmed_at, now()),
         updated_at = now()
   where id = target;
  if not found then
    raise exception 'ইউজার পাওয়া যায়নি';
  end if;
  -- পুরনো লগইন সেশন বন্ধ
  delete from auth.sessions where user_id = target;
end;
$$;

revoke all on function public.admin_set_password(uuid, text) from public, anon;
grant execute on function public.admin_set_password(uuid, text) to authenticated;
