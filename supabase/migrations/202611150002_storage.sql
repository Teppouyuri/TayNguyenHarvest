insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('product-images','product-images',true,5242880,array['image/jpeg','image/png','image/webp']),
 ('draft-images','draft-images',false,5242880,array['image/jpeg','image/png','image/webp']);
create policy approved_images_read on storage.objects for select using(bucket_id='product-images');
create policy approved_images_admin on storage.objects for all to authenticated using(bucket_id='product-images' and public.has_role('admin')) with check(bucket_id='product-images' and public.has_role('admin'));
create policy drafts_images_owner on storage.objects for all to authenticated using(bucket_id='draft-images' and (public.has_role('admin') or (public.has_role('farmer') and (storage.foldername(name))[1]=auth.uid()::text))) with check(bucket_id='draft-images' and (public.has_role('admin') or (public.has_role('farmer') and (storage.foldername(name))[1]=auth.uid()::text)));
