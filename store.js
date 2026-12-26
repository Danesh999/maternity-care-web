(function () {
  const MC = (window.MC = window.MC || {});

  const LANG_KEY = 'mc_lang_v2';
  const SETTINGS_KEY = 'mc_settings_v2';
  const TOKEN_KEY = 'mc_auth_token_v2';
  const CHANNEL_NAME = 'maternity_care_sync_v2';

  const DEFAULT_SETTINGS = {
    largeText: false,
    highContrast: false,
    autoVoice: false,
    smsReminders: true,
    pushAlerts: true
  };

  function emptyDbState() {
    return {
      user: null,
      users: [],
      counts: { totalUsers: 0, mothers: 0, doctors: 0, nurses: 0, admins: 0 },
      vitalsHistory: [],
      vaccinations: [],
      appointments: [],
      records: [],
      queue: [],
      homeVisits: [],
      announcements: [],
      emergencies: [],
      emergencyContacts: []
    };
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      return Object.assign({}, DEFAULT_SETTINGS, raw ? JSON.parse(raw) : {});
    } catch (e) {
      return Object.assign({}, DEFAULT_SETTINGS);
    }
  }

  function loadLang() {
    try {
      const val = localStorage.getItem(LANG_KEY);
      return val === 'en' || val === 'kn' ? val : null;
    } catch (e) {
      return null;
    }
  }

  function loadToken() {
    try {
      return localStorage.getItem(TOKEN_KEY) || null;
    } catch (e) {
      return null;
    }
  }

  const state = {
    lang: loadLang(),
    settings: loadSettings(),
    token: loadToken(),
    loadingSession: Boolean(loadToken()),
    db: emptyDbState()
  };

  let channel = null;
  try {
    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = function (ev) {
        if (ev.data && ev.data.type === 'DB_UPDATED' && state.token) {
          MC.refreshDashboard(true);
        }
      };
    }
  } catch (e) {
    // Ignore BroadcastChannel restriction
  }

  const listeners = {};
  MC.on = function (event, fn) {
    listeners[event] = listeners[event] || [];
    listeners[event].push(fn);
  };
  MC.emit = function (event, payload) {
    (listeners[event] || []).forEach(function (fn) {
      try {
        fn(payload);
      } catch (err) {
        console.error(err);
      }
    });
  };

  MC.getState = function () {
    return Object.assign({}, state.db, {
      lang: state.lang,
      settings: state.settings,
      loadingSession: state.loadingSession
    });
  };

  MC.getLang = function () {
    return state.lang || 'en';
  };

  MC.setLang = function (lang) {
    if (lang !== 'en' && lang !== 'kn') return;
    state.lang = lang;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch (e) {}
    MC.emit('lang-changed', lang);
    MC.emit('state-changed', MC.getState());
  };

  MC.updateSettings = function (patch) {
    state.settings = Object.assign({}, state.settings, patch);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
    } catch (e) {}
    MC.emit('state-changed', MC.getState());
  };

  MC.t = function (key, vars) {
    const lang = MC.getLang();
    const dict = (MC.I18N && MC.I18N[lang]) || (MC.I18N && MC.I18N.en) || {};
    let str = dict[key];
    if (str === undefined) {
      str = (MC.I18N && MC.I18N.en && MC.I18N.en[key]) || key;
    }
    if (vars && typeof str === 'string') {
      Object.keys(vars).forEach(function (k) {
        str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), String(vars[k]));
      });
    }
    return str;
  };

  MC.pick = function (val) {
    if (val == null) return '';
    if (typeof val === 'string') return val;
    const lang = MC.getLang();
    return val[lang] || val.en || val.kn || '';
  };

  MC.getCurrentUser = function () {
    return state.db.user || null;
  };

  function mapApiError(code, fallbackMsg) {
    const codeMap = {
      INVALID_ROLE: 'errInvalidRole',
      MISSING_NAME: 'errMissingName',
      INVALID_PHONE: 'errInvalidPhone',
      WEAK_PASSWORD: 'errWeakPassword',
      INVALID_WEEK: 'errInvalidWeek',
      DUPLICATE_PHONE: 'errDuplicatePhone',
      MISSING_PASSWORD: 'errMissingPassword',
      USER_NOT_FOUND: 'errUserNotFound',
      ROLE_MISMATCH: 'errRoleMismatch',
      INVALID_PASSWORD: 'errInvalidPassword',
      UNAUTHORIZED: 'errSessionExpired',
      INVALID_VITALS: 'errInvalidVitals',
      INVALID_NOTICE: 'errNoticeFields',
      INVALID_APPOINTMENT: 'errApptFields',
      INVALID_RECORD: 'errRecordTitle',
      BACKEND_UNREACHABLE: 'errBackendUnreachable'
    };
    if (code && codeMap[code]) return MC.t(codeMap[code]);
    return fallbackMsg || MC.t('errServerGeneric');
  }

  function applyDashboard(dashboard, broadcast) {
    state.db = Object.assign(emptyDbState(), dashboard || {});
    state.loadingSession = false;
    if (broadcast !== false && channel) {
      try {
        channel.postMessage({ type: 'DB_UPDATED', ts: Date.now() });
      } catch (e) {}
    }
    MC.emit('state-changed', MC.getState());
  }

  MC.api = async function (method, apiPath, body) {
    const base = (window.MC_API_BASE || '').replace(/\/+$/, '');
    const url = base + '/api' + (apiPath.startsWith('/') ? apiPath : '/' + apiPath);
    const headers = { 'Content-Type': 'application/json' };
    if (state.token) {
      headers.Authorization = 'Bearer ' + state.token;
    }

    let res;
    try {
      res = await fetch(url, {
        method: method || 'GET',
        headers: headers,
        body: body !== undefined ? JSON.stringify(body) : undefined
      });
    } catch (e) {
      const err = new Error(MC.t('errBackendUnreachable'));
      err.code = 'BACKEND_UNREACHABLE';
      throw err;
    }

    let data = null;
    const text = await res.text();
    try {
      data = text ? JSON.parse(text) : {};
    } catch (e) {
      if (res.status === 404) {
        const err = new Error(MC.t('errBackendUnreachable'));
        err.code = 'BACKEND_UNREACHABLE';
        throw err;
      }
      throw new Error(MC.t('errServerGeneric'));
    }

    if (!res.ok) {
      if (res.status === 401 && state.token && apiPath !== '/auth/login' && apiPath !== '/auth/register') {
        MC.logout(true);
      }
      const err = new Error(mapApiError(data && data.code, data && data.message));
      err.code = (data && data.code) || 'HTTP_' + res.status;
      throw err;
    }

    return data;
  };

  MC.registerUser = async function (payload) {
    const data = await MC.api('POST', '/auth/register', payload);
    state.token = data.token;
    try {
      localStorage.setItem(TOKEN_KEY, data.token);
    } catch (e) {}
    applyDashboard(data.dashboard, true);
    return data.dashboard.user;
  };

  MC.loginUser = async function (payload) {
    const data = await MC.api('POST', '/auth/login', payload);
    state.token = data.token;
    try {
      localStorage.setItem(TOKEN_KEY, data.token);
    } catch (e) {}
    applyDashboard(data.dashboard, true);
    return data.dashboard.user;
  };

  MC.refreshDashboard = async function (silent) {
    if (!state.token) {
      state.loadingSession = false;
      state.db = emptyDbState();
      if (!silent) MC.emit('state-changed', MC.getState());
      return null;
    }
    try {
      const dashboard = await MC.api('GET', '/dashboard');
      applyDashboard(dashboard, false);
      return dashboard;
    } catch (err) {
      state.loadingSession = false;
      if (err.code === 'UNAUTHORIZED') {
        MC.logout(true);
      } else {
        MC.emit('state-changed', MC.getState());
      }
      throw err;
    }
  };

  MC.mutateApi = async function (method, apiPath, body) {
    const data = await MC.api(method, apiPath, body);
    const dashboard = data && data.dashboard ? data.dashboard : data;
    applyDashboard(dashboard, true);
    return data;
  };

  MC.logout = function (silent) {
    state.token = null;
    state.loadingSession = false;
    state.db = emptyDbState();
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch (e) {}
    if (!silent) {
      MC.emit('state-changed', MC.getState());
    }
  };

  MC.restoreSession = async function () {
    if (!state.token) {
      state.loadingSession = false;
      return;
    }
    try {
      await MC.refreshDashboard(false);
    } catch (e) {
      // Handled inside refreshDashboard
    }
  };
})();
