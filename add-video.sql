-- Allows videos. Run once in Supabase > SQL Editor if you ran the old setup file.
update storage.buckets
set file_size_limit = 52428800,
    allowed_mime_types = array['image/jpeg','video/mp4','video/webm','video/quicktime']
where id = 'memories';
