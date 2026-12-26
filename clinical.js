(function () {
  const MC = (window.MC = window.MC || {});
  MC.Views = MC.Views || {};

  let selectedWeek = 28;
  let recordFilter = 'all';

  function buildVitalsSvg(history) {
    if (!history || !history.length) return '';
    const w = 520;
    const h = 160;
    const pad = 28;
    const minW = 50;
    const maxW = 75;
    const pts = history.map(function (pt, idx) {
      const x = pad + (idx * (w - pad * 2)) / Math.max(1, history.length - 1);
      const y = h - pad - ((pt.weight - minW) / (maxW - minW)) * (h - pad * 2);
      return { x: x.toFixed(1), y: y.toFixed(1), label: 'W' + pt.week + ': ' + pt.weight + 'kg' };
    });
    const polyline = pts.map(function (p) { return p.x + ',' + p.y; }).join(' ');
    const circles = pts.map(function (p) {
      return '<circle cx="' + p.x + '" cy="' + p.y + '" r="5" fill="#0f766e"><title>' + MC.esc(p.label) + '</title></circle>';
    }).join('');

    return (
      '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:auto;background:#f8fafc;border-radius:12px;border:1px solid #e2e8f0">' +
        '<line x1="' + pad + '" y1="' + (h - pad) + '" x2="' + (w - pad) + '" y2="' + (h - pad) + '" stroke="#cbd5e1" stroke-width="1.5"/>' +
        '<polyline fill="none" stroke="#0f766e" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" points="' + polyline + '"/>' +
        circles +
      '</svg>'
    );
  }

  MC.Views.renderPregnancy = function () {
    const user = MC.getCurrentUser();
    const st = MC.getState();
    if (!selectedWeek && user.pregnancyWeek) selectedWeek = user.pregnancyWeek;
    const tNum = selectedWeek <= 12 ? 1 : selectedWeek <= 27 ? 2 : 3;
    const sizeKey = tNum === 1 ? 'babySizeT1' : tNum === 2 ? 'babySizeT2' : 'babySizeT3';
    const mileKey = tNum === 1 ? 'milestoneT1' : tNum === 2 ? 'milestoneT2' : 'milestoneT3';
    const tipKey = tNum === 1 ? 'tipT1' : tNum === 2 ? 'tipT2' : 'tipT3';
    const dangers = MC.t('dangerSignsList');

    MC.setScreenSpeech(MC.t('pregnancyTitle') + '. ' + MC.t('weekBadge', { week: selectedWeek }) + '. ' + MC.t(mileKey) + ' ' + MC.t(tipKey));

    const dangerHtml = (Array.isArray(dangers) ? dangers : []).map(function (d, idx) {
      return (
        '<label class="switch-row" style="cursor:pointer">' +
          '<span>' + MC.esc(d) + '</span>' +
          '<input type="checkbox" class="switch-input" id="danger-chk-' + idx + '">' +
        '</label>'
      );
    }).join('');

    return (
      '<div class="stack">' +
        '<div class="page-header"><div><h1>' + MC.esc(MC.t('pregnancyTitle')) + '</h1><p>' + MC.esc(MC.t('pregnancySubtitle')) + '</p></div></div>' +
        '<section class="card">' +
          '<div class="row-between">' +
            '<div><span class="badge badge-teal">' + MC.esc(MC.t('trimesterLabel', { num: tNum })) + '</span>' +
            '<h2 class="card-title" style="margin-top:8px">' + MC.esc(MC.t('weekBadge', { week: selectedWeek })) + '</h2></div>' +
            (user.role === 'mother' ? '<button type="button" id="btn-set-my-week" class="btn btn-primary btn-sm">' + MC.esc(MC.t('btnUpdateMyWeek')) + '</button>' : '') +
          '</div>' +
          '<div class="field" style="margin-top:14px">' +
            '<label for="preg-week-range">' + MC.esc(MC.t('selectWeekLabel')) + ': <strong>' + selectedWeek + '</strong></label>' +
            '<input id="preg-week-range" type="range" min="1" max="40" value="' + selectedWeek + '" style="width:100%;accent-color:var(--primary)">' +
          '</div>' +
          '<div class="grid-3">' +
            '<div class="kpi-card"><div class="kpi-label">' + MC.esc(MC.t('babySizeLabel')) + '</div><div style="font-weight:700;margin-top:6px">' + MC.esc(MC.t(sizeKey)) + '</div></div>' +
            '<div class="kpi-card"><div class="kpi-label">' + MC.esc(MC.t('milestoneHeading')) + '</div><div style="margin-top:6px;font-size:0.94rem">' + MC.esc(MC.t(mileKey)) + '</div></div>' +
            '<div class="kpi-card"><div class="kpi-label">' + MC.esc(MC.t('motherTipHeading')) + '</div><div style="margin-top:6px;font-size:0.94rem">' + MC.esc(MC.t(tipKey)) + '</div></div>' +
          '</div>' +
        '</section>' +
        '<div class="grid-2">' +
          '<section class="card">' +
            '<h2 class="card-title">' + MC.esc(MC.t('vitalsTrendTitle')) + '</h2>' +
            '<div style="margin-top:12px">' + buildVitalsSvg(st.vitalsHistory) + '</div>' +
          '</section>' +
          '<section class="card">' +
            '<h2 class="card-title">' + MC.esc(MC.t('dangerChecklistTitle')) + '</h2>' +
            '<div class="stack" style="margin-top:12px">' + dangerHtml + '</div>' +
          '</section>' +
        '</div>' +
      '</div>'
    );
  };

  MC.Views.renderVaccination = function () {
    const st = MC.getState();
    const doneCount = st.vaccinations.filter(function (v) { return v.status === 'completed'; }).length;
    const nextVac = st.vaccinations.find(function (v) { return v.status !== 'completed'; });
    MC.setScreenSpeech(MC.t('vaccinationTitle') + '. ' + MC.t('vacCompletedCount', { done: doneCount, total: st.vaccinations.length }) + (nextVac ? '. ' + MC.pick(nextVac.name) : ''));

    const rowsHtml = st.vaccinations.map(function (v) {
      const badgeCls = v.status === 'completed' ? 'badge-green' : v.status === 'upcoming' ? 'badge-amber' : 'badge-blue';
      const statusTxt = v.status === 'completed' ? MC.t('statusCompleted') : v.status === 'upcoming' ? MC.t('statusUpcoming') : MC.t('statusScheduled');
      return (
        '<div class="list-item">' +
          '<div>' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
              '<span class="badge badge-teal">' + MC.esc(MC.pick(v.ageGroup)) + '</span>' +
              '<strong>' + MC.esc(MC.pick(v.name)) + '</strong>' +
            '</div>' +
            '<div style="color:var(--text-muted);font-size:0.9rem;margin-top:4px">' +
              MC.esc(v.status === 'completed' ? MC.t('vacCompletedOn') + ': ' + v.completedDate : MC.t('vacDueDate') + ': ' + v.dueDate) +
              ' • ' + MC.esc(MC.pick(v.notes)) +
            '</div>' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:10px">' +
            '<span class="badge ' + badgeCls + '">' + MC.esc(statusTxt) + '</span>' +
            (v.status !== 'completed' ? '<button type="button" class="btn btn-primary btn-sm" data-complete-vac="' + v.id + '">' + MC.esc(MC.t('btnMarkDone')) + '</button>' : '') +
          '</div>' +
        '</div>'
      );
    }).join('');

    return (
      '<div class="stack">' +
        '<div class="page-header">' +
          '<div><h1>' + MC.esc(MC.t('vaccinationTitle')) + '</h1><p>' + MC.esc(MC.t('vaccinationSubtitle')) + '</p></div>' +
          '<button type="button" id="btn-speak-vac" class="btn btn-soft">' + MC.icon('volume') + '<span>' + MC.esc(MC.t('btnSpeakSchedule')) + '</span></button>' +
        '</div>' +
        '<div class="card">' +
          '<div class="row-between" style="margin-bottom:14px">' +
            '<strong>' + MC.esc(MC.t('vacCompletedCount', { done: doneCount, total: st.vaccinations.length })) + '</strong>' +
            '<span class="badge badge-teal">' + Math.round((doneCount / st.vaccinations.length) * 100) + '%</span>' +
          '</div>' +
          '<div class="stack">' + rowsHtml + '</div>' +
        '</div>' +
      '</div>'
    );
  };

  MC.Views.renderAppointments = function () {
    const st = MC.getState();
    MC.setScreenSpeech(MC.t('appointmentsTitle'));

    const listHtml = st.appointments.length
      ? st.appointments.map(function (a) {
          return (
            '<div class="list-item">' +
              '<div>' +
                '<div style="font-weight:700">' + MC.esc(MC.pick(a.type)) + '</div>' +
                '<div style="color:var(--text-muted);font-size:0.9rem">' +
                  MC.esc(MC.pick(a.patientName)) + ' • ' + MC.esc(MC.pick(a.doctorName)) + ' • ' + MC.esc(MC.pick(a.clinic)) + ' • ' + MC.esc(a.date) + ' ' + MC.esc(a.slot) +
                '</div>' +
              '</div>' +
              '<div style="display:flex;align-items:center;gap:8px">' +
                '<span class="badge ' + (a.status === 'urgent' ? 'badge-red' : 'badge-green') + '">' +
                  MC.esc(a.status === 'urgent' ? MC.t('statusUrgent') : MC.t('statusConfirmed')) +
                '</span>' +
                '<button type="button" class="btn btn-secondary btn-sm" data-cancel-appt="' + a.id + '">' + MC.esc(MC.t('btnCancelAppt')) + '</button>' +
              '</div>' +
            '</div>'
          );
        }).join('')
      : '<p style="color:var(--text-muted)">' + MC.esc(MC.t('noData')) + '</p>';

    const staffUsers = st.users.filter(function (u) { return u.role === 'doctor' || u.role === 'nurse'; });
    const doctorOptionsHtml = staffUsers.length
      ? staffUsers.map(function (s) {
          const enName = s.name && s.name.en ? s.name.en : MC.pick(s.name);
          const knName = s.name && s.name.kn ? s.name.kn : MC.pick(s.name);
          return '<option value="' + MC.esc(enName + '|' + knName) + '">' + MC.esc(MC.pick(s.name)) + ' (' + MC.esc(MC.roleLabel(s.role)) + ')</option>';
        }).join('')
      : '<option value="Duty Doctor|ಕರ್ತವ್ಯ ವೈದ್ಯರು">' + MC.esc(MC.pick({ en: 'Duty Doctor', kn: 'ಕರ್ತವ್ಯ ವೈದ್ಯರು' })) + '</option>';

    return (
      '<div class="stack">' +
        '<div class="page-header"><div><h1>' + MC.esc(MC.t('appointmentsTitle')) + '</h1><p>' + MC.esc(MC.t('appointmentsSubtitle')) + '</p></div></div>' +
        '<div class="grid-2">' +
          '<section class="card">' +
            '<h2 class="card-title">' + MC.esc(MC.t('bookApptHeading')) + '</h2>' +
            '<form id="form-book-appt" style="margin-top:12px">' +
              '<div class="field"><label for="ap-doctor">' + MC.esc(MC.t('labelDoctor')) + '</label>' +
                '<select id="ap-doctor" class="select">' + doctorOptionsHtml + '</select>' +
              '</div>' +
              '<div class="field"><label for="ap-clinic">' + MC.esc(MC.t('labelClinic')) + '</label>' +
                '<select id="ap-clinic" class="select">' +
                  '<option value="Ramanagara PHC|ರಾಮನಗರ ಪ್ರಾಥಮಿಕ ಆರೋಗ್ಯ ಕೇಂದ್ರ">' + MC.esc(MC.pick({ en: 'Ramanagara PHC', kn: 'ರಾಮನಗರ ಪ್ರಾಥಮಿಕ ಆರೋಗ್ಯ ಕೇಂದ್ರ' })) + '</option>' +
                  '<option value="Ramanagara District Hospital|ರಾಮನಗರ ಜಿಲ್ಲಾ ಆಸ್ಪತ್ರೆ">' + MC.esc(MC.pick({ en: 'Ramanagara District Hospital', kn: 'ರಾಮನಗರ ಜಿಲ್ಲಾ ಆಸ್ಪತ್ರೆ' })) + '</option>' +
                '</select>' +
              '</div>' +
              '<div class="field"><label for="ap-type">' + MC.esc(MC.t('labelVisitType')) + '</label><input id="ap-type" class="input" type="text" value="' + MC.esc(MC.pick({ en: 'Routine ANC Checkup', kn: 'ನಿಯಮಿತ ಗರ್ಭಿಣಿ ತಪಾಸಣೆ' })) + '"></div>' +
              '<div class="grid-2">' +
                '<div class="field"><label for="ap-date">' + MC.esc(MC.t('labelDate')) + '</label><input id="ap-date" class="input" type="date" value="2026-12-29"></div>' +
                '<div class="field"><label for="ap-slot">' + MC.esc(MC.t('labelTimeSlot')) + '</label><select id="ap-slot" class="select"><option value="09:30">09:30</option><option value="10:30">10:30</option><option value="11:30">11:30</option><option value="15:00">15:00</option></select></div>' +
              '</div>' +
              '<button type="submit" class="btn btn-primary" style="width:100%">' + MC.esc(MC.t('btnBookAppt')) + '</button>' +
            '</form>' +
          '</section>' +
          '<section class="card">' +
            '<h2 class="card-title">' + MC.esc(MC.t('upcomingApptsHeading')) + '</h2>' +
            '<div class="stack" style="margin-top:12px">' + listHtml + '</div>' +
          '</section>' +
        '</div>' +
      '</div>'
    );
  };

  MC.Views.renderQueue = function () {
    const st = MC.getState();
    const user = MC.getCurrentUser();
    const serving = st.queue.find(function (q) { return q.status === 'serving'; });
    const waiting = st.queue.filter(function (q) { return q.status === 'waiting'; });
    const estMins = waiting.length * 10;

    MC.setScreenSpeech(MC.t('queueTitle') + '. ' + (serving ? MC.t('nowServingTitle') + ': ' + serving.token : ''));

    const listHtml = waiting.length
      ? waiting.map(function (q) {
          return (
            '<div class="list-item">' +
              '<div>' +
                '<div style="display:flex;align-items:center;gap:8px">' +
                  '<strong style="font-size:1.1rem;color:var(--primary)">' + MC.esc(q.token) + '</strong>' +
                  '<span>' + MC.esc(MC.pick(q.patientName)) + '</span>' +
                '</div>' +
                '<div style="color:var(--text-muted);font-size:0.9rem">' + MC.esc(MC.pick(q.reason)) + ' • ' + MC.esc(q.time) + '</div>' +
              '</div>' +
              '<span class="badge ' + (q.priority === 'urgent' ? 'badge-red' : 'badge-amber') + '">' +
                MC.esc(q.priority === 'urgent' ? MC.t('statusUrgent') : MC.t('statusWaiting')) +
              '</span>' +
            '</div>'
          );
        }).join('')
      : '<p style="color:var(--text-muted)">' + MC.esc(MC.t('noWaitingPatients')) + '</p>';

    return (
      '<div class="stack">' +
        '<div class="page-header"><div><h1>' + MC.esc(MC.t('queueTitle')) + '</h1><p>' + MC.esc(MC.t('queueSubtitle')) + '</p></div></div>' +
        '<section class="queue-hero">' +
          '<div>' +
            '<div style="font-size:0.9rem;color:#94a3b8">' + MC.esc(MC.t('nowServingTitle')) + '</div>' +
            '<div class="queue-token-big">' + MC.esc(serving ? serving.token : '—') + '</div>' +
            '<div style="color:#e2e8f0;margin-top:4px">' + MC.esc(serving ? MC.pick(serving.patientName) + ' — ' + MC.pick(serving.reason) : MC.t('noWaitingPatients')) + '</div>' +
          '</div>' +
          '<div style="display:flex;gap:24px">' +
            '<div><div style="font-size:1.8rem;font-weight:800">' + waiting.length + '</div><div style="font-size:0.86rem;color:#94a3b8">' + MC.esc(MC.t('waitingCountLabel')) + '</div></div>' +
            '<div><div style="font-size:1.8rem;font-weight:800">' + estMins + ' ' + MC.esc(MC.t('minutesUnit')) + '</div><div style="font-size:0.86rem;color:#94a3b8">' + MC.esc(MC.t('estWaitLabel')) + '</div></div>' +
          '</div>' +
        '</section>' +
        '<div style="display:flex;gap:12px;flex-wrap:wrap">' +
          '<button type="button" id="btn-take-token" class="btn btn-primary">' + MC.esc(MC.t('btnTakeToken')) + '</button>' +
          '<button type="button" id="btn-take-urgent" class="btn btn-danger">' + MC.esc(MC.t('btnTakeUrgentToken')) + '</button>' +
          (user.role !== 'mother' ? '<button type="button" id="btn-advance-queue" class="btn btn-secondary">' + MC.esc(MC.t('btnAdvanceQueue')) + '</button>' : '') +
        '</div>' +
        '<section class="card"><div class="stack">' + listHtml + '</div></section>' +
      '</div>'
    );
  };

  MC.Views.renderRecords = function () {
    const st = MC.getState();
    MC.setScreenSpeech(MC.t('recordsTitle'));

    const filtered = st.records.filter(function (r) {
      return recordFilter === 'all' || r.category === recordFilter;
    });

    const cardsHtml = filtered.map(function (r) {
      const catKey = r.category === 'scan' ? 'catScan' : r.category === 'prescription' ? 'catPrescription' : 'catLab';
      return (
        '<article class="card" style="display:flex;flex-direction:column;gap:12px">' +
          '<img class="record-thumb" src="' + MC.esc(r.image) + '" alt="' + MC.esc(MC.pick(r.title)) + '">' +
          '<div class="row-between">' +
            '<span class="badge badge-teal">' + MC.esc(MC.t(catKey)) + '</span>' +
            '<span style="font-size:0.84rem;color:var(--text-muted)">' + MC.esc(r.date) + '</span>' +
          '</div>' +
          '<h3 style="margin:0;font-size:1.05rem">' + MC.esc(MC.pick(r.title)) + '</h3>' +
          '<p style="margin:0;color:var(--text-muted);font-size:0.9rem">' + MC.esc(MC.pick(r.summary)) + '</p>' +
          '<div class="row-between" style="margin-top:auto">' +
            '<span class="badge badge-green">' + MC.esc(MC.t('reviewedByDoctor')) + '</span>' +
            '<button type="button" class="btn btn-soft btn-sm" data-inspect-record="' + r.id + '">' + MC.esc(MC.t('btnView')) + '</button>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    return (
      '<div class="stack">' +
        '<div class="page-header"><div><h1>' + MC.esc(MC.t('recordsTitle')) + '</h1><p>' + MC.esc(MC.t('recordsSubtitle')) + '</p></div></div>' +
        '<section class="card">' +
          '<h2 class="card-title">' + MC.esc(MC.t('uploadRecordHeading')) + '</h2>' +
          '<form id="form-add-record" class="grid-2" style="margin-top:12px">' +
            '<div class="field"><label for="rec-title">' + MC.esc(MC.t('labelRecordTitle')) + '</label><input id="rec-title" class="input" type="text" placeholder="' + MC.esc(MC.t('placeholderRecordTitle')) + '"></div>' +
            '<div class="field"><label for="rec-cat">' + MC.esc(MC.t('labelRecordCategory')) + '</label>' +
              '<select id="rec-cat" class="select">' +
                '<option value="lab">' + MC.esc(MC.t('catLab')) + '</option>' +
                '<option value="scan">' + MC.esc(MC.t('catScan')) + '</option>' +
                '<option value="prescription">' + MC.esc(MC.t('catPrescription')) + '</option>' +
              '</select>' +
            '</div>' +
            '<div class="field"><label for="rec-summary">' + MC.esc(MC.t('labelRecordSummary')) + '</label><input id="rec-summary" class="input" type="text" placeholder="' + MC.esc(MC.t('placeholderRecordSummary')) + '"></div>' +
            '<div class="field"><label for="rec-file">' + MC.esc(MC.t('labelRecordFile')) + '</label><input id="rec-file" class="input" type="file" accept="image/*"></div>' +
            '<div style="grid-column:1 / -1"><button type="submit" class="btn btn-primary">' + MC.esc(MC.t('btnSaveRecord')) + '</button></div>' +
          '</form>' +
        '</section>' +
        '<div class="filter-pills">' +
          '<button type="button" class="pill-btn ' + (recordFilter === 'all' ? 'active' : '') + '" data-rec-filter="all">' + MC.esc(MC.t('filterAll')) + '</button>' +
          '<button type="button" class="pill-btn ' + (recordFilter === 'lab' ? 'active' : '') + '" data-rec-filter="lab">' + MC.esc(MC.t('catLab')) + '</button>' +
          '<button type="button" class="pill-btn ' + (recordFilter === 'scan' ? 'active' : '') + '" data-rec-filter="scan">' + MC.esc(MC.t('catScan')) + '</button>' +
          '<button type="button" class="pill-btn ' + (recordFilter === 'prescription' ? 'active' : '') + '" data-rec-filter="prescription">' + MC.esc(MC.t('catPrescription')) + '</button>' +
        '</div>' +
        '<div class="grid-3">' + cardsHtml + '</div>' +
      '</div>'
    );
  };

  MC.Views.advanceQueue = async function () {
    try {
      await MC.mutateApi('POST', '/queue/advance', {});
      MC.showToast(MC.t('queueAdvancedToast'));
    } catch (err) {
      MC.showToast(err.message, true);
    }
  };

  MC.Views.bindClinical = function (user) {
    // Pregnancy
    const range = document.getElementById('preg-week-range');
    if (range) {
      range.addEventListener('input', function () {
        selectedWeek = parseInt(range.value, 10) || 28;
        MC.render();
      });
    }
    const setMyWeek = document.getElementById('btn-set-my-week');
    if (setMyWeek) {
      setMyWeek.addEventListener('click', async function () {
        try {
          await MC.mutateApi('PATCH', '/profile', { pregnancyWeek: selectedWeek });
          MC.showToast(MC.t('weekUpdatedToast', { week: selectedWeek }));
        } catch (err) {
          MC.showToast(err.message, true);
        }
      });
    }

    // Vaccination
    document.querySelectorAll('[data-complete-vac]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        const vid = btn.getAttribute('data-complete-vac');
        try {
          await MC.mutateApi('PATCH', '/vaccinations/' + encodeURIComponent(vid), {});
          MC.showToast(MC.t('vacMarkedToast'));
        } catch (err) {
          MC.showToast(err.message, true);
        }
      });
    });
    const speakVac = document.getElementById('btn-speak-vac');
    if (speakVac) {
      speakVac.addEventListener('click', function () {
        const nextVac = MC.getState().vaccinations.find(function (v) { return v.status !== 'completed'; });
        const text = nextVac
          ? MC.pick(nextVac.ageGroup) + '. ' + MC.pick(nextVac.name) + '. ' + MC.t('vacDueDate') + ': ' + nextVac.dueDate
          : MC.t('vaccinationTitle');
        MC.Voice.speak(text);
      });
    }

    // Appointments
    const bookForm = document.getElementById('form-book-appt');
    if (bookForm) {
      bookForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const docParts = (document.getElementById('ap-doctor').value || '').split('|');
        const clinicParts = (document.getElementById('ap-clinic').value || '').split('|');
        const typeVal = (document.getElementById('ap-type').value || '').trim();
        const dateVal = document.getElementById('ap-date').value;
        const slotVal = document.getElementById('ap-slot').value;
        if (!typeVal || !dateVal || !slotVal) {
          MC.showToast(MC.t('errApptFields'), true);
          return;
        }
        try {
          await MC.mutateApi('POST', '/appointments', {
            doctorName: { en: docParts[0], kn: docParts[1] || docParts[0] },
            clinic: { en: clinicParts[0], kn: clinicParts[1] || clinicParts[0] },
            type: typeVal,
            date: dateVal,
            slot: slotVal
          });
          MC.showToast(MC.t('apptBookedToast', { date: dateVal, slot: slotVal }));
        } catch (err) {
          MC.showToast(err.message, true);
        }
      });
    }
    document.querySelectorAll('[data-cancel-appt]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        const aid = btn.getAttribute('data-cancel-appt');
        try {
          await MC.mutateApi('DELETE', '/appointments/' + encodeURIComponent(aid));
          MC.showToast(MC.t('apptCancelledToast'));
        } catch (err) {
          MC.showToast(err.message, true);
        }
      });
    });

    // Queue
    const takeToken = document.getElementById('btn-take-token');
    if (takeToken) {
      takeToken.addEventListener('click', async function () {
        try {
          const res = await MC.mutateApi('POST', '/queue', { priority: 'normal' });
          MC.showToast(MC.t('tokenIssuedToast', { token: res.token }));
        } catch (err) {
          MC.showToast(err.message, true);
        }
      });
    }
    const takeUrgent = document.getElementById('btn-take-urgent');
    if (takeUrgent) {
      takeUrgent.addEventListener('click', async function () {
        try {
          const res = await MC.mutateApi('POST', '/queue', { priority: 'urgent' });
          MC.showToast(MC.t('tokenIssuedToast', { token: res.token }));
        } catch (err) {
          MC.showToast(err.message, true);
        }
      });
    }
    const advBtn = document.getElementById('btn-advance-queue');
    if (advBtn) advBtn.addEventListener('click', MC.Views.advanceQueue);

    // Records
    document.querySelectorAll('[data-rec-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        recordFilter = btn.getAttribute('data-rec-filter');
        MC.render();
      });
    });
    document.querySelectorAll('[data-inspect-record]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const rid = btn.getAttribute('data-inspect-record');
        const rec = MC.getState().records.find(function (r) { return r.id === rid; });
        if (!rec) return;
        MC.openModal(
          '<div class="row-between" style="margin-bottom:12px"><h3 style="margin:0">' + MC.esc(MC.pick(rec.title)) + '</h3>' +
          '<button type="button" class="btn btn-secondary btn-sm" id="rec-close">' + MC.esc(MC.t('btnClose')) + '</button></div>' +
          '<img src="' + MC.esc(rec.image) + '" alt="' + MC.esc(MC.pick(rec.title)) + '" style="width:100%;border-radius:14px;border:1px solid var(--border);margin-bottom:12px">' +
          '<p style="margin:0 0 6px"><strong>' + MC.esc(MC.t('labelRecordSummary')) + ':</strong> ' + MC.esc(MC.pick(rec.summary)) + '</p>' +
          '<p style="margin:0;color:var(--text-muted)">' + MC.esc(MC.pick(rec.uploadedBy)) + ' • ' + MC.esc(rec.date) + '</p>'
        );
        document.getElementById('rec-close').onclick = MC.closeModal;
      });
    });

    const addRecForm = document.getElementById('form-add-record');
    if (addRecForm) {
      addRecForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const title = (document.getElementById('rec-title').value || '').trim();
        const cat = document.getElementById('rec-cat').value;
        const summary = (document.getElementById('rec-summary').value || '').trim();
        const fileInput = document.getElementById('rec-file');
        if (!title) {
          MC.showToast(MC.t('errRecordTitle'), true);
          return;
        }

        async function saveRec(imgSrc) {
          try {
            await MC.mutateApi('POST', '/records', {
              title: title,
              category: cat,
              summary: summary || title,
              image: imgSrc || undefined
            });
            MC.showToast(MC.t('recordSavedToast'));
          } catch (err) {
            MC.showToast(err.message, true);
          }
        }

        if (fileInput && fileInput.files && fileInput.files[0]) {
          const reader = new FileReader();
          reader.onload = function () { saveRec(reader.result); };
          reader.readAsDataURL(fileInput.files[0]);
        } else {
          saveRec(null);
        }
      });
    }
  };
})();
