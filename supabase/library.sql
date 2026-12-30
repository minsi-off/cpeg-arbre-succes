-- Bibliothèque scolaire : livres privés accessibles aux enseignants et à l’administration.
create table if not exists public.library_books (
  id uuid primary key,
  school_id uuid not null references public.schools(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 180),
  author text not null default '',
  category text not null default '',
  description text not null default '',
  file_path text not null unique,
  file_name text not null,
  mime_type text not null check (mime_type in ('application/pdf','application/epub+zip','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
alter table public.library_books enable row level security;
grant select, insert, delete on public.library_books to authenticated;

drop policy if exists library_books_read_staff on public.library_books;
create policy library_books_read_staff on public.library_books for select to authenticated
using (school_id = public.current_school_id() and public.current_app_role() in ('admin','enseignant','censeur','fonde','comptable','secretaire'));

drop policy if exists library_books_insert_staff on public.library_books;
create policy library_books_insert_staff on public.library_books for insert to authenticated
with check (school_id = public.current_school_id() and created_by = auth.uid() and public.current_app_role() in ('admin','enseignant','censeur','fonde','comptable','secretaire'));

drop policy if exists library_books_delete_owner on public.library_books;
create policy library_books_delete_owner on public.library_books for delete to authenticated
using (school_id = public.current_school_id() and (public.current_app_role() = 'admin' or (public.current_app_role() = 'enseignant' and created_by = auth.uid())));

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('school-library','school-library',false,52428800,array['application/pdf','application/epub+zip','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do update set public=false,file_size_limit=52428800,allowed_mime_types=array['application/pdf','application/epub+zip','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

drop policy if exists library_files_read_staff on storage.objects;
create policy library_files_read_staff on storage.objects for select to authenticated
using (bucket_id='school-library' and exists (select 1 from public.library_books b where b.file_path=name and b.school_id=public.current_school_id() and public.current_app_role() in ('admin','enseignant','censeur','fonde','comptable','secretaire')));

drop policy if exists library_files_insert_owner on storage.objects;
create policy library_files_insert_owner on storage.objects for insert to authenticated
with check (bucket_id='school-library' and exists (select 1 from public.library_books b where b.file_path=name and b.school_id=public.current_school_id() and b.created_by=auth.uid() and public.current_app_role() in ('admin','enseignant','censeur','fonde','comptable','secretaire')));

drop policy if exists library_files_delete_owner on storage.objects;
create policy library_files_delete_owner on storage.objects for delete to authenticated
using (bucket_id='school-library' and exists (select 1 from public.library_books b where b.file_path=name and b.school_id=public.current_school_id() and (public.current_app_role()='admin' or (public.current_app_role()='enseignant' and b.created_by=auth.uid()))));
