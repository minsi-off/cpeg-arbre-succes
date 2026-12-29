-- Validation des sujets et corrigés déposés par les enseignants.
-- À exécuter une fois dans Supabase > SQL Editor.

alter table public.teacher_exam_submissions
  add column if not exists review_status text not null default 'pending';
alter table public.teacher_exam_submissions
  add column if not exists review_note text not null default '';
alter table public.teacher_exam_submissions
  add column if not exists reviewed_at timestamptz;
alter table public.teacher_exam_submissions
  add column if not exists reviewed_by uuid references auth.users(id) on delete set null;

alter table public.teacher_exam_submissions
  drop constraint if exists teacher_exam_submissions_review_status_check;
alter table public.teacher_exam_submissions
  add constraint teacher_exam_submissions_review_status_check
  check (review_status in ('pending', 'accepted', 'refused'));

-- La décision est écrite uniquement par l’administrateur du même établissement.
grant update (review_status, review_note, reviewed_at, reviewed_by)
  on public.teacher_exam_submissions to authenticated;

drop policy if exists teacher_exam_submissions_review_update on public.teacher_exam_submissions;
create policy teacher_exam_submissions_review_update on public.teacher_exam_submissions
for update to authenticated
using (
  school_id = public.current_school_id()
  and public.current_app_role() = 'admin'
)
with check (
  school_id = public.current_school_id()
  and public.current_app_role() = 'admin'
);

