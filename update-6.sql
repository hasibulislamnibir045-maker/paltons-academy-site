-- ধাপ ২: বিশ্ববিদ্যালয় উইং + স্টুডেন্টের নিজের ছবি আপলোডের অনুমতি (বারবার চালালেও সমস্যা নেই)
insert into public.wings (name, slug)
select 'University Wing', 'university' where not exists (select 1 from public.wings where name ilike 'Univ%' or slug = 'university');

do $$ begin
  if to_regclass('storage.buckets') is null then return; end if;
  insert into storage.buckets (id, name, public) values ('files', 'files', true) on conflict (id) do nothing;
  execute 'drop policy if exists "avatars own" on storage.objects';
  execute 'create policy "avatars own" on storage.objects for all to authenticated
    using (bucket_id = ''files'' and name like ''avatars/'' || auth.uid()::text || ''/%'')
    with check (bucket_id = ''files'' and name like ''avatars/'' || auth.uid()::text || ''/%'')';
end $$;
