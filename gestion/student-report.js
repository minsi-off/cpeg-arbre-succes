function studentReportMatches(record, student) {
  if (student?.__id && record?.__student_id === student.__id) return true;
  const recordName = normHeader(record?.eleve || '');
  const studentName = normHeader(student?.nom || '');
  const recordClass = normHeader(record?.__class_name || record?.classe || '');
  const studentClass = normHeader(student?.__class_name || student?.classe || '');
  return !!recordName && recordName === studentName && (!recordClass || !studentClass || recordClass === studentClass);
}

function studentReportSection(title, rows, emptyText, columns, renderRow) {
  return `<section class="student-report-section"><h2>${esc(title)}</h2>${rows.length
    ? `<table><thead><tr>${columns.map(column => `<th>${esc(column)}</th>`).join('')}</tr></thead><tbody>${rows.map(renderRow).join('')}</tbody></table>`
    : `<p class="student-report-empty">${esc(emptyText)}</p>`}</section>`;
}

function studentReportMarkup(student) {
  const className = student.__class_name || student.classe || 'Classe non précisée';
  const attendance = data.presences.filter(row => studentReportMatches(row, student))
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  const absences = attendance.filter(row => row.statut === 'Absent');
  const late = attendance.filter(row => row.statut === 'Retard');
  const controls = (data.controle || []).filter(row => studentReportMatches(row, student))
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  const notes = data.notes.filter(row => studentReportMatches(row, student))
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  const supplyRecord = (data.fournitures || []).find(row => studentReportMatches(row, student));
  const supplyItems = className === 'Classe non précisée' ? [] : supplyTemplate(className);
  const checkedItems = supplyRecord?.items_checked || {};
  const checkedCount = supplyItems.filter(item => checkedItems[item.id]).length;
  const missingItems = supplyItems.filter(item => !checkedItems[item.id]);
  const dateLabel = value => value ? new Date(`${value}T12:00:00`).toLocaleDateString('fr-FR') : '—';
  const presenceRows = attendance.map(row => `<tr><td>${esc(dateLabel(row.date))}</td><td>${esc(row.statut || '—')}</td><td>${esc(row.statut === 'Absent' ? (row.motif_absence === 'Avec motif' ? (row.motif || 'Motif indiqué') : 'Sans motif') : row.statut === 'Retard' ? (row.arrivee || 'Heure non précisée') : '—')}</td></tr>`);
  const controlRows = controls.flatMap(row => {
    const subjects = new Set([...Object.keys(row.lecons_par_matiere || {}), ...Object.keys(row.exercices_par_matiere || {})]);
    if (!subjects.size) subjects.add('Contrôle');
    return [...subjects].map(subject => {
      const lesson = row.lecons_par_matiere?.[subject] ?? row.lecon_sue;
      const exercise = row.exercices_par_matiere?.[subject] ?? row.exercice_fait;
      return `<tr><td>${esc(dateLabel(row.date))}</td><td>${esc(subject)}</td><td>${lesson === undefined ? 'Non renseigné' : lesson ? 'Leçon sue' : 'Leçon non sue'}</td><td>${exercise === undefined ? 'Non renseigné' : exercise ? 'Exercice fait' : 'Exercice non fait'}</td></tr>`;
    });
  });
  const noteRows = notes.map(row => `<tr><td>${esc(dateLabel(row.date))}</td><td>${esc(row.periode || '—')}</td><td>${esc(row.matiere || '—')}</td><td>${esc(row.evaluation || '—')}</td><td>${esc(row.note || '—')} / 20</td></tr>`);
  const supplySummary = supplyItems.length
    ? `${checkedCount} article(s) contrôlé(s) sur ${supplyItems.length}`
    : 'Aucune liste de fournitures disponible pour cette classe.';
  const supplyContent = supplyItems.length
    ? `<p>${esc(supplySummary)}</p>${missingItems.length ? `<p><strong>Articles non cochés dans le suivi :</strong> ${esc(missingItems.map(item => `${item.subject} — ${item.label}`).join('; '))}</p>` : '<p>Tous les articles de la liste sont cochés.</p>'}`
    : `<p>${esc(supplySummary)}</p>`;
  return `<article class="student-report-paper">
    <header class="student-report-header"><div><h1>${esc(schoolName())}</h1><p>Discipline · Travail · Succès</p></div><div class="student-report-date">Édité le ${esc(new Date().toLocaleDateString('fr-FR'))}<br>Année scolaire ${esc(currentYear())}</div></header>
    <h2 class="student-report-title">BILAN DE SUIVI SCOLAIRE</h2>
    <section class="student-report-identity"><div><strong>Élève :</strong> ${esc(student.nom || 'Nom non renseigné')}</div><div><strong>Classe :</strong> ${esc(className)}</div><div><strong>Date de naissance :</strong> ${esc(student.date || student.date_naissance || 'Non renseignée')}</div><div><strong>Statut :</strong> ${esc(student.statut || '—')}</div></section>
    <p class="student-report-intro">Ce document récapitule les informations enregistrées dans l’application pour cet élève. Il présente les faits de suivi scolaire consignés, sans ajouter d’information qui n’a pas été saisie.</p>
    <section class="student-report-summary"><div><strong>${absences.length}</strong><span>absence(s)</span></div><div><strong>${late.length}</strong><span>retard(s)</span></div><div><strong>${controls.length}</strong><span>contrôle(s) enregistré(s)</span></div><div><strong>${notes.length}</strong><span>note(s) saisie(s)</span></div></section>
    ${studentReportSection('Présences, absences et retards', presenceRows, 'Aucun pointage enregistré pour cet élève.', ['Date', 'État', 'Motif / heure'], row => row)}
    ${studentReportSection('Contrôle des leçons et exercices', controlRows, 'Aucun contrôle enregistré pour cet élève.', ['Date', 'Matière', 'Leçon', 'Exercice'], row => row)}
    ${studentReportSection('Notes enregistrées', noteRows, 'Aucune note enregistrée pour cet élève.', ['Date', 'Période', 'Matière', 'Évaluation', 'Note'], row => row)}
    <section class="student-report-section"><h2>Livres et cahiers</h2>${supplyContent}</section>
    <section class="student-report-signatures"><div>Le responsable du suivi<br><span>Signature</span></div><div>Le parent / tuteur<br><span>Signature</span></div><div>La Direction<br><span>Signature et cachet</span></div></section>
    <footer class="student-report-footer">Document établi à partir des données disponibles dans l’application de gestion scolaire.</footer>
  </article>`;
}

function showAbsenceDetails(studentId, studentName, studentClass) {
  const student = data.eleves.find(row => (studentId && row.__id === studentId) ||
    (normHeader(row.nom) === normHeader(studentName) && normHeader(row.__class_name || row.classe) === normHeader(studentClass))) ||
    { __id: studentId, nom: studentName, classe: studentClass };
  document.getElementById('studentReportOverlay')?.remove();
  const overlay = document.createElement('div');
  overlay.id = 'studentReportOverlay';
  overlay.className = 'student-report-overlay';
  overlay.innerHTML = `<style>.student-report-overlay{position:fixed;inset:0;z-index:10000;overflow:auto;background:#eef1f5;padding:14px}.student-report-toolbar{position:sticky;top:0;z-index:1;display:flex;justify-content:flex-end;gap:9px;padding:10px;background:#fff;border:1px solid #dce2eb;border-radius:8px;margin:0 auto 12px;max-width:940px}.student-report-preview .student-report-paper{max-width:900px;margin:0 auto 20px;padding:28px;background:#fff;border:1px solid #dce2eb;color:#182433;font:14px Arial,sans-serif}.student-report-header{display:flex;justify-content:space-between;gap:20px;padding-bottom:14px;border-bottom:3px solid #164d93}.student-report-header h1{margin:0;color:#164d93;font-size:21px}.student-report-header p{margin:5px 0 0;color:#b67a06;font-weight:bold}.student-report-date{text-align:right;font-size:12px;line-height:1.6}.student-report-title{text-align:center;margin:20px 0;color:#164d93;font-size:20px}.student-report-identity{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:13px;background:#f2f6fc;border:1px solid #d7e2f3}.student-report-intro{line-height:1.5}.student-report-summary{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:16px 0}.student-report-summary div{text-align:center;background:#eef4ff;padding:10px;border-radius:7px}.student-report-summary strong,.student-report-summary span{display:block}.student-report-summary strong{font-size:22px;color:#164d93}.student-report-summary span{font-size:11px;margin-top:4px}.student-report-section{margin-top:17px}.student-report-section h2{font-size:14px;color:#164d93;border-bottom:1px solid #cbd8ea;padding-bottom:6px}.student-report-section table{width:100%;border-collapse:collapse;font-size:11px}.student-report-section th,.student-report-section td{border:1px solid #dce2eb;padding:6px;text-align:left;vertical-align:top}.student-report-section th{background:#f0f4fa}.student-report-empty{color:#687588;font-size:12px}.student-report-signatures{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:30px;text-align:center;font-weight:bold;font-size:12px}.student-report-signatures span{display:block;margin-top:35px;border-top:1px solid #7c8796;padding-top:5px;font-weight:normal}.student-report-footer{margin-top:18px;padding-top:8px;border-top:1px solid #dce2eb;font-size:10px;color:#687588}@media(max-width:640px){.student-report-preview .student-report-paper{padding:16px}.student-report-summary{grid-template-columns:1fr 1fr}.student-report-identity{grid-template-columns:1fr}}</style><div class="student-report-toolbar"><button class="btn secondary" type="button" onclick="document.getElementById('studentReportOverlay').remove()">Fermer</button><button class="btn primary" type="button" data-student-id="${esc(student.__id || '')}" data-student-name="${esc(student.nom || '')}" data-student-class="${esc(student.__class_name || student.classe || '')}" onclick="printStudentReport(this.dataset.studentId,this.dataset.studentName,this.dataset.studentClass)">Imprimer le bilan</button></div><div class="student-report-preview">${studentReportMarkup(student)}</div>`;
  document.body.append(overlay);
}

function printStudentReport(studentId, studentName, studentClass) {
  const student = data.eleves.find(row => (studentId && row.__id === studentId) ||
    (normHeader(row.nom) === normHeader(studentName) && normHeader(row.__class_name || row.classe) === normHeader(studentClass))) ||
    { __id: studentId, nom: studentName, classe: studentClass };
  const printWindow = window.open('', '_blank', 'width=980,height=760');
  if (!printWindow) {
    notify('Autorisez les fenêtres pop-up pour ouvrir l’aperçu imprimable.');
    return;
  }
  printWindow.document.open();
  printWindow.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bilan de suivi — ${esc(student.nom || 'Élève')}</title><style>
    *{box-sizing:border-box}body{margin:0;background:#eef1f5;color:#182433;font:14px Arial,sans-serif}.student-report-paper{max-width:900px;margin:24px auto;padding:28px;background:#fff;border:1px solid #dce2eb}.student-report-header{display:flex;justify-content:space-between;gap:20px;padding-bottom:14px;border-bottom:3px solid #164d93}.student-report-header h1{margin:0;color:#164d93;font-size:21px}.student-report-header p{margin:5px 0 0;color:#b67a06;font-weight:bold}.student-report-date{text-align:right;font-size:12px;line-height:1.6}.student-report-title{text-align:center;margin:20px 0;color:#164d93;font-size:20px}.student-report-identity{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:13px;background:#f2f6fc;border:1px solid #d7e2f3}.student-report-intro{line-height:1.5}.student-report-summary{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:16px 0}.student-report-summary div{text-align:center;background:#eef4ff;padding:10px;border-radius:7px}.student-report-summary strong,.student-report-summary span{display:block}.student-report-summary strong{font-size:22px;color:#164d93}.student-report-summary span{font-size:11px;margin-top:4px}.student-report-section{margin-top:17px;break-inside:avoid}.student-report-section h2{font-size:14px;color:#164d93;border-bottom:1px solid #cbd8ea;padding-bottom:6px}.student-report-section table{width:100%;border-collapse:collapse;font-size:11px}.student-report-section th,.student-report-section td{border:1px solid #dce2eb;padding:6px;text-align:left;vertical-align:top}.student-report-section th{background:#f0f4fa}.student-report-empty{color:#687588;font-size:12px}.student-report-signatures{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:30px;text-align:center;font-weight:bold;font-size:12px}.student-report-signatures span{display:block;margin-top:35px;border-top:1px solid #7c8796;padding-top:5px;font-weight:normal}.student-report-footer{margin-top:18px;padding-top:8px;border-top:1px solid #dce2eb;font-size:10px;color:#687588}.print-actions{position:sticky;top:0;display:flex;justify-content:center;gap:10px;padding:12px;background:#fff;border-bottom:1px solid #dce2eb}.print-actions button{padding:9px 14px;border:1px solid #b9c6d8;border-radius:6px;background:#fff;cursor:pointer;font-weight:bold}.print-actions button:first-child{color:#fff;background:#245dc9;border-color:#245dc9}@media print{body{background:#fff}.student-report-paper{border:0;margin:0 auto;padding:0;max-width:none}.print-actions{display:none!important}@page{size:A4;margin:14mm}}
  </style></head><body><div class="print-actions"><button onclick="window.print()">Imprimer / enregistrer en PDF</button><button onclick="window.close()">Fermer</button></div>${studentReportMarkup(student)}<script>window.addEventListener('load',()=>setTimeout(()=>window.print(),300));<\/script></body></html>`);
  printWindow.document.close();
}

function showStudentReportByIndex(index) {
  const student = data.eleves[Number(index)];
  if (student) showAbsenceDetails(student.__id, student.nom, student.__class_name || student.classe || '');
}

window.addEventListener('DOMContentLoaded', () => {
  const renderRowsOriginal = window.renderRows;
  if (typeof renderRowsOriginal !== 'function') return;
  window.renderRows = function (kind) {
    renderRowsOriginal.apply(this, arguments);
    if (kind !== 'eleves') return;
    document.querySelectorAll('#tbody tr').forEach(row => {
      const name = row.cells[0]?.querySelector('.person strong')?.textContent?.trim();
      const className = row.cells[1]?.textContent?.trim() || '';
      if (!name || !row.cells.length) return;
      const student = data.eleves.find(item => normHeader(item.nom) === normHeader(name) && normHeader(item.__class_name || item.classe) === normHeader(className));
      if (!student) return;
      const cell = row.cells[row.cells.length - 1];
      let actions = cell.querySelector('.actions');
      if (!actions) {
        actions = document.createElement('div');
        actions.className = 'actions';
        cell.append(actions);
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn secondary';
      button.style.cssText = 'padding:6px 8px;font-size:11px';
      button.title = 'Ouvrir le bilan imprimable';
      button.textContent = 'Bilan';
      button.addEventListener('click', () => showAbsenceDetails(student.__id, student.nom, student.__class_name || student.classe || ''));
      actions.prepend(button);
    });
  };
});

