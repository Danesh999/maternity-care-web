const crypto = require('crypto');
const { readDb, mutateDb, getAdapter } = require('./storage');

const VALID_ROLES = ['mother', 'doctor', 'nurse', 'admin'];
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return salt + ':' + hash;
}

function verifyPassword(password, stored) {
  if (!stored || stored.indexOf(':') === -1) return false;
  const parts = stored.split(':');
  const salt = parts[0];
  const expectedHex = parts[1];
  const actualBuf = crypto.scryptSync(String(password), salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function signToken(payload, secret) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return body + '.' + sig;
}

function verifyToken(token, secret) {
  if (!token || typeof token !== 'string' || token.indexOf('.') === -1) return null;
  const parts = token.split('.');
  const body = parts[0];
  const sig = parts[1];
  const expectedSig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!parsed || !parsed.uid || (parsed.exp && Date.now() > parsed.exp)) return null;
    return parsed;
  } catch (e) {
    return null;
  }
}

function sanitizeUser(u) {
  if (!u) return null;
  const copy = Object.assign({}, u);
  delete copy.passwordHash;
  return copy;
}

function makeUserId(role) {
  const prefix = { mother: 'MTH', doctor: 'DOC', nurse: 'NRS', admin: 'ADM' }[role] || 'USR';
  return 'MC-' + prefix + '-' + crypto.randomBytes(4).toString('hex').toUpperCase();
}

function computeEdd(week) {
  const w = Math.max(1, Math.min(40, Number(week) || 20));
  const daysLeft = (40 - w) * 7;
  const d = new Date(Date.now() + daysLeft * 86400000);
  return d.toISOString().slice(0, 10);
}

function jsonResponse(status, body) {
  return {
    status: status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS'
    },
    body: body
  };
}

function extractToken(headers) {
  const auth = headers.authorization || headers.Authorization || '';
  if (auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  return null;
}

function findUserByAuth(db, headers) {
  const token = extractToken(headers);
  if (!token) return null;
  const payload = verifyToken(token, db.meta.authSecret);
  if (!payload) return null;
  return db.users.find(function (u) { return u.id === payload.uid; }) || null;
}

function buildDashboardPayload(db, currentUser) {
  const safeUsers = db.users.map(sanitizeUser);
  const mothers = safeUsers.filter(function (u) { return u.role === 'mother'; });
  const doctors = safeUsers.filter(function (u) { return u.role === 'doctor'; });
  const nurses = safeUsers.filter(function (u) { return u.role === 'nurse'; });
  const admins = safeUsers.filter(function (u) { return u.role === 'admin'; });

  return {
    user: sanitizeUser(currentUser),
    users: safeUsers,
    counts: {
      totalUsers: safeUsers.length,
      mothers: mothers.length,
      doctors: doctors.length,
      nurses: nurses.length,
      admins: admins.length
    },
    vitalsHistory: db.vitalsHistory,
    vaccinations: db.vaccinations,
    appointments: db.appointments,
    records: db.records,
    queue: db.queue,
    homeVisits: db.homeVisits,
    announcements: db.announcements,
    emergencies: db.emergencies,
    emergencyContacts: db.emergencyContacts
  };
}

async function handleApiRequest(reqInfo) {
  const method = (reqInfo.method || 'GET').toUpperCase();
  let pathName = (reqInfo.path || '/').split('?')[0];
  pathName = pathName.replace(/^\/\.netlify\/functions\/api/, '').replace(/^\/api/, '');
  if (!pathName.startsWith('/')) pathName = '/' + pathName;

  if (method === 'OPTIONS') {
    return jsonResponse(204, {});
  }

  let body = {};
  if (reqInfo.body) {
    if (typeof reqInfo.body === 'string') {
      try {
        body = JSON.parse(reqInfo.body);
      } catch (e) {
        return jsonResponse(400, { code: 'INVALID_JSON', message: 'Invalid JSON request body.' });
      }
    } else if (typeof reqInfo.body === 'object') {
      body = reqInfo.body;
    }
  }

  const headers = reqInfo.headers || {};

  try {
    // Health check
    if (method === 'GET' && (pathName === '/health' || pathName === '/')) {
      const adapter = getAdapter();
      const db = await readDb();
      return jsonResponse(200, {
        ok: true,
        storage: adapter.name,
        userCount: db.users.length,
        timestamp: new Date().toISOString()
      });
    }

    // Register
    if (method === 'POST' && pathName === '/auth/register') {
      const role = String(body.role || '').trim().toLowerCase();
      const fullName = String(body.fullName || '').trim();
      const phone = String(body.phone || '').trim();
      const password = String(body.password || '');
      const village = String(body.village || '').trim();
      const bloodGroup = String(body.bloodGroup || 'O+').trim();
      const specialty = String(body.specialty || '').trim();
      const pregWeek = parseInt(body.pregnancyWeek, 10);

      if (VALID_ROLES.indexOf(role) === -1) {
        return jsonResponse(400, { code: 'INVALID_ROLE', message: 'Invalid role selected.' });
      }
      if (!fullName || fullName.length < 2) {
        return jsonResponse(400, { code: 'MISSING_NAME', message: 'Full name is required.' });
      }
      if (!/^\d{10}$/.test(phone)) {
        return jsonResponse(400, { code: 'INVALID_PHONE', message: 'Valid 10-digit mobile number is required.' });
      }
      if (password.length < 6) {
        return jsonResponse(400, { code: 'WEAK_PASSWORD', message: 'Password must be at least 6 characters.' });
      }
      if (role === 'mother' && (isNaN(pregWeek) || pregWeek < 1 || pregWeek > 40)) {
        return jsonResponse(400, { code: 'INVALID_WEEK', message: 'Pregnancy week must be between 1 and 40.' });
      }

      const result = await mutateDb(function (db) {
        const duplicate = db.users.find(function (u) { return u.phone === phone; });
        if (duplicate) {
          return { error: jsonResponse(409, { code: 'DUPLICATE_PHONE', message: 'This mobile number is already registered.' }) };
        }

        const weekVal = role === 'mother' ? pregWeek : 0;
        const trimester = weekVal <= 12 ? 1 : weekVal <= 27 ? 2 : 3;
        const nowIso = new Date().toISOString();

        const newUser = {
          id: makeUserId(role),
          role: role,
          name: { en: fullName, kn: fullName },
          phone: phone,
          passwordHash: hashPassword(password),
          village: { en: village || 'Ramanagara PHC', kn: village || 'ರಾಮನಗರ ಪ್ರಾಥಮಿಕ ಆರೋಗ್ಯ ಕೇಂದ್ರ' },
          bloodGroup: bloodGroup || 'O+',
          specialty: specialty ? { en: specialty, kn: specialty } : null,
          pregnancyWeek: weekVal,
          trimester: role === 'mother' ? trimester : 0,
          edd: role === 'mother' ? computeEdd(weekVal) : '',
          highRisk: false,
          riskReason: null,
          hemoglobin: role === 'mother' ? 11.4 : null,
          bp: role === 'mother' ? '118/76' : null,
          weightKg: role === 'mother' ? 58 : null,
          waterGlasses: 0,
          kicksToday: 0,
          ironTakenToday: false,
          createdAt: nowIso
        };

        db.users.push(newUser);
        if (role === 'mother') {
          db.vitalsHistory.push({
            userId: newUser.id,
            week: weekVal,
            weight: newUser.weightKg,
            bpSys: 118,
            bpDia: 76,
            hb: newUser.hemoglobin,
            date: nowIso.slice(0, 10)
          });
        }

        const token = signToken(
          { uid: newUser.id, role: newUser.role, exp: Date.now() + TOKEN_TTL_MS },
          db.meta.authSecret
        );

        return {
          response: jsonResponse(201, {
            token: token,
            dashboard: buildDashboardPayload(db, newUser)
          })
        };
      });

      if (result.error) return result.error;
      return result.response;
    }

    // Login
    if (method === 'POST' && pathName === '/auth/login') {
      const role = String(body.role || '').trim().toLowerCase();
      const phone = String(body.phone || '').trim();
      const password = String(body.password || '');

      if (!/^\d{10}$/.test(phone)) {
        return jsonResponse(400, { code: 'INVALID_PHONE', message: 'Valid 10-digit mobile number is required.' });
      }
      if (!password) {
        return jsonResponse(400, { code: 'MISSING_PASSWORD', message: 'Password is required.' });
      }

      const db = await readDb();
      const user = db.users.find(function (u) { return u.phone === phone; });
      if (!user) {
        return jsonResponse(401, { code: 'USER_NOT_FOUND', message: 'No account found with this mobile number.' });
      }
      if (role && user.role !== role) {
        return jsonResponse(403, { code: 'ROLE_MISMATCH', message: 'Account role does not match selected role.' });
      }
      if (!verifyPassword(password, user.passwordHash)) {
        return jsonResponse(401, { code: 'INVALID_PASSWORD', message: 'Incorrect password.' });
      }

      const token = signToken(
        { uid: user.id, role: user.role, exp: Date.now() + TOKEN_TTL_MS },
        db.meta.authSecret
      );

      return jsonResponse(200, {
        token: token,
        dashboard: buildDashboardPayload(db, user)
      });
    }

    // Authenticated endpoints
    const currentDb = await readDb();
    const authUser = findUserByAuth(currentDb, headers);
    if (!authUser) {
      return jsonResponse(401, { code: 'UNAUTHORIZED', message: 'Authentication required. Please sign in again.' });
    }

    if (method === 'GET' && (pathName === '/auth/me' || pathName === '/dashboard')) {
      return jsonResponse(200, buildDashboardPayload(currentDb, authUser));
    }

    if (method === 'GET' && pathName === '/users') {
      const roleFilter = (reqInfo.query && reqInfo.query.role) || '';
      const users = currentDb.users
        .filter(function (u) { return !roleFilter || u.role === roleFilter; })
        .map(sanitizeUser);
      return jsonResponse(200, { users: users });
    }

    if (method === 'PATCH' && pathName === '/profile') {
      const updated = await mutateDb(function (db) {
        const u = db.users.find(function (x) { return x.id === authUser.id; });
        if (!u) return null;
        const lang = body.lang === 'kn' ? 'kn' : 'en';
        if (body.fullName) {
          const nm = String(body.fullName).trim();
          u.name = Object.assign({}, u.name, { [lang]: nm });
        }
        if (body.village !== undefined) {
          const vl = String(body.village).trim();
          u.village = Object.assign({}, u.village, { [lang]: vl });
        }
        if (body.phone && /^\d{10}$/.test(String(body.phone).trim())) {
          const newPhone = String(body.phone).trim();
          const taken = db.users.find(function (x) { return x.phone === newPhone && x.id !== u.id; });
          if (taken) return { error: jsonResponse(409, { code: 'DUPLICATE_PHONE', message: 'Mobile number already in use.' }) };
          u.phone = newPhone;
        }
        if (body.bloodGroup) u.bloodGroup = String(body.bloodGroup).trim();
        if (body.pregnancyWeek !== undefined && u.role === 'mother') {
          const wk = parseInt(body.pregnancyWeek, 10);
          if (wk >= 1 && wk <= 40) {
            u.pregnancyWeek = wk;
            u.trimester = wk <= 12 ? 1 : wk <= 27 ? 2 : 3;
            u.edd = computeEdd(wk);
          }
        }
        return { dashboard: buildDashboardPayload(db, u) };
      });
      if (!updated) return jsonResponse(404, { code: 'USER_NOT_FOUND', message: 'User not found.' });
      if (updated.error) return updated.error;
      return jsonResponse(200, updated.dashboard);
    }

    if (method === 'PATCH' && pathName === '/mother/wellness') {
      const updated = await mutateDb(function (db) {
        const u = db.users.find(function (x) { return x.id === authUser.id; });
        if (!u) return null;
        if (body.action === 'water') u.waterGlasses = Math.min(12, (u.waterGlasses || 0) + 1);
        else if (body.action === 'kick') u.kicksToday = (u.kicksToday || 0) + 1;
        else if (body.action === 'iron') u.ironTakenToday = !u.ironTakenToday;
        return buildDashboardPayload(db, u);
      });
      return jsonResponse(200, updated);
    }

    // Doctor/Nurse toggle risk
    const riskMatch = pathName.match(/^\/patients\/([^/]+)\/risk$/);
    if (method === 'POST' && riskMatch) {
      if (authUser.role !== 'doctor' && authUser.role !== 'nurse' && authUser.role !== 'admin') {
        return jsonResponse(403, { code: 'FORBIDDEN', message: 'Clinical staff role required.' });
      }
      const targetId = decodeURIComponent(riskMatch[1]);
      const updated = await mutateDb(function (db) {
        const target = db.users.find(function (x) { return x.id === targetId; });
        if (!target) return null;
        target.highRisk = typeof body.highRisk === 'boolean' ? body.highRisk : !target.highRisk;
        if (body.riskReason) target.riskReason = { en: String(body.riskReason), kn: String(body.riskReason) };
        else if (!target.highRisk) target.riskReason = null;
        const me = db.users.find(function (x) { return x.id === authUser.id; });
        return buildDashboardPayload(db, me);
      });
      if (!updated) return jsonResponse(404, { code: 'USER_NOT_FOUND', message: 'Patient not found.' });
      return jsonResponse(200, updated);
    }

    // Nurse/Doctor home visit vitals
    if (method === 'POST' && pathName === '/home-visits') {
      if (authUser.role !== 'nurse' && authUser.role !== 'doctor' && authUser.role !== 'admin') {
        return jsonResponse(403, { code: 'FORBIDDEN', message: 'Clinical staff role required.' });
      }
      const motherId = String(body.motherId || '');
      const bp = String(body.bp || '').trim();
      const hb = parseFloat(body.hb);
      const fhr = String(body.fhr || '144').trim();
      const weight = parseFloat(body.weight);
      if (!motherId || !bp || isNaN(hb) || isNaN(weight)) {
        return jsonResponse(400, { code: 'INVALID_VITALS', message: 'Valid mother, BP, hemoglobin, and weight are required.' });
      }
      const parts = bp.split('/');
      const sys = parseInt(parts[0], 10) || 120;
      const dia = parseInt(parts[1], 10) || 80;
      const flagged = sys >= 140 || dia >= 90 || hb < 10.0;

      const updated = await mutateDb(function (db) {
        const mother = db.users.find(function (u) { return u.id === motherId && u.role === 'mother'; });
        if (!mother) return null;
        mother.bp = bp;
        mother.hemoglobin = hb;
        mother.weightKg = weight;
        mother.highRisk = flagged;
        if (flagged) {
          mother.riskReason = {
            en: 'BP ' + bp + ', Hb ' + hb + ' g/dL',
            kn: 'ರಕ್ತದೊತ್ತಡ ' + bp + ', ಹಿಮೋಗ್ಲೋಬಿನ್ ' + hb + ' g/dL'
          };
        } else {
          mother.riskReason = null;
        }
        const today = new Date().toISOString().slice(0, 10);
        db.homeVisits.unshift({
          id: 'hv_' + Date.now(),
          motherId: mother.id,
          motherName: mother.name,
          village: mother.village,
          recordedBy: authUser.name,
          bp: bp,
          hb: String(hb),
          fhr: fhr,
          weight: weight,
          status: flagged ? 'flagged' : 'normal',
          date: today
        });
        db.vitalsHistory.push({
          userId: mother.id,
          week: mother.pregnancyWeek || 20,
          weight: weight,
          bpSys: sys,
          bpDia: dia,
          hb: hb,
          date: today
        });
        const me = db.users.find(function (x) { return x.id === authUser.id; });
        return { flagged: flagged, dashboard: buildDashboardPayload(db, me) };
      });
      if (!updated) return jsonResponse(404, { code: 'USER_NOT_FOUND', message: 'Mother not found.' });
      return jsonResponse(201, updated);
    }

    // Announcements (Admin / Clinical)
    if (method === 'POST' && pathName === '/announcements') {
      const title = String(body.title || '').trim();
      const text = String(body.body || '').trim();
      if (!title || !text) {
        return jsonResponse(400, { code: 'INVALID_NOTICE', message: 'Title and message are required.' });
      }
      const updated = await mutateDb(function (db) {
        db.announcements.unshift({
          id: 'ann_' + Date.now(),
          title: { en: title, kn: title },
          body: { en: text, kn: text },
          authorName: authUser.name,
          date: new Date().toISOString().slice(0, 10)
        });
        const me = db.users.find(function (x) { return x.id === authUser.id; });
        return buildDashboardPayload(db, me);
      });
      return jsonResponse(201, updated);
    }

    // Vaccinations
    const vacMatch = pathName.match(/^\/vaccinations\/([^/]+)$/);
    if (method === 'PATCH' && vacMatch) {
      const vid = decodeURIComponent(vacMatch[1]);
      const updated = await mutateDb(function (db) {
        const v = db.vaccinations.find(function (x) { return x.id === vid; });
        if (!v) return null;
        v.status = 'completed';
        v.completedDate = new Date().toISOString().slice(0, 10);
        const me = db.users.find(function (x) { return x.id === authUser.id; });
        return buildDashboardPayload(db, me);
      });
      if (!updated) return jsonResponse(404, { code: 'NOT_FOUND', message: 'Vaccination not found.' });
      return jsonResponse(200, updated);
    }

    // Appointments
    if (method === 'POST' && pathName === '/appointments') {
      const type = String(body.type || '').trim();
      const date = String(body.date || '').trim();
      const slot = String(body.slot || '').trim();
      if (!type || !date || !slot) {
        return jsonResponse(400, { code: 'INVALID_APPOINTMENT', message: 'Purpose, date, and slot are required.' });
      }
      const updated = await mutateDb(function (db) {
        db.appointments.unshift({
          id: 'apt_' + Date.now(),
          userId: authUser.id,
          patientName: authUser.name,
          doctorName: body.doctorName || { en: 'Clinic Doctor', kn: 'ಆರೋಗ್ಯ ಕೇಂದ್ರದ ವೈದ್ಯರು' },
          clinic: body.clinic || authUser.village,
          type: { en: type, kn: type },
          date: date,
          slot: slot,
          status: 'confirmed'
        });
        const me = db.users.find(function (x) { return x.id === authUser.id; });
        return buildDashboardPayload(db, me);
      });
      return jsonResponse(201, updated);
    }

    const aptMatch = pathName.match(/^\/appointments\/([^/]+)$/);
    if (method === 'DELETE' && aptMatch) {
      const aid = decodeURIComponent(aptMatch[1]);
      const updated = await mutateDb(function (db) {
        db.appointments = db.appointments.filter(function (a) { return a.id !== aid; });
        const me = db.users.find(function (x) { return x.id === authUser.id; });
        return buildDashboardPayload(db, me);
      });
      return jsonResponse(200, updated);
    }

    // Queue
    if (method === 'POST' && pathName === '/queue') {
      const priority = body.priority === 'urgent' ? 'urgent' : 'normal';
      const updated = await mutateDb(function (db) {
        const num = db.meta.nextTokenNum++;
        const token = (priority === 'urgent' ? 'U-' : 'A-') + num;
        const hasServing = db.queue.some(function (q) { return q.status === 'serving'; });
        const item = {
          id: 'q_' + Date.now(),
          userId: authUser.id,
          token: token,
          patientName: authUser.name,
          reason: priority === 'urgent'
            ? { en: 'Urgent Maternal Care', kn: 'ತುರ್ತು ತಾಯಂದಿರ ಆರೈಕೆ' }
            : { en: 'ANC Consultation', kn: 'ಗರ್ಭಿಣಿ ತಪಾಸಣೆ' },
          priority: priority,
          status: hasServing ? 'waiting' : 'serving',
          time: new Date().toTimeString().slice(0, 5)
        };
        if (priority === 'urgent') db.queue.unshift(item);
        else db.queue.push(item);
        const me = db.users.find(function (x) { return x.id === authUser.id; });
        return { token: token, dashboard: buildDashboardPayload(db, me) };
      });
      return jsonResponse(201, updated);
    }

    if (method === 'POST' && pathName === '/queue/advance') {
      const updated = await mutateDb(function (db) {
        const servingIdx = db.queue.findIndex(function (q) { return q.status === 'serving'; });
        if (servingIdx !== -1) db.queue.splice(servingIdx, 1);
        const nextUrgent = db.queue.findIndex(function (q) { return q.status === 'waiting' && q.priority === 'urgent'; });
        const nextIdx = nextUrgent !== -1 ? nextUrgent : db.queue.findIndex(function (q) { return q.status === 'waiting'; });
        if (nextIdx !== -1) db.queue[nextIdx].status = 'serving';
        const me = db.users.find(function (x) { return x.id === authUser.id; });
        return buildDashboardPayload(db, me);
      });
      return jsonResponse(200, updated);
    }

    // Medical Records
    if (method === 'POST' && pathName === '/records') {
      const title = String(body.title || '').trim();
      const cat = String(body.category || 'lab').trim();
      const summary = String(body.summary || '').trim();
      if (!title) {
        return jsonResponse(400, { code: 'INVALID_RECORD', message: 'Record title is required.' });
      }
      const defaultImg = cat === 'scan'
        ? 'assets/sample-ultrasound-scan.svg'
        : cat === 'prescription'
          ? 'assets/sample-prescription.svg'
          : 'assets/sample-blood-report.svg';

      const updated = await mutateDb(function (db) {
        db.records.unshift({
          id: 'rec_' + Date.now(),
          userId: authUser.id,
          patientId: body.patientId || authUser.id,
          title: { en: title, kn: title },
          category: cat,
          date: new Date().toISOString().slice(0, 10),
          uploadedBy: authUser.name,
          summary: { en: summary || title, kn: summary || title },
          image: body.image || defaultImg,
          doctorReviewed: authUser.role === 'doctor'
        });
        const me = db.users.find(function (x) { return x.id === authUser.id; });
        return buildDashboardPayload(db, me);
      });
      return jsonResponse(201, updated);
    }

    // Emergencies
    if (method === 'POST' && pathName === '/emergencies') {
      const updated = await mutateDb(function (db) {
        db.emergencies.unshift({
          id: 'em_' + Date.now(),
          userId: authUser.id,
          userName: authUser.name,
          village: authUser.village,
          phone: authUser.phone,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          createdAt: new Date().toISOString()
        });
        const me = db.users.find(function (x) { return x.id === authUser.id; });
        return buildDashboardPayload(db, me);
      });
      return jsonResponse(201, updated);
    }

    return jsonResponse(404, { code: 'NOT_FOUND', message: 'API endpoint not found: ' + pathName });
  } catch (err) {
    return jsonResponse(500, {
      code: 'SERVER_ERROR',
      message: err && err.message ? err.message : 'Internal server error'
    });
  }
}

module.exports = {
  handleApiRequest,
  hashPassword,
  verifyPassword
};
