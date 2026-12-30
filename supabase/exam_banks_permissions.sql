-- Bank of exam blanc subjects and model answers. Run after teacher_exam_submissions.sql.
-- Admin roles can deposit and download. Teachers can see metadata only for these two types.

alter table public.teacher_exam_submissions
  drop constraint if exists teacher_exam_submissions_document_type_check;
alter table public.teacher_exam_submissions
  add constraint teacher_exam_submissions_document_type_check
  check (document_type in ('epreuve','corrigee','examen_blanc','corrige_type'));

insert into public.role_permissions (school_id, role, kind, can_read, can_write)
select s.id, r.role, 'epreuves', true, (r.role <> 'enseignant')
from public.schools s
cross join (values ('enseignant'),('censeur'),('surveillant'),('fonde'),('comptable'),('secretaire')) as r(role)
on conflict (school_id, role, kind) do update set
  can_read = true,
  can_write = case when excluded.role = 'enseignant'
    then role_permissions.can_write else true end;

drop policy if exists teacher_exam_submissions_read on public.teacher_exam_submissions;
create policy teacher_exam_submissions_read on public.teacher_exam_submissions
for select to authenticated using (
  school_id = public.current_school_id()
  and public.current_app_role() <> 'parent'
  and public.role_can('epreuves', false)
  and (
    public.current_app_role() in ('admin','censeur','surveillant','fonde','comptable','secretaire')
    or (public.current_app_role() = 'enseignant' and
      (document_type in ('examen_blanc','corrige_type') or created_by = auth.uid()))
  )
);

drop policy if exists teacher_exam_submissions_insert on public.teacher_exam_submissions;
create policy teacher_exam_submissions_insert on public.teacher_exam_submissions
for insert to authenticated with check (
  school_id = public.current_school_id()
  and created_by = auth.uid()
  and public.role_can('epreuves', true)
  and exists (
    select 1 from public.school_records c
    where c.school_id = teacher_exam_submissions.school_id
      and c.kind = 'classes'
      and coalesce(c.data->>'nom','') = teacher_exam_submissions.class_name
  )
  and (
    (document_type in ('epreuve','corrigee')
      and public.current_app_role() = 'enseignant'
      and exists (
        select 1 from public.teacher_classes tc
        where tc.school_id = teacher_exam_submissions.school_id
          and tc.user_id = auth.uid()
          and tc.class_name = teacher_exam_submissions.class_name
      ))
    or (document_type in ('examen_blanc','corrige_type')
      and public.current_app_role() in ('admin','censeur','surveillant','fonde','comptable','secretaire'))
  )
);

drop policy if exists teacher_exam_submissions_delete on public.teacher_exam_submissions;
create policy teacher_exam_submissions_delete on public.teacher_exam_submissions
for delete to authenticated using (
  school_id = public.current_school_id()
  and public.role_can('epreuves', true)
  and (
    (public.current_app_role() in ('admin','censeur','surveillant','fonde','comptable','secretaire'))
    or (document_type in ('epreuve','corrigee')
      and public.current_app_role() = 'enseignant' and created_by = auth.uid())
  )
);

drop policy if exists school_exam_files_read on storage.objects;
create policy school_exam_files_read on storage.objects
for select to authenticated using (
  bucket_id = 'school-exams'
  and exists (
    select 1 from public.teacher_exam_submissions e
    where e.file_path = storage.objects.name
      and e.school_id = public.current_school_id()
      and public.role_can('epreuves', false)
      and (
        public.current_app_role() in ('admin','censeur','surveillant','fonde','comptable','secretaire')
        or (public.current_app_role() = 'enseignant'
          and e.document_type in ('epreuve','corrigee') and e.created_by = auth.uid())
      )
  )
);

drop policy if exists school_exam_files_insert on storage.objects;
create policy school_exam_files_insert on storage.objects
for insert to authenticated with check (
  bucket_id = 'school-exams'
  and exists (
    select 1 from public.teacher_exam_submissions e
    where e.file_path = storage.objects.name
      and e.school_id = public.current_school_id()
      and e.created_by = auth.uid()
      and public.role_can('epreuves', true)
      and (
        (e.document_type in ('epreuve','corrigee') and public.current_app_role() = 'enseignant'
          and exists (
            select 1 from public.teacher_classes tc
            where tc.school_id = e.school_id and tc.user_id = auth.uid() and tc.class_name = e.class_name
          ))
        or (e.document_type in ('examen_blanc','corrige_type')
          and public.current_app_role() in ('admin','censeur','surveillant','fonde','comptable','secretaire'))
      )
  )
);

drop policy if exists school_exam_files_delete on storage.objects;
create policy school_exam_files_delete on storage.objects
for delete to authenticated using (
  bucket_id = 'school-exams'
  and exists (
    select 1 from public.teacher_exam_submissions e
    where e.file_path = storage.objects.name
      and e.school_id = public.current_school_id()
      and public.role_can('epreuves', true)
      and (
        public.current_app_role() in ('admin','censeur','surveillant','fonde','comptable','secretaire')
        or (e.document_type in ('epreuve','corrigee')
          and public.current_app_role() = 'enseignant' and e.created_by = auth.uid())
      )
  )
);

