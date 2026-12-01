-- Run this if complaint submission reports "Bucket not found".
insert into storage.buckets (id, name, public)
values ('complaint-images', 'complaint-images', true)
on conflict (id) do update set public = true;
