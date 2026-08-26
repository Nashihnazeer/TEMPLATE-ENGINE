-- Creates a public media bucket for uploaded page images and videos.
insert into storage.buckets (id, name, public)
values ('fitnesscoachtemplate-media', 'fitnesscoachtemplate-media', true)
on conflict (id) do update set public = true;

create policy "fitnesscoachtemplate_media_public_read"
  on storage.objects for select to anon
  using (bucket_id = 'fitnesscoachtemplate-media');
create policy "fitnesscoachtemplate_media_anon_upload"
  on storage.objects for insert to anon
  with check (bucket_id = 'fitnesscoachtemplate-media');
create policy "fitnesscoachtemplate_media_anon_update"
  on storage.objects for update to anon
  using (bucket_id = 'fitnesscoachtemplate-media')
  with check (bucket_id = 'fitnesscoachtemplate-media');
create policy "fitnesscoachtemplate_media_anon_delete"
  on storage.objects for delete to anon
  using (bucket_id = 'fitnesscoachtemplate-media');
