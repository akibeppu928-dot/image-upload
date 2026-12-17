-- Supabase の SQL Editor に貼って実行する。画像の保存先(バケット)を作る。
-- 公開(public)にして、5MB未満・jpg/png/webpだけに、保存先の側でも制限する。
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('uploads', 'uploads', true, 5242879, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
