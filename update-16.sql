-- update-16.sql : শিক্ষার্থী সাফল্যে দ্বিতীয় ছবি (ফলাফল/সনদের ছবি)
alter table public.student_success add column if not exists result_photo_url text;
