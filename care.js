(function () {
  const MC = (window.MC = window.MC || {});
  MC.Views = MC.Views || {};

  let eduCat = 'all';
  let lastHeardText = '';
  let listeningNow = false;

  MC.Views.renderVoice = function () {
    const supported = MC.Voice.isRecognitionSupported();
    MC.setScreenSpeech(MC.t('voiceTitle') + '. ' + MC.t('voiceCommandHelp'));

    const presets = [
      { route: 'pregnancy', key: 'cmdOpenPregnancy' },
      { route: 'vaccination', key: 'cmdOpenVaccination' },
      { route: 'appointments', key: 'cmdOpenAppointments' },
      { route: 'queue', key: 'cmdOpenQueue' },
      { route: 'education', key: 'cmdOpenEducation' },
      { route: 'emergency', key: 'cmdOpenEmergency' }
    ].map(function (p) {
      return '<button type="button" class="btn btn-secondary" data-voice-nav="' + p.route + '">' + MC.icon('mic') + '<span>' + MC.esc(MC.t(p.key)) + '</span></button>';
    }).join('');

    return (
      '<div class="stack">' +
        '<div class="page-header"><div><h1>' + MC.esc(MC.t('voiceTitle')) + '</h1><p>' + MC.esc(MC.t('voiceSubtitle')) + '</p></div></div>' +
        '<div class="grid-2">' +
          '<section class="card">' +
            '<h2 class="card-title">' + MC.esc(MC.t('voiceSpeakHeading')) + '</h2>' +
            '<div class="stack" style="margin-top:14px">' +
              '<button type="button" id="btn-voice-summary" class="btn btn-primary btn-lg">' + MC.icon('volume') + '<span>' + MC.esc(MC.t('btnSpeakSummary')) + '</span></button>' +
              '<button type="button" id="btn-voice-vacs" class="btn btn-soft btn-lg">' + MC.icon('volume') + '<span>' + MC.esc(MC.t('btnSpeakVacs')) + '</span></button>' +
              '<button type="button" id="btn-voice-emerg" class="btn btn-danger btn-lg">' + MC.icon('volume') + '<span>' + MC.esc(MC.t('btnSpeakEmergency')) + '</span></button>' +
              '<button type="button" id="btn-voice-stop" class="btn btn-secondary">' + MC.esc(MC.t('btnStopVoice')) + '</button>' +
            '</div>' +
          '</section>' +
          '<section class="card">' +
            '<h2 class="card-title">' + MC.esc(MC.t('voiceCommandHeading')) + '</h2>' +
            '<p class="card-subtitle">' + MC.esc(MC.t('voiceCommandHelp')) + '</p>' +
            '<button type="button" id="btn-voice-listen" class="btn ' + (listeningNow ? 'btn-danger' : 'btn-primary') + ' btn-lg" style="width:100%">' +
              MC.icon('mic') +
              '<span>' + MC.esc(listeningNow ? MC.t('btnListeningActive') : MC.t('btnStartListening')) + '</span>' +
            '</button>' +
            (!supported ? '<p style="margin-top:12px;color:var(--text-muted);font-size:0.9rem">' + MC.esc(MC.t('voiceUnsupportedNote')) + '</p>' : '') +
            (lastHeardText ? '<div class="list-item" style="margin-top:14px"><div><div style="font-size:0.84rem;color:var(--text-muted)">' + MC.esc(MC.t('voiceHeardLabel')) + '</div><strong>' + MC.esc(lastHeardText) + '</strong></div></div>' : '') +
          '</section>' +
        '</div>' +
        '<section class="card">' +
          '<h2 class="card-title">' + MC.esc(MC.t('voicePresetHeading')) + '</h2>' +
          '<div class="grid-3" style="margin-top:12px">' + presets + '</div>' +
        '</section>' +
      '</div>'
    );
  };

  MC.Views.renderEducation = function () {
    const guides = MC.t('guides');
    const filtered = (Array.isArray(guides) ? guides : []).filter(function (g) {
      return eduCat === 'all' || g.cat === eduCat;
    });

    MC.setScreenSpeech(MC.t('educationTitle') + '. ' + MC.t('educationSubtitle'));

    const cardsHtml = filtered.map(function (g) {
      const ptsHtml = g.points.map(function (pt) {
        return '<li style="margin-bottom:6px">' + MC.esc(pt) + '</li>';
      }).join('');
      return (
        '<article class="card">' +
          '<div class="row-between" style="margin-bottom:10px">' +
            '<h2 class="card-title" style="margin:0">' + MC.esc(g.title) + '</h2>' +
            '<button type="button" class="btn btn-soft btn-sm" data-speak-guide="' + g.id + '">' +
              MC.icon('volume') + '<span>' + MC.esc(MC.t('btnListenGuide')) + '</span>' +
            '</button>' +
          '</div>' +
          '<p class="card-subtitle">' + MC.esc(g.summary) + '</p>' +
          '<ul style="padding-left:20px;margin:0">' + ptsHtml + '</ul>' +
        '</article>'
      );
    }).join('');

    return (
      '<div class="stack">' +
        '<div class="page-header"><div><h1>' + MC.esc(MC.t('educationTitle')) + '</h1><p>' + MC.esc(MC.t('educationSubtitle')) + '</p></div></div>' +
        '<div class="filter-pills">' +
          '<button type="button" class="pill-btn ' + (eduCat === 'all' ? 'active' : '') + '" data-edu-cat="all">' + MC.esc(MC.t('eduCatAll')) + '</button>' +
          '<button type="button" class="pill-btn ' + (eduCat === 'nutrition' ? 'active' : '') + '" data-edu-cat="nutrition">' + MC.esc(MC.t('eduCatNutrition')) + '</button>' +
          '<button type="button" class="pill-btn ' + (eduCat === 'danger' ? 'active' : '') + '" data-edu-cat="danger">' + MC.esc(MC.t('eduCatDanger')) + '</button>' +
          '<button type="button" class="pill-btn ' + (eduCat === 'birth' ? 'active' : '') + '" data-edu-cat="birth">' + MC.esc(MC.t('eduCatBirth')) + '</button>' +
          '<button type="button" class="pill-btn ' + (eduCat === 'newborn' ? 'active' : '') + '" data-edu-cat="newborn">' + MC.esc(MC.t('eduCatNewborn')) + '</button>' +
        '</div>' +
        '<div class="grid-2">' + cardsHtml + '</div>' +
      '</div>'
    );
  };

  MC.Views.renderEmergency = function () {
    const st = MC.getState();
    const steps = MC.t('firstAidSteps');
    MC.setScreenSpeech(MC.t('emergencyTitle') + '. ' + (Array.isArray(steps) ? steps.join('. ') : ''));

    const contactsHtml = st.emergencyContacts.map(function (c) {
      return (
        '<div class="list-item">' +
          '<div><strong>' + MC.esc(MC.pick(c.label)) + '</strong><div style="color:var(--text-muted)">' + MC.esc(c.phone) + '</div></div>' +
          '<a class="btn btn-danger btn-sm" href="tel:' + MC.esc(c.phone) + '">' + MC.esc(MC.t('btnCallNow')) + '</a>' +
        '</div>'
      );
    }).join('');

    const stepsHtml = (Array.isArray(steps) ? steps : []).map(function (s, idx) {
      return '<li style="margin-bottom:8px"><strong>' + (idx + 1) + '.</strong> ' + MC.esc(s) + '</li>';
    }).join('');

    const logsHtml = st.emergencies.length
      ? st.emergencies.map(function (em) {
          return (
            '<div class="list-item">' +
              '<div><strong>' + MC.esc(MC.pick(em.userName)) + '</strong><div style="color:var(--text-muted);font-size:0.9rem">' + MC.esc(MC.pick(em.village)) + ' • ' + MC.esc(em.time) + '</div></div>' +
              '<span class="badge badge-red">' + MC.esc(MC.t('statusUrgent')) + '</span>' +
            '</div>'
          );
        }).join('')
      : '<p style="color:var(--text-muted)">' + MC.esc(MC.t('noSosLogs')) + '</p>';

    return (
      '<div class="stack">' +
        '<div class="page-header"><div><h1>' + MC.esc(MC.t('emergencyTitle')) + '</h1><p>' + MC.esc(MC.t('emergencySubtitle')) + '</p></div></div>' +
        '<button type="button" id="btn-trigger-sos" class="sos-pulse-btn">' + MC.icon('alert') + '<span>' + MC.esc(MC.t('btnTriggerSos')) + '</span></button>' +
        '<div class="grid-2">' +
          '<section class="card">' +
            '<h2 class="card-title">' + MC.esc(MC.t('emergencyContactsHeading')) + '</h2>' +
            '<div class="stack" style="margin-top:12px">' + contactsHtml + '</div>' +
          '</section>' +
          '<section class="card">' +
            '<div class="row-between" style="margin-bottom:10px">' +
              '<h2 class="card-title" style="margin:0">' + MC.esc(MC.t('firstAidHeading')) + '</h2>' +
              '<button type="button" id="btn-speak-firstaid" class="btn btn-soft btn-sm">' + MC.icon('volume') + '<span>' + MC.esc(MC.t('btnListenScreen')) + '</span></button>' +
            '</div>' +
            '<ol style="list-style:none;padding:0;margin:0">' + stepsHtml + '</ol>' +
          '</section>' +
        '</div>' +
        '<section class="card">' +
          '<h2 class="card-title">' + MC.esc(MC.t('sosLogHeading')) + '</h2>' +
          '<div class="stack" style="margin-top:12px">' + logsHtml + '</div>' +
        '</section>' +
      '</div>'
    );
  };

  MC.Views.bindCare = function (user) {
    // Voice page
    const vSum = document.getElementById('btn-voice-summary');
    if (vSum) {
      vSum.addEventListener('click', function () {
        const msg = MC.t('greetingMother', { name: MC.pick(user.name) }) + '. ' + MC.t('weekBadge', { week: user.pregnancyWeek || 28 });
        MC.Voice.speak(msg);
      });
    }
    const vVac = document.getElementById('btn-voice-vacs');
    if (vVac) {
      vVac.addEventListener('click', function () {
        const nextVac = MC.getState().vaccinations.find(function (v) { return v.status !== 'completed'; });
        MC.Voice.speak(nextVac ? MC.pick(nextVac.ageGroup) + '. ' + MC.pick(nextVac.name) : MC.t('vaccinationTitle'));
      });
    }
    const vEm = document.getElementById('btn-voice-emerg');
    if (vEm) {
      vEm.addEventListener('click', function () {
        const steps = MC.t('firstAidSteps');
        MC.Voice.speak(Array.isArray(steps) ? steps.join('. ') : MC.t('emergencyTitle'));
      });
    }
    const vStop = document.getElementById('btn-voice-stop');
    if (vStop) vStop.addEventListener('click', MC.Voice.stop);

    const vListen = document.getElementById('btn-voice-listen');
    if (vListen) {
      vListen.addEventListener('click', function () {
        listeningNow = true;
        MC.render();
        MC.Voice.startListening(
          function (transcript, matchedRoute) {
            listeningNow = false;
            lastHeardText = transcript;
            if (matchedRoute) {
              MC.showToast(MC.t('voiceNavigatedMsg'));
              MC.Voice.speak(MC.t('voiceNavigatedMsg'));
              MC.navigate(matchedRoute);
            } else {
              MC.showToast(MC.t('voiceUnrecognizedMsg'), true);
              MC.render();
            }
          },
          function () {
            listeningNow = false;
            MC.showToast(MC.t('voiceUnsupportedNote'), true);
            MC.render();
          }
        );
      });
    }

    document.querySelectorAll('[data-voice-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const target = btn.getAttribute('data-voice-nav');
        MC.Voice.speak(MC.t('voiceNavigatedMsg'));
        MC.navigate(target);
      });
    });

    // Education
    document.querySelectorAll('[data-edu-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        eduCat = btn.getAttribute('data-edu-cat');
        MC.render();
      });
    });
    document.querySelectorAll('[data-speak-guide]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const gid = btn.getAttribute('data-speak-guide');
        const guides = MC.t('guides');
        const g = (Array.isArray(guides) ? guides : []).find(function (x) { return x.id === gid; });
        if (g) MC.Voice.speak(g.title + '. ' + g.summary + '. ' + g.points.join('. '));
      });
    });

    // Emergency
    const sosBtn = document.getElementById('btn-trigger-sos');
    if (sosBtn) {
      sosBtn.addEventListener('click', async function () {
        try {
          await MC.mutateApi('POST', '/emergencies', {});
          MC.Voice.speak(MC.t('sosTriggeredTitle') + '. ' + MC.t('sosTriggeredDesc'));
          MC.openModal(
            '<h3 style="color:var(--accent);margin-top:0">' + MC.esc(MC.t('sosTriggeredTitle')) + '</h3>' +
            '<p>' + MC.esc(MC.t('sosTriggeredDesc')) + '</p>' +
            '<div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px">' +
              '<a href="tel:108" class="btn btn-danger">108 — ' + MC.esc(MC.t('btnCallNow')) + '</a>' +
              '<button type="button" class="btn btn-secondary" id="sos-modal-close">' + MC.esc(MC.t('btnClose')) + '</button>' +
            '</div>'
          );
          document.getElementById('sos-modal-close').onclick = MC.closeModal;
        } catch (err) {
          MC.showToast(err.message, true);
        }
      });
    }
    const speakFa = document.getElementById('btn-speak-firstaid');
    if (speakFa) {
      speakFa.addEventListener('click', function () {
        const steps = MC.t('firstAidSteps');
        MC.Voice.speak(Array.isArray(steps) ? steps.join('. ') : MC.t('emergencyTitle'));
      });
    }
  };
})();
