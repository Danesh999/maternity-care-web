(function () {
  const MC = (window.MC = window.MC || {});
  MC.Views = MC.Views || {};

  let adminRoleFilter = 'all';

  MC.Views.renderMotherDashboard = function (user) {
    const st = MC.getState();
    const week = user.pregnancyWeek || 20;
    const pct = Math.min(100, Math.round((week / 40) * 100));
    const trimester = week <= 12 ? 1 : week <= 27 ? 2 : 3;

    const doctors = st.users.filter(function (u) { return u.role === 'doctor'; });
    const nurses = st.users.filter(function (u) { return u.role === 'nurse'; });
    const careTeam = doctors.concat(nurses);

    const nextAppt = st.appointments[0];
    const nextVac = st.vaccinations.find(function (v) { return v.status !== 'completed'; });

    const speechSummary =
      MC.t('greetingMother', { name: MC.pick(user.name) }) + '. ' +
      MC.t('weekBadge', { week: week }) + '. ' +
      (nextAppt ? MC.t('nextCheckupCard') + ': ' + MC.pick(nextAppt.type) + ' ' + nextAppt.date : '');
    MC.setScreenSpeech(speechSummary);

    const careTeamHtml = careTeam.length
      ? careTeam.slice(0, 4).map(function (staff) {
          return (
            '<div class="list-item">' +
              '<div>' +
                '<div style="font-weight:700">' + MC.esc(MC.pick(staff.name)) + '</div>' +
                '<div style="color:var(--text-muted);font-size:0.9rem">' +
                  MC.esc(MC.roleLabel(staff.role)) +
                  (staff.specialty ? ' • ' + MC.esc(MC.pick(staff.specialty)) : '') +
                '</div>' +
              '</div>' +
              '<span class="badge ' + (staff.role === 'doctor' ? 'badge-teal' : 'badge-blue') + '">' +
                MC.esc(MC.pick(staff.village)) +
              '</span>' +
            '</div>'
          );
        }).join('')
      : '<p style="color:var(--text-muted)">' + MC.esc(MC.t('noCareTeamYet')) + '</p>';

    const announcementsHtml = st.announcements.length
      ? st.announcements.map(function (a) {
          return (
            '<div class="list-item">' +
              '<div>' +
                '<div style="font-weight:700">' + MC.esc(MC.pick(a.title)) + '</div>' +
                '<div style="color:var(--text-muted);font-size:0.92rem">' + MC.esc(MC.pick(a.body)) + '</div>' +
              '</div>' +
              '<span class="badge badge-teal">' + MC.esc(a.date) + '</span>' +
            '</div>'
          );
        }).join('')
      : '<p style="color:var(--text-muted)">' + MC.esc(MC.t('noData')) + '</p>';

    return (
      '<div class="stack">' +
        '<section class="hero-banner">' +
          '<div class="progress-ring-wrap">' +
            '<div class="progress-circle" style="--pct:' + pct + '%">' +
              '<div class="progress-circle-inner">' + pct + '%</div>' +
            '</div>' +
            '<div>' +
              '<div class="badge badge-teal" style="background:rgba(255,255,255,0.2);color:#fff;margin-bottom:6px">' +
                MC.esc(MC.t('trimesterLabel', { num: trimester })) + ' • ' + MC.esc(MC.t('accountIdLabel', { id: user.id })) +
              '</div>' +
              '<h1 style="margin:0 0 4px;font-size:1.6rem">' + MC.esc(MC.t('greetingMother', { name: MC.pick(user.name) })) + '</h1>' +
              '<div style="color:#ccfbf1;font-weight:600">' + MC.esc(MC.t('weekBadge', { week: week })) + ' • ' + MC.esc(MC.t('eddLabel')) + ': ' + MC.esc(user.edd || '—') + '</div>' +
            '</div>' +
          '</div>' +
          '<button type="button" id="btn-read-day" class="btn btn-secondary">' +
            MC.icon('volume') +
            '<span>' + MC.esc(MC.t('btnReadMyDay')) + '</span>' +
          '</button>' +
        '</section>' +

        '<div class="grid-2">' +
          '<div class="card">' +
            '<h2 class="card-title">' + MC.esc(MC.t('nextCheckupCard')) + '</h2>' +
            '<div class="stack" style="margin-top:12px">' +
              (nextAppt
                ? '<div class="list-item"><div><div style="font-weight:700">' + MC.esc(MC.pick(nextAppt.type)) + '</div><div style="color:var(--text-muted);font-size:0.9rem">' + MC.esc(MC.pick(nextAppt.clinic)) + ' • ' + MC.esc(nextAppt.date) + ' ' + MC.esc(nextAppt.slot) + '</div></div><span class="badge badge-green">' + MC.esc(MC.t('statusConfirmed')) + '</span></div>'
                : '<p style="color:var(--text-muted)">' + MC.esc(MC.t('noUpcomingCheckup')) + '</p>') +
              (nextVac
                ? '<div class="list-item"><div><div style="font-weight:700">' + MC.esc(MC.pick(nextVac.name)) + '</div><div style="color:var(--text-muted);font-size:0.9rem">' + MC.esc(MC.t('vacDueDate')) + ': ' + MC.esc(nextVac.dueDate) + '</div></div><span class="badge badge-amber">' + MC.esc(MC.t('statusUpcoming')) + '</span></div>'
                : '') +
            '</div>' +
          '</div>' +

          '<div class="card">' +
            '<h2 class="card-title">' + MC.esc(MC.t('assignedCareTeam')) + '</h2>' +
            '<div class="stack" style="margin-top:12px">' + careTeamHtml + '</div>' +
          '</div>' +
        '</div>' +

        '<section class="card">' +
          '<h2 class="card-title">' + MC.esc(MC.t('dailyCareChecklist')) + '</h2>' +
          '<div class="grid-3" style="margin-top:14px">' +
            '<div class="kpi-card">' +
              '<div class="kpi-value">' + (user.waterGlasses || 0) + ' / 8</div>' +
              '<div class="kpi-label">' + MC.esc(MC.t('waterGlassesLabel')) + '</div>' +
              '<button type="button" id="btn-add-water" class="btn btn-soft btn-sm" style="margin-top:10px">' + MC.esc(MC.t('btnAddGlass')) + '</button>' +
            '</div>' +
            '<div class="kpi-card">' +
              '<div class="kpi-value">' + (user.kicksToday || 0) + ' / 10</div>' +
              '<div class="kpi-label">' + MC.esc(MC.t('kicksLabel')) + '</div>' +
              '<button type="button" id="btn-add-kick" class="btn btn-soft btn-sm" style="margin-top:10px">' + MC.esc(MC.t('btnAddKick')) + '</button>' +
            '</div>' +
            '<div class="kpi-card">' +
              '<div class="kpi-value" style="font-size:1.25rem;color:' + (user.ironTakenToday ? 'var(--success)' : 'var(--warning)') + '">' +
                MC.esc(user.ironTakenToday ? MC.t('takenYes') : MC.t('takenNo')) +
              '</div>' +
              '<div class="kpi-label">' + MC.esc(MC.t('ironTabletLabel')) + '</div>' +
              '<button type="button" id="btn-toggle-iron" class="btn btn-primary btn-sm" style="margin-top:10px">' + MC.esc(MC.t('btnToggleIron')) + '</button>' +
            '</div>' +
          '</div>' +
        '</section>' +

        '<section class="card">' +
          '<h2 class="card-title">' + MC.esc(MC.t('quickActionsTitle')) + '</h2>' +
          '<div class="grid-4" style="margin-top:12px">' +
            '<button type="button" class="btn btn-secondary" data-nav="pregnancy">' + MC.esc(MC.t('navPregnancy')) + '</button>' +
            '<button type="button" class="btn btn-secondary" data-nav="vaccination">' + MC.esc(MC.t('navVaccination')) + '</button>' +
            '<button type="button" class="btn btn-secondary" data-nav="queue">' + MC.esc(MC.t('navQueue')) + '</button>' +
            '<button type="button" class="btn btn-danger" data-nav="emergency">' + MC.esc(MC.t('navEmergency')) + '</button>' +
          '</div>' +
        '</section>' +

        '<section class="card">' +
          '<h2 class="card-title">' + MC.esc(MC.t('announcementsTitle')) + '</h2>' +
          '<div class="stack" style="margin-top:12px">' + announcementsHtml + '</div>' +
        '</section>' +
      '</div>'
    );
  };

  MC.Views.renderDoctorDashboard = function (user) {
    const st = MC.getState();
    const mothers = st.users.filter(function (u) { return u.role === 'mother'; });
    const staff = st.users.filter(function (u) { return u.role === 'doctor' || u.role === 'nurse'; });
    const highRiskCount = mothers.filter(function (m) { return m.highRisk; }).length;
    const waitingCount = st.queue.filter(function (q) { return q.status === 'waiting'; }).length;

    MC.setScreenSpeech(MC.t('doctorWelcome') + '. ' + MC.t('kpiHighRisk') + ': ' + highRiskCount);

    const rosterHtml = mothers.length
      ? mothers.map(function (m) {
          return (
            '<div class="list-item">' +
              '<div>' +
                '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
                  '<strong>' + MC.esc(MC.pick(m.name)) + '</strong>' +
                  '<span class="badge badge-blue">' + MC.esc(m.id) + '</span>' +
                  '<span class="badge ' + (m.highRisk ? 'badge-red' : 'badge-green') + '">' +
                    MC.esc(m.highRisk ? MC.t('statusFlagged') : MC.t('statusNormal')) +
                  '</span>' +
                '</div>' +
                '<div style="color:var(--text-muted);font-size:0.9rem;margin-top:4px">' +
                  MC.esc(MC.t('weekBadge', { week: m.pregnancyWeek || 20 })) + ' • ' +
                  MC.esc(MC.t('bpLabel')) + ': ' + MC.esc(m.bp || '118/76') + ' • ' +
                  MC.esc(MC.t('hbLabel')) + ': ' + MC.esc(m.hemoglobin || '11.4') + ' • ' +
                  MC.esc(MC.pick(m.village)) +
                '</div>' +
                (m.highRisk && m.riskReason ? '<div style="color:var(--accent);font-size:0.86rem;font-weight:600;margin-top:2px">' + MC.esc(MC.pick(m.riskReason)) + '</div>' : '') +
              '</div>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
                '<button type="button" class="btn btn-sm ' + (m.highRisk ? 'btn-secondary' : 'btn-danger') + '" data-toggle-risk="' + m.id + '">' +
                  MC.esc(m.highRisk ? MC.t('btnClearRisk') : MC.t('btnFlagRisk')) +
                '</button>' +
                '<button type="button" class="btn btn-sm btn-primary" data-add-note="' + m.id + '">' +
                  MC.esc(MC.t('btnPrescribePlan')) +
                '</button>' +
              '</div>' +
            '</div>'
          );
        }).join('')
      : '<p style="color:var(--text-muted)">' + MC.esc(MC.t('noMothersYet')) + '</p>';

    const staffHtml = staff.map(function (s) {
      return (
        '<div class="list-item">' +
          '<div>' +
            '<strong>' + MC.esc(MC.pick(s.name)) + '</strong> ' +
            '<span class="badge badge-teal">' + MC.esc(MC.roleLabel(s.role)) + '</span>' +
            '<div style="color:var(--text-muted);font-size:0.88rem">' + MC.esc(s.id) + ' • ' + MC.esc(MC.pick(s.village)) + '</div>' +
          '</div>' +
          '<span style="color:var(--text-muted);font-size:0.88rem">' + MC.esc(s.phone) + '</span>' +
        '</div>'
      );
    }).join('');

    return (
      '<div class="stack">' +
        '<div class="page-header">' +
          '<div><h1>' + MC.esc(MC.t('doctorWelcome')) + '</h1><p>' + MC.esc(MC.pick(user.name)) + ' (' + MC.esc(user.id) + ') • ' + MC.esc(MC.t('doctorSubtitle')) + '</p></div>' +
          '<button type="button" id="btn-doc-call-next" class="btn btn-primary">' + MC.esc(MC.t('btnCallNextPatient')) + '</button>' +
        '</div>' +
        '<div class="grid-4">' +
          '<div class="kpi-card"><div class="kpi-value">' + mothers.length + '</div><div class="kpi-label">' + MC.esc(MC.t('kpiTotalMothers')) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-value" style="color:var(--accent)">' + highRiskCount + '</div><div class="kpi-label">' + MC.esc(MC.t('kpiHighRisk')) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-value">' + waitingCount + '</div><div class="kpi-label">' + MC.esc(MC.t('kpiWaitingQueue')) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-value">' + st.records.length + '</div><div class="kpi-label">' + MC.esc(MC.t('kpiRecordsPending')) + '</div></div>' +
        '</div>' +
        '<section class="card">' +
          '<h2 class="card-title">' + MC.esc(MC.t('patientRosterTitle')) + '</h2>' +
          '<div class="stack" style="margin-top:12px">' + rosterHtml + '</div>' +
        '</section>' +
        '<section class="card">' +
          '<h2 class="card-title">' + MC.esc(MC.t('careStaffTitle')) + '</h2>' +
          '<div class="stack" style="margin-top:12px">' + staffHtml + '</div>' +
        '</section>' +
      '</div>'
    );
  };

  MC.Views.renderNurseDashboard = function (user) {
    const st = MC.getState();
    const mothers = st.users.filter(function (u) { return u.role === 'mother'; });
    MC.setScreenSpeech(MC.t('nurseWelcome'));

    const optionsHtml = mothers.map(function (m) {
      return '<option value="' + m.id + '">' + MC.esc(MC.pick(m.name)) + ' (' + MC.esc(m.id) + ')</option>';
    }).join('');

    const visitsHtml = st.homeVisits.length
      ? st.homeVisits.map(function (v) {
          return (
            '<div class="list-item">' +
              '<div>' +
                '<div style="font-weight:700">' + MC.esc(MC.pick(v.motherName)) + '</div>' +
                '<div style="color:var(--text-muted);font-size:0.9rem">' + MC.esc(MC.pick(v.village)) + ' • ' + MC.esc(v.bp) + ' • ' + MC.esc(MC.t('hbLabel')) + ' ' + MC.esc(v.hb) + ' • ' + MC.esc(MC.t('fhrLabel')) + ' ' + MC.esc(v.fhr) + '</div>' +
              '</div>' +
              '<span class="badge ' + (v.status === 'flagged' ? 'badge-red' : 'badge-green') + '">' +
                MC.esc(v.status === 'flagged' ? MC.t('statusFlagged') : MC.t('statusNormal')) +
              '</span>' +
            '</div>'
          );
        }).join('')
      : '<p style="color:var(--text-muted)">' + MC.esc(MC.t('noData')) + '</p>';

    const mothersSummaryHtml = mothers.length
      ? mothers.map(function (m) {
          return (
            '<div class="list-item">' +
              '<div><strong>' + MC.esc(MC.pick(m.name)) + '</strong> <span class="badge badge-blue">' + MC.esc(m.id) + '</span>' +
              '<div style="color:var(--text-muted);font-size:0.88rem">' + MC.esc(MC.pick(m.village)) + ' • ' + MC.esc(MC.t('weekBadge', { week: m.pregnancyWeek || 20 })) + '</div></div>' +
              '<span class="badge ' + (m.highRisk ? 'badge-red' : 'badge-green') + '">' + MC.esc(m.highRisk ? MC.t('statusFlagged') : MC.t('statusNormal')) + '</span>' +
            '</div>'
          );
        }).join('')
      : '<p style="color:var(--text-muted)">' + MC.esc(MC.t('noMothersYet')) + '</p>';

    return (
      '<div class="stack">' +
        '<div class="page-header"><div><h1>' + MC.esc(MC.t('nurseWelcome')) + '</h1><p>' + MC.esc(MC.pick(user.name)) + ' (' + MC.esc(user.id) + ') • ' + MC.esc(MC.t('nurseSubtitle')) + '</p></div></div>' +
        '<div class="grid-2">' +
          '<section class="card">' +
            '<h2 class="card-title">' + MC.esc(MC.t('logVitalsTitle')) + '</h2>' +
            (mothers.length
              ? '<form id="form-nurse-vitals" style="margin-top:12px">' +
                  '<div class="field"><label for="nv-mother">' + MC.esc(MC.t('selectMotherLabel')) + '</label><select id="nv-mother" class="select">' + optionsHtml + '</select></div>' +
                  '<div class="grid-2">' +
                    '<div class="field"><label for="nv-bp">' + MC.esc(MC.t('bpLabel')) + '</label><input id="nv-bp" class="input" type="text" placeholder="120/80" value="118/76"></div>' +
                    '<div class="field"><label for="nv-hb">' + MC.esc(MC.t('hbLabel')) + '</label><input id="nv-hb" class="input" type="number" step="0.1" value="11.2"></div>' +
                  '</div>' +
                  '<div class="grid-2">' +
                    '<div class="field"><label for="nv-fhr">' + MC.esc(MC.t('fhrLabel')) + '</label><input id="nv-fhr" class="input" type="number" value="144"></div>' +
                    '<div class="field"><label for="nv-weight">' + MC.esc(MC.t('weightLabel')) + '</label><input id="nv-weight" class="input" type="number" step="0.1" value="62"></div>' +
                  '</div>' +
                  '<button type="submit" class="btn btn-primary" style="width:100%">' + MC.esc(MC.t('btnSubmitVitals')) + '</button>' +
                '</form>'
              : '<p style="color:var(--text-muted)">' + MC.esc(MC.t('noMothersYet')) + '</p>') +
          '</section>' +
          '<section class="card">' +
            '<h2 class="card-title">' + MC.esc(MC.t('recentVisitsTitle')) + '</h2>' +
            '<div class="stack" style="margin-top:12px">' + visitsHtml + '</div>' +
          '</section>' +
        '</div>' +
        '<section class="card">' +
          '<h2 class="card-title">' + MC.esc(MC.t('patientRosterTitle')) + '</h2>' +
          '<div class="stack" style="margin-top:12px">' + mothersSummaryHtml + '</div>' +
        '</section>' +
      '</div>'
    );
  };

  MC.Views.renderAdminDashboard = function (user) {
    const st = MC.getState();
    const counts = st.counts || {
      totalUsers: st.users.length,
      mothers: st.users.filter(function (u) { return u.role === 'mother'; }).length,
      doctors: st.users.filter(function (u) { return u.role === 'doctor'; }).length,
      nurses: st.users.filter(function (u) { return u.role === 'nurse'; }).length,
      admins: st.users.filter(function (u) { return u.role === 'admin'; }).length
    };
    const vacDone = st.vaccinations.filter(function (v) { return v.status === 'completed'; }).length;
    MC.setScreenSpeech(MC.t('adminWelcome'));

    const filteredUsers = st.users.filter(function (u) {
      return adminRoleFilter === 'all' || u.role === adminRoleFilter;
    });

    const usersHtml = filteredUsers.length
      ? filteredUsers.map(function (u) {
          const badgeCls = u.role === 'doctor' ? 'badge-teal' : u.role === 'nurse' ? 'badge-blue' : u.role === 'admin' ? 'badge-amber' : 'badge-green';
          return (
            '<div class="list-item">' +
              '<div>' +
                '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
                  '<strong>' + MC.esc(MC.pick(u.name)) + '</strong>' +
                  '<span class="badge ' + badgeCls + '">' + MC.esc(MC.roleLabel(u.role)) + '</span>' +
                  '<span style="font-size:0.82rem;color:var(--text-muted)">' + MC.esc(MC.t('userIdLabel')) + ': ' + MC.esc(u.id) + '</span>' +
                '</div>' +
                '<div style="color:var(--text-muted);font-size:0.9rem;margin-top:4px">' +
                  MC.esc(u.phone) + ' • ' + MC.esc(MC.pick(u.village)) + ' • ' + MC.esc(u.bloodGroup || 'O+') +
                  (u.createdAt ? ' • ' + MC.esc(MC.t('registeredOnLabel')) + ': ' + MC.esc(u.createdAt.slice(0, 10)) : '') +
                '</div>' +
              '</div>' +
            '</div>'
          );
        }).join('')
      : '<p style="color:var(--text-muted)">' + MC.esc(MC.t('noData')) + '</p>';

    return (
      '<div class="stack">' +
        '<div class="page-header"><div><h1>' + MC.esc(MC.t('adminWelcome')) + '</h1><p>' + MC.esc(MC.pick(user.name)) + ' (' + MC.esc(user.id) + ') • ' + MC.esc(MC.t('adminSubtitle')) + '</p></div></div>' +
        '<div class="grid-4">' +
          '<div class="kpi-card"><div class="kpi-value">' + counts.totalUsers + '</div><div class="kpi-label">' + MC.esc(MC.t('kpiTotalUsers')) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-value">' + counts.mothers + '</div><div class="kpi-label">' + MC.esc(MC.t('kpiTotalMothers')) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-value">' + counts.doctors + '</div><div class="kpi-label">' + MC.esc(MC.t('kpiDoctors')) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-value">' + counts.nurses + '</div><div class="kpi-label">' + MC.esc(MC.t('kpiNurses')) + '</div></div>' +
        '</div>' +
        '<div class="grid-4">' +
          '<div class="kpi-card"><div class="kpi-value">' + counts.admins + '</div><div class="kpi-label">' + MC.esc(MC.t('kpiAdmins')) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-value">' + vacDone + ' / ' + st.vaccinations.length + '</div><div class="kpi-label">' + MC.esc(MC.t('kpiVaccinesDone')) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-value">' + st.appointments.length + '</div><div class="kpi-label">' + MC.esc(MC.t('kpiAppointments')) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-value" style="color:var(--accent)">' + st.emergencies.length + '</div><div class="kpi-label">' + MC.esc(MC.t('kpiEmergencies')) + '</div></div>' +
        '</div>' +
        '<section class="card">' +
          '<div class="row-between" style="margin-bottom:14px">' +
            '<h2 class="card-title" style="margin:0">' + MC.esc(MC.t('registeredUsersTitle')) + '</h2>' +
            '<div class="filter-pills">' +
              '<button type="button" class="pill-btn ' + (adminRoleFilter === 'all' ? 'active' : '') + '" data-admin-role="all">' + MC.esc(MC.t('filterAllRoles')) + '</button>' +
              '<button type="button" class="pill-btn ' + (adminRoleFilter === 'mother' ? 'active' : '') + '" data-admin-role="mother">' + MC.esc(MC.t('roleMother')) + '</button>' +
              '<button type="button" class="pill-btn ' + (adminRoleFilter === 'doctor' ? 'active' : '') + '" data-admin-role="doctor">' + MC.esc(MC.t('roleDoctor')) + '</button>' +
              '<button type="button" class="pill-btn ' + (adminRoleFilter === 'nurse' ? 'active' : '') + '" data-admin-role="nurse">' + MC.esc(MC.t('roleNurse')) + '</button>' +
              '<button type="button" class="pill-btn ' + (adminRoleFilter === 'admin' ? 'active' : '') + '" data-admin-role="admin">' + MC.esc(MC.t('roleAdmin')) + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="stack">' + usersHtml + '</div>' +
        '</section>' +
        '<section class="card">' +
          '<h2 class="card-title">' + MC.esc(MC.t('publishNoticeTitle')) + '</h2>' +
          '<form id="form-admin-notice" style="margin-top:12px">' +
            '<div class="field"><label for="an-title">' + MC.esc(MC.t('noticeTitleLabel')) + '</label><input id="an-title" class="input" type="text"></div>' +
            '<div class="field"><label for="an-body">' + MC.esc(MC.t('noticeBodyLabel')) + '</label><textarea id="an-body" class="textarea"></textarea></div>' +
            '<button type="submit" class="btn btn-primary">' + MC.esc(MC.t('btnPublishNotice')) + '</button>' +
          '</form>' +
        '</section>' +
      '</div>'
    );
  };

  MC.Views.bindDashboards = function (user) {
    // Mother dashboard bindings
    const readDay = document.getElementById('btn-read-day');
    if (readDay) {
      readDay.addEventListener('click', function () {
        const msg = MC.t('greetingMother', { name: MC.pick(user.name) }) + '. ' + MC.t('weekBadge', { week: user.pregnancyWeek || 20 }) + '.';
        MC.Voice.speak(msg);
      });
    }
    const addWater = document.getElementById('btn-add-water');
    if (addWater) {
      addWater.addEventListener('click', async function () {
        try {
          await MC.mutateApi('PATCH', '/mother/wellness', { action: 'water' });
        } catch (err) {
          MC.showToast(err.message, true);
        }
      });
    }
    const addKick = document.getElementById('btn-add-kick');
    if (addKick) {
      addKick.addEventListener('click', async function () {
        try {
          await MC.mutateApi('PATCH', '/mother/wellness', { action: 'kick' });
        } catch (err) {
          MC.showToast(err.message, true);
        }
      });
    }
    const toggleIron = document.getElementById('btn-toggle-iron');
    if (toggleIron) {
      toggleIron.addEventListener('click', async function () {
        try {
          await MC.mutateApi('PATCH', '/mother/wellness', { action: 'iron' });
        } catch (err) {
          MC.showToast(err.message, true);
        }
      });
    }
    document.querySelectorAll('[data-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        MC.navigate(btn.getAttribute('data-nav'));
      });
    });

    // Doctor dashboard bindings
    document.querySelectorAll('[data-toggle-risk]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        const mid = btn.getAttribute('data-toggle-risk');
        try {
          await MC.mutateApi('POST', '/patients/' + encodeURIComponent(mid) + '/risk', {});
          MC.showToast(MC.t('savedToast'));
        } catch (err) {
          MC.showToast(err.message, true);
        }
      });
    });

    document.querySelectorAll('[data-add-note]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const mid = btn.getAttribute('data-add-note');
        const mother = MC.getState().users.find(function (u) { return u.id === mid; });
        if (!mother) return;
        MC.openModal(
          '<h3>' + MC.esc(MC.t('btnPrescribePlan')) + ' — ' + MC.esc(MC.pick(mother.name)) + '</h3>' +
          '<form id="form-doc-note">' +
            '<div class="field"><label for="doc-note-text">' + MC.esc(MC.t('clinicalNotePrompt')) + '</label>' +
            '<textarea id="doc-note-text" class="textarea" required></textarea></div>' +
            '<div style="display:flex;gap:10px;justify-content:flex-end">' +
              '<button type="button" class="btn btn-secondary" id="modal-cancel">' + MC.esc(MC.t('btnCancel')) + '</button>' +
              '<button type="submit" class="btn btn-primary">' + MC.esc(MC.t('btnSave')) + '</button>' +
            '</div>' +
          '</form>'
        );
        document.getElementById('modal-cancel').onclick = MC.closeModal;
        document.getElementById('form-doc-note').onsubmit = async function (e) {
          e.preventDefault();
          const txt = (document.getElementById('doc-note-text').value || '').trim();
          if (!txt) return;
          try {
            await MC.mutateApi('POST', '/records', {
              patientId: mother.id,
              title: MC.pick(mother.name) + ' — ' + MC.t('catPrescription'),
              category: 'prescription',
              summary: txt
            });
            MC.closeModal();
            MC.showToast(MC.t('noteAddedToast'));
          } catch (err) {
            MC.showToast(err.message, true);
          }
        };
      });
    });

    const docCallNext = document.getElementById('btn-doc-call-next');
    if (docCallNext) {
      docCallNext.addEventListener('click', function () {
        MC.Views.advanceQueue();
      });
    }

    // Nurse vitals form
    const nvForm = document.getElementById('form-nurse-vitals');
    if (nvForm) {
      nvForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const mid = document.getElementById('nv-mother').value;
        const bp = (document.getElementById('nv-bp').value || '').trim();
        const hb = parseFloat(document.getElementById('nv-hb').value);
        const fhr = (document.getElementById('nv-fhr').value || '').trim();
        const weight = parseFloat(document.getElementById('nv-weight').value);

        if (!mid || !bp || isNaN(hb) || isNaN(weight)) {
          MC.showToast(MC.t('errInvalidVitals'), true);
          return;
        }
        try {
          const res = await MC.mutateApi('POST', '/home-visits', {
            motherId: mid,
            bp: bp,
            hb: hb,
            fhr: fhr || '144',
            weight: weight
          });
          MC.showToast(res.flagged ? MC.t('vitalsSavedHighRisk') : MC.t('vitalsSavedNormal'), res.flagged);
        } catch (err) {
          MC.showToast(err.message, true);
        }
      });
    }

    // Admin filters & notice form
    document.querySelectorAll('[data-admin-role]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        adminRoleFilter = btn.getAttribute('data-admin-role');
        MC.render();
      });
    });

    const noticeForm = document.getElementById('form-admin-notice');
    if (noticeForm) {
      noticeForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const title = (document.getElementById('an-title').value || '').trim();
        const body = (document.getElementById('an-body').value || '').trim();
        if (!title || !body) {
          MC.showToast(MC.t('errNoticeFields'), true);
          return;
        }
        try {
          await MC.mutateApi('POST', '/announcements', { title: title, body: body });
          MC.showToast(MC.t('noticePublishedToast'));
        } catch (err) {
          MC.showToast(err.message, true);
        }
      });
    }
  };
})();
