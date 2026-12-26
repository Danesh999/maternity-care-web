(function () {
  const MC = (window.MC = window.MC || {});
  MC.Views = MC.Views || {};

  MC.Views.renderProfile = function () {
    const user = MC.getCurrentUser();
    MC.setScreenSpeech(MC.t('profileTitle') + '. ' + MC.pick(user.name));

    return (
      '<div class="stack">' +
        '<div class="page-header"><div><h1>' + MC.esc(MC.t('profileTitle')) + '</h1><p>' + MC.esc(MC.t('profileSubtitle')) + '</p></div></div>' +
        '<section class="card">' +
          '<form id="form-profile">' +
            '<div class="grid-2">' +
              '<div class="field"><label for="prof-name">' + MC.esc(MC.t('labelFullName')) + '</label><input id="prof-name" class="input" type="text" value="' + MC.esc(MC.pick(user.name)) + '"></div>' +
              '<div class="field"><label for="prof-phone">' + MC.esc(MC.t('labelPhone')) + '</label><input id="prof-phone" class="input" type="tel" maxlength="10" value="' + MC.esc(user.phone || '') + '"></div>' +
            '</div>' +
            '<div class="grid-2">' +
              '<div class="field"><label for="prof-village">' + MC.esc(MC.t('labelVillage')) + '</label><input id="prof-village" class="input" type="text" value="' + MC.esc(MC.pick(user.village)) + '"></div>' +
              '<div class="field"><label for="prof-blood">' + MC.esc(MC.t('labelBloodGroup')) + '</label><input id="prof-blood" class="input" type="text" value="' + MC.esc(user.bloodGroup || 'O+') + '"></div>' +
            '</div>' +
            '<button type="submit" class="btn btn-primary">' + MC.esc(MC.t('btnSave')) + '</button>' +
          '</form>' +
        '</section>' +
      '</div>'
    );
  };

  MC.Views.renderSettings = function () {
    const st = MC.getState();
    const lang = MC.getLang();
    MC.setScreenSpeech(MC.t('settingsTitle') + '. ' + MC.t('languageSectionDesc'));

    return (
      '<div class="stack">' +
        '<div class="page-header"><div><h1>' + MC.esc(MC.t('settingsTitle')) + '</h1><p>' + MC.esc(MC.t('settingsSubtitle')) + '</p></div></div>' +
        '<section class="card">' +
          '<h2 class="card-title">' + MC.esc(MC.t('languageSectionTitle')) + '</h2>' +
          '<p class="card-subtitle">' + MC.esc(MC.t('languageSectionDesc')) + '</p>' +
          '<div style="display:flex;gap:12px;flex-wrap:wrap">' +
            '<button type="button" class="btn ' + (lang === 'en' ? 'btn-primary' : 'btn-secondary') + '" data-set-lang="en">' + MC.esc(MC.t('selectEnglishBtn')) + '</button>' +
            '<button type="button" class="btn ' + (lang === 'kn' ? 'btn-primary' : 'btn-secondary') + '" data-set-lang="kn">' + MC.esc(MC.t('selectKannadaBtn')) + '</button>' +
          '</div>' +
        '</section>' +
        '<section class="card">' +
          '<h2 class="card-title">' + MC.esc(MC.t('accessibilityHeading')) + '</h2>' +
          '<div class="stack" style="margin-top:12px">' +
            '<label class="switch-row"><span>' + MC.esc(MC.t('toggleLargeText')) + '</span><input id="set-large-text" type="checkbox" class="switch-input" ' + (st.settings.largeText ? 'checked' : '') + '></label>' +
            '<label class="switch-row"><span>' + MC.esc(MC.t('toggleHighContrast')) + '</span><input id="set-high-contrast" type="checkbox" class="switch-input" ' + (st.settings.highContrast ? 'checked' : '') + '></label>' +
            '<label class="switch-row"><span>' + MC.esc(MC.t('toggleAutoVoice')) + '</span><input id="set-auto-voice" type="checkbox" class="switch-input" ' + (st.settings.autoVoice ? 'checked' : '') + '></label>' +
            '<label class="switch-row"><span>' + MC.esc(MC.t('toggleSmsReminders')) + '</span><input id="set-sms" type="checkbox" class="switch-input" ' + (st.settings.smsReminders ? 'checked' : '') + '></label>' +
            '<label class="switch-row"><span>' + MC.esc(MC.t('togglePushAlerts')) + '</span><input id="set-push" type="checkbox" class="switch-input" ' + (st.settings.pushAlerts ? 'checked' : '') + '></label>' +
          '</div>' +
        '</section>' +
      '</div>'
    );
  };

  MC.Views.bindSystem = function (user) {
    const profForm = document.getElementById('form-profile');
    if (profForm) {
      profForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const name = (document.getElementById('prof-name').value || '').trim();
        const phone = (document.getElementById('prof-phone').value || '').trim();
        const village = (document.getElementById('prof-village').value || '').trim();
        const blood = (document.getElementById('prof-blood').value || '').trim();
        if (!name) {
          MC.showToast(MC.t('errMissingName'), true);
          return;
        }
        if (!/^\d{10}$/.test(phone)) {
          MC.showToast(MC.t('errInvalidPhone'), true);
          return;
        }
        try {
          await MC.mutateApi('PATCH', '/profile', {
            lang: MC.getLang(),
            fullName: name,
            phone: phone,
            village: village,
            bloodGroup: blood || 'O+'
          });
          MC.showToast(MC.t('savedToast'));
        } catch (err) {
          MC.showToast(err.message, true);
        }
      });
    }

    document.querySelectorAll('[data-set-lang]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        MC.setLang(btn.getAttribute('data-set-lang'));
      });
    });

    const toggleMap = [
      { id: 'set-large-text', key: 'largeText' },
      { id: 'set-high-contrast', key: 'highContrast' },
      { id: 'set-auto-voice', key: 'autoVoice' },
      { id: 'set-sms', key: 'smsReminders' },
      { id: 'set-push', key: 'pushAlerts' }
    ];
    toggleMap.forEach(function (item) {
      const el = document.getElementById(item.id);
      if (el) {
        el.addEventListener('change', function () {
          MC.updateSettings({ [item.key]: el.checked });
        });
      }
    });
  };

  MC.Views.bindCurrent = function (route, user) {
    if (route === 'dashboard') MC.Views.bindDashboards(user);
    else if (['pregnancy', 'vaccination', 'appointments', 'queue', 'records'].indexOf(route) !== -1) MC.Views.bindClinical(user);
    else if (['voice', 'education', 'emergency'].indexOf(route) !== -1) MC.Views.bindCare(user);
    else if (['profile', 'settings'].indexOf(route) !== -1) MC.Views.bindSystem(user);
  };
})();
