(function () {
  const MC = (window.MC = window.MC || {});
  MC.Views = MC.Views || {};

  let authTab = 'signin';
  let authError = '';
  let authSuccess = '';
  let isSubmitting = false;

  MC.Views.renderLanguageSplash = function () {
    return (
      '<div class="splash-shell">' +
        '<div class="splash-card">' +
          '<img class="splash-logo" src="assets/logo.svg" alt="Maternity Care">' +
          '<h1 class="splash-title">Maternity Care • ಮಾತೃ ಆರೈಕೆ</h1>' +
          '<p class="splash-subtitle">Choose your preferred language • ನಿಮ್ಮ ಆದ್ಯತೆಯ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ</p>' +
          '<div class="lang-grid">' +
            '<button type="button" class="lang-choice-card" data-choose-lang="en">' +
              '<span class="lang-badge">EN</span>' +
              '<span class="lang-choice-title">English</span>' +
              '<span class="lang-choice-desc">Continue completely in English</span>' +
            '</button>' +
            '<button type="button" class="lang-choice-card" data-choose-lang="kn">' +
              '<span class="lang-badge">ಕ</span>' +
              '<span class="lang-choice-title">ಕನ್ನಡ</span>' +
              '<span class="lang-choice-desc">ಸಂಪೂರ್ಣವಾಗಿ ಕನ್ನಡದಲ್ಲಿ ಮುಂದುವರಿಸಿ</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  };

  MC.Views.bindLanguageSplash = function () {
    document.querySelectorAll('[data-choose-lang]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        MC.setLang(btn.getAttribute('data-choose-lang'));
      });
    });
  };

  MC.Views.renderAuthScreen = function () {
    const otherLang = MC.getLang() === 'en' ? 'kn' : 'en';
    const langBtnText = MC.getLang() === 'en' ? MC.t('switchToKannadaBtn') : MC.t('selectEnglishBtn');

    const roleOptions =
      '<option value="mother">' + MC.esc(MC.t('roleMother')) + '</option>' +
      '<option value="doctor">' + MC.esc(MC.t('roleDoctor')) + '</option>' +
      '<option value="nurse">' + MC.esc(MC.t('roleNurse')) + '</option>' +
      '<option value="admin">' + MC.esc(MC.t('roleAdmin')) + '</option>';

    const signInForm =
      '<form id="form-signin" novalidate>' +
        '<div class="field">' +
          '<label for="signin-role">' + MC.esc(MC.t('labelRole')) + '</label>' +
          '<select id="signin-role" class="select">' + roleOptions + '</select>' +
        '</div>' +
        '<div class="field">' +
          '<label for="signin-phone">' + MC.esc(MC.t('labelPhone')) + '</label>' +
          '<input id="signin-phone" class="input" type="tel" maxlength="10" autocomplete="tel" placeholder="' + MC.esc(MC.t('placeholderPhone')) + '">' +
        '</div>' +
        '<div class="field">' +
          '<label for="signin-password">' + MC.esc(MC.t('labelPassword')) + '</label>' +
          '<input id="signin-password" class="input" type="password" autocomplete="current-password" placeholder="' + MC.esc(MC.t('placeholderPassword')) + '">' +
        '</div>' +
        '<button type="submit" class="btn btn-primary btn-lg" style="width:100%" ' + (isSubmitting ? 'disabled' : '') + '>' +
          MC.esc(isSubmitting ? MC.t('btnSubmitting') : MC.t('btnSignIn')) +
        '</button>' +
      '</form>';

    const registerForm =
      '<form id="form-register" novalidate>' +
        '<div class="field">' +
          '<label for="reg-role">' + MC.esc(MC.t('labelRole')) + '</label>' +
          '<select id="reg-role" class="select">' + roleOptions + '</select>' +
        '</div>' +
        '<div class="field">' +
          '<label for="reg-name">' + MC.esc(MC.t('labelFullName')) + '</label>' +
          '<input id="reg-name" class="input" type="text" autocomplete="name" placeholder="' + MC.esc(MC.t('placeholderFullName')) + '">' +
        '</div>' +
        '<div class="grid-2">' +
          '<div class="field">' +
            '<label for="reg-phone">' + MC.esc(MC.t('labelPhone')) + '</label>' +
            '<input id="reg-phone" class="input" type="tel" maxlength="10" autocomplete="tel" placeholder="' + MC.esc(MC.t('placeholderPhone')) + '">' +
          '</div>' +
          '<div class="field">' +
            '<label for="reg-blood">' + MC.esc(MC.t('labelBloodGroup')) + '</label>' +
            '<select id="reg-blood" class="select">' +
              '<option value="O+">O+</option><option value="A+">A+</option>' +
              '<option value="B+">B+</option><option value="AB+">AB+</option>' +
              '<option value="O-">O-</option><option value="A-">A-</option>' +
              '<option value="B-">B-</option><option value="AB-">AB-</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="grid-2">' +
          '<div class="field">' +
            '<label for="reg-password">' + MC.esc(MC.t('labelPassword')) + '</label>' +
            '<input id="reg-password" class="input" type="password" autocomplete="new-password" placeholder="' + MC.esc(MC.t('placeholderPassword')) + '">' +
          '</div>' +
          '<div class="field">' +
            '<label for="reg-confirm-password">' + MC.esc(MC.t('labelConfirmPassword')) + '</label>' +
            '<input id="reg-confirm-password" class="input" type="password" autocomplete="new-password" placeholder="' + MC.esc(MC.t('placeholderConfirmPassword')) + '">' +
          '</div>' +
        '</div>' +
        '<div class="grid-2">' +
          '<div class="field">' +
            '<label for="reg-village">' + MC.esc(MC.t('labelVillage')) + '</label>' +
            '<input id="reg-village" class="input" type="text" placeholder="' + MC.esc(MC.t('placeholderVillage')) + '">' +
          '</div>' +
          '<div class="field" id="reg-week-wrap">' +
            '<label for="reg-week">' + MC.esc(MC.t('labelPregWeek')) + '</label>' +
            '<input id="reg-week" class="input" type="number" min="1" max="40" value="20">' +
          '</div>' +
          '<div class="field hidden" id="reg-specialty-wrap">' +
            '<label for="reg-specialty">' + MC.esc(MC.t('labelSpecialty')) + '</label>' +
            '<input id="reg-specialty" class="input" type="text" placeholder="' + MC.esc(MC.t('placeholderSpecialty')) + '">' +
          '</div>' +
        '</div>' +
        '<button type="submit" class="btn btn-primary btn-lg" style="width:100%" ' + (isSubmitting ? 'disabled' : '') + '>' +
          MC.esc(isSubmitting ? MC.t('btnSubmitting') : MC.t('btnCreateAccount')) +
        '</button>' +
      '</form>';

    return (
      '<div class="auth-shell">' +
        '<section class="auth-hero">' +
          '<div class="auth-hero-top">' +
            '<div class="auth-brand">' +
              '<img src="assets/logo.svg" alt="' + MC.esc(MC.t('appName')) + '">' +
              '<div>' +
                '<div style="font-weight:800;font-size:1.2rem">' + MC.esc(MC.t('appName')) + '</div>' +
                '<div style="font-size:0.86rem;color:#ccfbf1">' + MC.esc(MC.t('appSubtitle')) + '</div>' +
              '</div>' +
            '</div>' +
            '<button type="button" id="auth-lang-btn" class="btn btn-secondary btn-sm" data-lang="' + otherLang + '">' + MC.esc(langBtnText) + '</button>' +
          '</div>' +
          '<h1>' + MC.esc(MC.t('loginTitle')) + '</h1>' +
          '<p>' + MC.esc(MC.t('appTagline')) + '</p>' +
          '<div style="font-weight:700;margin-bottom:6px">' + MC.esc(MC.t('authInfoHeading')) + '</div>' +
          '<div style="font-size:0.9rem;color:#ccfbf1;margin-bottom:16px">' + MC.esc(MC.t('authInfoSubheading')) + '</div>' +
          '<div class="stack" style="gap:10px">' +
            '<div class="demo-card" style="cursor:default">' + MC.esc(MC.t('authFeature1')) + '</div>' +
            '<div class="demo-card" style="cursor:default">' + MC.esc(MC.t('authFeature2')) + '</div>' +
            '<div class="demo-card" style="cursor:default">' + MC.esc(MC.t('authFeature3')) + '</div>' +
          '</div>' +
        '</section>' +
        '<section class="card">' +
          '<p class="card-subtitle">' + MC.esc(MC.t('loginSubtitle')) + '</p>' +
          '<div class="tabs">' +
            '<button type="button" class="tab-btn ' + (authTab === 'signin' ? 'active' : '') + '" data-auth-tab="signin">' + MC.esc(MC.t('tabSignIn')) + '</button>' +
            '<button type="button" class="tab-btn ' + (authTab === 'register' ? 'active' : '') + '" data-auth-tab="register">' + MC.esc(MC.t('tabRegister')) + '</button>' +
          '</div>' +
          (authError ? '<div class="form-error" role="alert">' + MC.esc(authError) + '</div>' : '') +
          (authSuccess ? '<div class="badge badge-green" style="display:block;padding:10px 14px;border-radius:12px;margin-bottom:14px">' + MC.esc(authSuccess) + '</div>' : '') +
          (authTab === 'signin' ? signInForm : registerForm) +
        '</section>' +
      '</div>'
    );
  };

  MC.Views.bindAuthScreen = function () {
    const langBtn = document.getElementById('auth-lang-btn');
    if (langBtn) {
      langBtn.addEventListener('click', function () {
        authError = '';
        authSuccess = '';
        MC.setLang(langBtn.getAttribute('data-lang'));
      });
    }

    document.querySelectorAll('[data-auth-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        authTab = btn.getAttribute('data-auth-tab');
        authError = '';
        authSuccess = '';
        MC.render();
      });
    });

    const signInForm = document.getElementById('form-signin');
    if (signInForm) {
      signInForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const role = document.getElementById('signin-role').value;
        const phone = (document.getElementById('signin-phone').value || '').trim();
        const password = document.getElementById('signin-password').value || '';

        if (!/^\d{10}$/.test(phone)) {
          authError = MC.t('errInvalidPhone');
          MC.render();
          return;
        }
        if (!password) {
          authError = MC.t('errMissingPassword');
          MC.render();
          return;
        }

        authError = '';
        authSuccess = '';
        isSubmitting = true;
        MC.render();
        try {
          const user = await MC.loginUser({ role: role, phone: phone, password: password });
          isSubmitting = false;
          MC.showToast(MC.t('msgWelcomeBack', { name: MC.pick(user.name) }));
        } catch (err) {
          isSubmitting = false;
          authError = err.message || MC.t('errServerGeneric');
          MC.render();
        }
      });
    }

    const regRole = document.getElementById('reg-role');
    const weekWrap = document.getElementById('reg-week-wrap');
    const specWrap = document.getElementById('reg-specialty-wrap');
    if (regRole && weekWrap && specWrap) {
      const syncRoleFields = function () {
        const isMother = regRole.value === 'mother';
        weekWrap.classList.toggle('hidden', !isMother);
        specWrap.classList.toggle('hidden', isMother);
      };
      regRole.addEventListener('change', syncRoleFields);
      syncRoleFields();
    }

    const regForm = document.getElementById('form-register');
    if (regForm) {
      regForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const role = document.getElementById('reg-role').value;
        const name = (document.getElementById('reg-name').value || '').trim();
        const phone = (document.getElementById('reg-phone').value || '').trim();
        const blood = document.getElementById('reg-blood').value;
        const password = document.getElementById('reg-password').value || '';
        const confirmPassword = document.getElementById('reg-confirm-password').value || '';
        const village = (document.getElementById('reg-village').value || '').trim();
        const specialty = (document.getElementById('reg-specialty').value || '').trim();
        const weekVal = parseInt(document.getElementById('reg-week').value, 10);

        if (!name || name.length < 2) {
          authError = MC.t('errMissingName');
          MC.render();
          return;
        }
        if (!/^\d{10}$/.test(phone)) {
          authError = MC.t('errInvalidPhone');
          MC.render();
          return;
        }
        if (password.length < 6) {
          authError = MC.t('errWeakPassword');
          MC.render();
          return;
        }
        if (password !== confirmPassword) {
          authError = MC.t('errPasswordMismatch');
          MC.render();
          return;
        }
        if (role === 'mother' && (isNaN(weekVal) || weekVal < 1 || weekVal > 40)) {
          authError = MC.t('errInvalidWeek');
          MC.render();
          return;
        }

        authError = '';
        authSuccess = '';
        isSubmitting = true;
        MC.render();
        try {
          const user = await MC.registerUser({
            role: role,
            fullName: name,
            phone: phone,
            password: password,
            bloodGroup: blood,
            village: village,
            specialty: specialty,
            pregnancyWeek: role === 'mother' ? weekVal : 0
          });
          isSubmitting = false;
          MC.showToast(MC.t('msgRegistered', { name: MC.pick(user.name), id: user.id }));
        } catch (err) {
          isSubmitting = false;
          authError = err.message || MC.t('errServerGeneric');
          MC.render();
        }
      });
    }
  };
})();
