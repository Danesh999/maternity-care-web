(function () {
  const MC = (window.MC = window.MC || {});

  let currentRoute = 'dashboard';
  let drawerOpen = false;
  let currentScreenSpeech = '';

  const NAV_ITEMS = [
    { id: 'dashboard', labelKey: 'navDashboard', icon: 'home' },
    { id: 'pregnancy', labelKey: 'navPregnancy', icon: 'heart' },
    { id: 'vaccination', labelKey: 'navVaccination', icon: 'shield' },
    { id: 'appointments', labelKey: 'navAppointments', icon: 'calendar' },
    { id: 'queue', labelKey: 'navQueue', icon: 'clock' },
    { id: 'records', labelKey: 'navRecords', icon: 'file' },
    { id: 'voice', labelKey: 'navVoice', icon: 'mic' },
    { id: 'education', labelKey: 'navEducation', icon: 'book' },
    { id: 'emergency', labelKey: 'navEmergency', icon: 'alert', danger: true },
    { id: 'profile', labelKey: 'navProfile', icon: 'user' },
    { id: 'settings', labelKey: 'navSettings', icon: 'settings' }
  ];

  function iconSvg(name) {
    const paths = {
      home: '<path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z"/>',
      heart: '<path d="M12 21s-7-4.35-9.33-8.36C.74 9.33 2.5 5 6.5 5c2.2 0 3.7 1.2 4.5 2.4C11.8 6.2 13.3 5 15.5 5c4 0 5.76 4.33 3.83 7.64C19 16.65 12 21 12 21z"/>',
      shield: '<path d="M12 2l8 4v6c0 5-3.5 9.3-8 10-4.5-.7-8-5-8-10V6l8-4zm-1 12l5-5-1.4-1.4L11 11.2 9.4 9.6 8 11l3 3z"/>',
      calendar: '<path d="M7 2v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2H7zm12 8H5v10h14V10z"/>',
      clock: '<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm1 11h-5V7h2v4h3z"/>',
      file: '<path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm8 1.5V8h4.5L14 3.5zM8 12h8v2H8v-2zm0 4h8v2H8v-2z"/>',
      mic: '<path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z"/>',
      book: '<path d="M4 4a2 2 0 0 1 2-2h12v18H6a2 2 0 0 0-2 2V4zm3 2v2h8V6H7zm0 4v2h8v-2H7z"/>',
      alert: '<path d="M12 2L1 21h22L12 2zm1 14h-2v-2h2v2zm0-4h-2V8h2v4z"/>',
      user: '<path d="M12 12a5 5 0 1 0-5-5 5 5 0 0 0 5 5zm0 2c-4.4 0-8 2.2-8 5v2h16v-2c0-2.8-3.6-5-8-5z"/>',
      settings: '<path d="M19.14 12.94a7.43 7.43 0 0 0 .05-.94 7.43 7.43 0 0 0-.05-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.2 7.2 0 0 0-1.63-.94l-.36-2.54a.5.5 0 0 0-.5-.42h-3.84a.5.5 0 0 0-.5.42l-.36 2.54a7.2 7.2 0 0 0-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.71 8.84a.5.5 0 0 0 .12.64l2.03 1.58a7.43 7.43 0 0 0-.05.94 7.43 7.43 0 0 0 .05.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32a.5.5 0 0 0 .6.22l2.39-.96c.5.39 1.05.71 1.63.94l.36 2.54a.5.5 0 0 0 .5.42h3.84a.5.5 0 0 0 .5-.42l.36-2.54c.58-.23 1.13-.55 1.63-.94l2.39.96a.5.5 0 0 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 15.5A3.5 3.5 0 1 1 15.5 12 3.5 3.5 0 0 1 12 15.5z"/>',
      menu: '<path d="M3 6h18v2H3V6zm0 5h18v2H3v-2zm0 5h18v2H3v-2z"/>',
      volume: '<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05A4.47 4.47 0 0 0 16.5 12z"/>',
      logout: '<path d="M16 17v-3H9v-4h7V7l5 5-5 5zM14 2a2 2 0 0 1 2 2v2h-2V4H5v16h9v-2h2v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9z"/>'
    };
    return '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">' + (paths[name] || '') + '</svg>';
  }

  MC.icon = iconSvg;

  MC.esc = function (str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  MC.roleLabel = function (role) {
    const map = {
      mother: 'roleMother',
      doctor: 'roleDoctor',
      nurse: 'roleNurse',
      admin: 'roleAdmin'
    };
    return MC.t(map[role] || 'roleMother');
  };

  MC.showToast = function (msg, isError) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast' + (isError ? ' error' : '');
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3400);
  };

  MC.openModal = function (html) {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.innerHTML = '<div class="modal-box" role="dialog" aria-modal="true">' + html + '</div>';
    root.classList.remove('hidden');
    root.setAttribute('aria-hidden', 'false');
    root.onclick = function (e) {
      if (e.target === root) MC.closeModal();
    };
  };

  MC.closeModal = function () {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.classList.add('hidden');
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML = '';
  };

  MC.navigate = function (route) {
    currentRoute = route;
    drawerOpen = false;
    MC.Voice && MC.Voice.stop();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  MC.setScreenSpeech = function (text) {
    currentScreenSpeech = text || '';
  };

  function applyBodyPrefs() {
    const st = MC.getState();
    document.documentElement.lang = MC.getLang();
    document.title = MC.t('appName');
    document.body.classList.toggle('large-text', Boolean(st.settings.largeText));
    document.body.classList.toggle('high-contrast', Boolean(st.settings.highContrast));
  }

  function renderView(route, user) {
    const views = MC.Views || {};
    if (route === 'dashboard') {
      if (user.role === 'doctor') return views.renderDoctorDashboard(user);
      if (user.role === 'nurse') return views.renderNurseDashboard(user);
      if (user.role === 'admin') return views.renderAdminDashboard(user);
      return views.renderMotherDashboard(user);
    }
    if (route === 'pregnancy') return views.renderPregnancy();
    if (route === 'vaccination') return views.renderVaccination();
    if (route === 'appointments') return views.renderAppointments();
    if (route === 'queue') return views.renderQueue();
    if (route === 'records') return views.renderRecords();
    if (route === 'voice') return views.renderVoice();
    if (route === 'education') return views.renderEducation();
    if (route === 'emergency') return views.renderEmergency();
    if (route === 'profile') return views.renderProfile();
    if (route === 'settings') return views.renderSettings();
    return views.renderMotherDashboard(user);
  }

  function render() {
    applyBodyPrefs();
    const root = document.getElementById('app-root');
    if (!root) return;

    const st = MC.getState();
    if (!st.lang) {
      root.innerHTML = MC.Views.renderLanguageSplash();
      MC.Views.bindLanguageSplash();
      return;
    }

    if (st.loadingSession) {
      root.innerHTML =
        '<div class="splash-shell">' +
          '<div class="splash-card">' +
            '<img class="splash-logo" src="assets/logo.svg" alt="' + MC.esc(MC.t('appName')) + '">' +
            '<p class="splash-subtitle" style="margin-bottom:0">' + MC.esc(MC.t('loadingSessionMsg')) + '</p>' +
          '</div>' +
        '</div>';
      return;
    }

    const user = MC.getCurrentUser();
    if (!user) {
      root.innerHTML = MC.Views.renderAuthScreen();
      MC.Views.bindAuthScreen();
      return;
    }

    const otherLang = MC.getLang() === 'en' ? 'kn' : 'en';
    const switchBtnLabel = MC.getLang() === 'en' ? MC.t('switchToKannadaBtn') : MC.t('selectEnglishBtn');

    const navHtml = NAV_ITEMS.map(function (item) {
      const cls = 'nav-btn' + (currentRoute === item.id ? ' active' : '') + (item.danger ? ' danger' : '');
      return (
        '<button type="button" class="' + cls + '" data-route="' + item.id + '">' +
          '<span class="nav-icon">' + iconSvg(item.icon) + '</span>' +
          '<span>' + MC.esc(MC.t(item.labelKey)) + '</span>' +
        '</button>'
      );
    }).join('');

    currentScreenSpeech = '';
    const viewHtml = renderView(currentRoute, user);

    root.innerHTML =
      '<div class="app-layout">' +
        '<div id="drawer-backdrop" class="drawer-backdrop ' + (drawerOpen ? 'open' : '') + '"></div>' +
        '<aside id="sidebar" class="sidebar ' + (drawerOpen ? 'open' : '') + '">' +
          '<div class="sidebar-brand">' +
            '<img src="assets/logo.svg" alt="' + MC.esc(MC.t('appName')) + '">' +
            '<div>' +
              '<div class="sidebar-brand-title">' + MC.esc(MC.t('appName')) + '</div>' +
              '<div class="sidebar-brand-role">' + MC.esc(MC.pick(user.name)) + '</div>' +
            '</div>' +
          '</div>' +
          '<nav class="nav-list" aria-label="' + MC.esc(MC.t('appName')) + '">' +
            navHtml +
          '</nav>' +
          '<button type="button" id="btn-logout" class="nav-btn">' +
            '<span class="nav-icon">' + iconSvg('logout') + '</span>' +
            '<span>' + MC.esc(MC.t('navLogout')) + '</span>' +
          '</button>' +
        '</aside>' +
        '<div class="main-area">' +
          '<header class="topbar">' +
            '<div class="topbar-left">' +
              '<button type="button" id="btn-mobile-menu" class="mobile-menu-btn" aria-label="' + MC.esc(MC.t('navMenu')) + '">' + iconSvg('menu') + '</button>' +
              '<span class="badge badge-teal">' + MC.esc(MC.roleLabel(user.role)) + '</span>' +
            '</div>' +
            '<div class="topbar-actions">' +
              '<button type="button" id="btn-listen-screen" class="btn btn-soft btn-sm">' +
                iconSvg('volume') +
                '<span>' + MC.esc(MC.t('btnListenScreen')) + '</span>' +
              '</button>' +
              '<button type="button" id="btn-quick-lang" class="btn btn-secondary btn-sm" data-lang="' + otherLang + '">' +
                MC.esc(switchBtnLabel) +
              '</button>' +
              '<button type="button" id="btn-top-sos" class="btn btn-danger btn-sm">' +
                iconSvg('alert') +
                '<span>' + MC.esc(MC.t('navEmergency')) + '</span>' +
              '</button>' +
            '</div>' +
          '</header>' +
          '<main class="page-content">' + viewHtml + '</main>' +
        '</div>' +
      '</div>';

    // Bind global chrome events
    document.querySelectorAll('[data-route]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        MC.navigate(btn.getAttribute('data-route'));
      });
    });

    const menuBtn = document.getElementById('btn-mobile-menu');
    const backdrop = document.getElementById('drawer-backdrop');
    if (menuBtn) {
      menuBtn.addEventListener('click', function () {
        drawerOpen = !drawerOpen;
        document.getElementById('sidebar').classList.toggle('open', drawerOpen);
        backdrop.classList.toggle('open', drawerOpen);
      });
    }
    if (backdrop) {
      backdrop.addEventListener('click', function () {
        drawerOpen = false;
        document.getElementById('sidebar').classList.remove('open');
        backdrop.classList.remove('open');
      });
    }

    const logoutBtn = document.getElementById('btn-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        MC.Voice.stop();
        MC.logout();
        currentRoute = 'dashboard';
      });
    }

    const quickLangBtn = document.getElementById('btn-quick-lang');
    if (quickLangBtn) {
      quickLangBtn.addEventListener('click', function () {
        MC.Voice.stop();
        MC.setLang(quickLangBtn.getAttribute('data-lang'));
      });
    }

    const topSosBtn = document.getElementById('btn-top-sos');
    if (topSosBtn) {
      topSosBtn.addEventListener('click', function () {
        MC.navigate('emergency');
      });
    }

    const listenBtn = document.getElementById('btn-listen-screen');
    if (listenBtn) {
      listenBtn.addEventListener('click', function () {
        if (MC.Voice.isSpeaking()) {
          MC.Voice.stop();
          return;
        }
        const fallbackText = (document.querySelector('.page-header h1') || {}).textContent || MC.t('appName');
        MC.Voice.speak(currentScreenSpeech || fallbackText);
      });
    }

    // View-specific bindings
    if (MC.Views && typeof MC.Views.bindCurrent === 'function') {
      MC.Views.bindCurrent(currentRoute, user);
    }
  }

  MC.render = render;

  MC.on('state-changed', function () {
    render();
  });

  document.addEventListener('DOMContentLoaded', function () {
    render();
    if (typeof MC.restoreSession === 'function') {
      MC.restoreSession();
    }
  });
})();
