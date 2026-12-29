function examReviewStatusLabel(status) {
  if (status === 'accepted') return 'Acceptée';
  if (status === 'refused') return 'Refusée';
  return 'À examiner';
}

async function openTeacherExamForReview(index) {
  const row = teacherExamRows[index];
  if (!row || !supabaseClient) return;
  const { data: signed, error } = await supabaseClient.storage.from('school-exams').createSignedUrl(row.file_path, 300);
  if (error || !signed?.signedUrl) {
    notify('Ouverture impossible : ' + (error?.message || 'lien temporaire indisponible'));
    return;
  }
  window.open(signed.signedUrl, '_blank', 'noopener,noreferrer');
}

async function setTeacherExamReview(index, status) {
  if (dbProfile?.role !== 'admin' || !['accepted', 'refused'].includes(status)) return;
  const row = teacherExamRows[index];
  if (!row) return;
  let note = '';
  if (status === 'refused') {
    note = window.prompt('Indique le motif du refus. Il sera visible par l’enseignant :', row.review_note || '') ?? null;
    if (note === null) return;
    note = note.trim();
    if (!note) {
      notify('Le motif est nécessaire pour refuser une épreuve.');
      return;
    }
  }
  const { error } = await supabaseClient.from('teacher_exam_submissions').update({
    review_status: status,
    review_note: note,
    reviewed_by: dbUser.id,
    reviewed_at: new Date().toISOString()
  }).eq('school_id', dbProfile.school_id).eq('id', row.id);
  if (error) {
    notify('Décision non enregistrée : ' + error.message);
    return;
  }
  notify(status === 'accepted' ? 'Épreuve acceptée.' : 'Épreuve refusée et motif transmis.');
  await loadTeacherExamList();
}

window.addEventListener('DOMContentLoaded', () => {
  const loadOriginal = window.loadTeacherExamList;
  if (typeof loadOriginal !== 'function') return;
  let migrationWarningShown = false;
  window.loadTeacherExamList = async function () {
    await loadOriginal.apply(this, arguments);
    if (!teacherExamRows?.length || !supabaseClient || !dbProfile) return;
    const ids = teacherExamRows.map(row => row.id).filter(Boolean);
    if (!ids.length) return;
    const { data: reviews, error } = await supabaseClient.from('teacher_exam_submissions')
      .select('id,review_status,review_note,reviewed_at')
      .eq('school_id', dbProfile.school_id).in('id', ids);
    if (error) {
      if (dbProfile.role === 'admin' && !migrationWarningShown) {
        migrationWarningShown = true;
        const list = document.getElementById('teacherExamList');
        if (list) {
          const warning = document.createElement('p');
          warning.className = 'empty';
          warning.textContent = 'Validation désactivée. Appliquez la migration SQL exam_review_migration.sql dans Supabase.';
          list.prepend(warning);
        }
      }
      return;
    }
    const byId = new Map((reviews || []).map(review => [review.id, review]));
    teacherExamRows = teacherExamRows.map(row => ({ ...row, ...(byId.get(row.id) || {}) }));
    const cards = [...document.querySelectorAll('#teacherExamList article')];
    cards.forEach((card, index) => {
      const row = teacherExamRows[index];
      if (!row) return;
      const status = row.review_status || 'pending';
      const heading = card.querySelector('div');
      if (heading) {
        const badge = document.createElement('span');
        badge.className = 'badge ' + (status === 'accepted' ? 'good' : status === 'refused' ? 'danger' : '');
        badge.textContent = examReviewStatusLabel(status);
        heading.append(badge);
      }
      const note = document.createElement('p');
      note.style.cssText = 'margin:4px 0 8px;color:var(--muted);font-size:12px';
      note.textContent = status === 'refused' && row.review_note
        ? 'Motif du refus : ' + row.review_note
        : status === 'accepted'
          ? 'Validée par l’administration.'
          : 'En attente de validation par l’administration.';
      const existingInfo = card.querySelector('p');
      if (existingInfo) existingInfo.after(note);
      const actions = document.createElement('div');
      actions.style.cssText = 'display:flex;gap:7px;flex-wrap:wrap;margin-top:8px';
      const openButton = document.createElement('button');
      openButton.type = 'button';
      openButton.className = 'btn secondary';
      openButton.textContent = 'Ouvrir pour analyser';
      openButton.addEventListener('click', () => openTeacherExamForReview(index));
      actions.append(openButton);
      if (dbProfile.role === 'admin') {
        const acceptButton = document.createElement('button');
        acceptButton.type = 'button';
        acceptButton.className = 'btn primary';
        acceptButton.textContent = 'Accepter';
        acceptButton.addEventListener('click', () => setTeacherExamReview(index, 'accepted'));
        const refuseButton = document.createElement('button');
        refuseButton.type = 'button';
        refuseButton.className = 'btn secondary';
        refuseButton.textContent = 'Refuser';
        refuseButton.addEventListener('click', () => setTeacherExamReview(index, 'refused'));
        actions.append(acceptButton, refuseButton);
      }
      card.append(actions);
    });
  };
});

