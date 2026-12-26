const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DEFAULT_DB_PATH = process.env.MC_DB_PATH || path.join(__dirname, '..', 'data', 'maternity-care-db.json');

function createInitialDb() {
  return {
    meta: {
      authSecret: process.env.MC_AUTH_SECRET || crypto.randomBytes(32).toString('hex'),
      nextTokenNum: 101,
      createdAt: new Date().toISOString()
    },
    users: [],
    vitalsHistory: [],
    vaccinations: [
      {
        id: 'vac_1',
        ageGroup: { en: 'At Birth', kn: 'ಜನನದ ಸಮಯದಲ್ಲಿ' },
        name: { en: 'BCG, OPV-0 & Hepatitis B', kn: 'ಬಿಸಿಜಿ, ಒಪಿವಿ-೦ ಮತ್ತು ಹೆಪಟೈಟಿಸ್ ಬಿ' },
        dueDate: '2026-09-12',
        completedDate: '',
        status: 'upcoming',
        notes: { en: 'Administer at delivery facility', kn: 'ಹೆರಿಗೆ ಆಸ್ಪತ್ರೆಯಲ್ಲಿ ನೀಡಬೇಕು' }
      },
      {
        id: 'vac_2',
        ageGroup: { en: '6 Weeks', kn: '೬ ವಾರಗಳು' },
        name: { en: 'Pentavalent-1, OPV-1, Rotavirus-1, PCV-1', kn: 'ಪೆಂಟಾವೆಲೆಂಟ್-೧, ಒಪಿವಿ-೧, ರೋಟಾವೈರಸ್-೧, ಪಿಸಿವಿ-೧' },
        dueDate: '2026-10-24',
        completedDate: '',
        status: 'scheduled',
        notes: { en: 'Primary immunization round', kn: 'ಪ್ರಾಥಮಿಕ ಲಸಿಕಾ ಸುತ್ತು' }
      },
      {
        id: 'vac_3',
        ageGroup: { en: '10 Weeks', kn: '೧೦ ವಾರಗಳು' },
        name: { en: 'Pentavalent-2, OPV-2, Rotavirus-2', kn: 'ಪೆಂಟಾವೆಲೆಂಟ್-೨, ಒಪಿವಿ-೨, ರೋಟಾವೈರಸ್-೨' },
        dueDate: '2026-11-21',
        completedDate: '',
        status: 'scheduled',
        notes: { en: 'Second immunization round', kn: 'ಎರಡನೇ ಲಸಿಕಾ ಸುತ್ತು' }
      },
      {
        id: 'vac_4',
        ageGroup: { en: '14 Weeks', kn: '೧೪ ವಾರಗಳು' },
        name: { en: 'Pentavalent-3, OPV-3, fIPV-2, PCV-2', kn: 'ಪೆಂಟಾವೆಲೆಂಟ್-೩, ಒಪಿವಿ-೩, ಎಫ್‌ಐಪಿವಿ-೨, ಪಿಸಿವಿ-೨' },
        dueDate: '2026-12-28',
        completedDate: '',
        status: 'scheduled',
        notes: { en: 'Third immunization round', kn: 'ಮೂರನೇ ಲಸಿಕಾ ಸುತ್ತು' }
      },
      {
        id: 'vac_5',
        ageGroup: { en: '9 Months', kn: '೯ ತಿಂಗಳು' },
        name: { en: 'MR-1 (Measles-Rubella), JE-1, Vitamin A', kn: 'ಎಂಆರ್-೧ (ದಡಾರ-ರುಬೆಲ್ಲಾ), ಜೆಇ-೧, ವಿಟಮಿನ್ ಎ' },
        dueDate: '2027-06-12',
        completedDate: '',
        status: 'scheduled',
        notes: { en: 'Bring Mother-Baby Protection Card', kn: 'ತಾಯಿ-ಮಗು ರಕ್ಷಣಾ ಕಾರ್ಡ್ ತರಬೇಕು' }
      },
      {
        id: 'vac_6',
        ageGroup: { en: '16-24 Months', kn: '೧೬-೨೪ ತಿಂಗಳು' },
        name: { en: 'DPT Booster-1, OPV Booster, MR-2', kn: 'ಡಿಪಿಟಿ ಬೂಸ್ಟರ್-೧, ಒಪಿವಿ ಬೂಸ್ಟರ್, ಎಂಆರ್-೨' },
        dueDate: '2028-01-15',
        completedDate: '',
        status: 'scheduled',
        notes: { en: 'Booster immunization round', kn: 'ಬೂಸ್ಟರ್ ಲಸಿಕಾ ಸುತ್ತು' }
      }
    ],
    appointments: [],
    records: [],
    queue: [],
    homeVisits: [],
    announcements: [],
    emergencies: [],
    emergencyContacts: [
      { id: 'ec_1', label: { en: '108 Free Ambulance', kn: '೧೦೮ ಉಚಿತ ಆಂಬ್ಯುಲೆನ್ಸ್' }, phone: '108' },
      { id: 'ec_2', label: { en: '104 Maternal Health Helpline', kn: '೧೦೪ ಮಾತೃ ಆರೋಗ್ಯ ಸಹಾಯವಾಣಿ' }, phone: '104' },
      { id: 'ec_3', label: { en: 'PHC Emergency Duty Desk', kn: 'ಪ್ರಾಥಮಿಕ ಆರೋಗ್ಯ ಕೇಂದ್ರ ತುರ್ತು ಕರೆ' }, phone: '080-27271108' }
    ]
  };
}

function normalizeDb(parsed) {
  const base = createInitialDb();
  const out = Object.assign({}, base, parsed || {});
  out.meta = Object.assign({}, base.meta, (parsed && parsed.meta) || {});
  out.users = Array.isArray(out.users) ? out.users : [];
  out.vitalsHistory = Array.isArray(out.vitalsHistory) ? out.vitalsHistory : [];
  out.vaccinations = Array.isArray(out.vaccinations) && out.vaccinations.length ? out.vaccinations : base.vaccinations;
  out.appointments = Array.isArray(out.appointments) ? out.appointments : [];
  out.records = Array.isArray(out.records) ? out.records : [];
  out.queue = Array.isArray(out.queue) ? out.queue : [];
  out.homeVisits = Array.isArray(out.homeVisits) ? out.homeVisits : [];
  out.announcements = Array.isArray(out.announcements) ? out.announcements : [];
  out.emergencies = Array.isArray(out.emergencies) ? out.emergencies : [];
  out.emergencyContacts = Array.isArray(out.emergencyContacts) && out.emergencyContacts.length ? out.emergencyContacts : base.emergencyContacts;
  return out;
}

// Adapter 1: Supabase REST API (Postgres table: mc_store(id text primary key, data jsonb))
function createSupabaseAdapter() {
  const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY || '';
  if (!url || !key) return null;

  const endpoint = url + '/rest/v1/mc_store';
  const headers = {
    apikey: key,
    Authorization: 'Bearer ' + key,
    'Content-Type': 'application/json'
  };

  return {
    name: 'supabase',
    async load() {
      const res = await fetch(endpoint + '?id=eq.main&select=data', { headers: headers });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error('Supabase load failed (' + res.status + '): ' + txt);
      }
      const rows = await res.json();
      if (!rows || !rows.length || !rows[0].data) {
        const init = createInitialDb();
        await this.save(init);
        return init;
      }
      return normalizeDb(rows[0].data);
    },
    async save(db) {
      const res = await fetch(endpoint + '?on_conflict=id', {
        method: 'POST',
        headers: Object.assign({}, headers, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
        body: JSON.stringify([{ id: 'main', data: db, updated_at: new Date().toISOString() }])
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error('Supabase save failed (' + res.status + '): ' + txt);
      }
    }
  };
}

// Adapter 2: Upstash Redis REST API
function createUpstashAdapter() {
  const url = (process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/+$/, '');
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || '';
  if (!url || !token) return null;

  const headers = {
    Authorization: 'Bearer ' + token,
    'Content-Type': 'application/json'
  };

  return {
    name: 'upstash',
    async load() {
      const res = await fetch(url + '/get/maternity_care_db', { headers: headers });
      if (!res.ok) throw new Error('Upstash load failed: ' + res.status);
      const data = await res.json();
      if (!data || !data.result) {
        const init = createInitialDb();
        await this.save(init);
        return init;
      }
      return normalizeDb(JSON.parse(data.result));
    },
    async save(db) {
      const res = await fetch(url + '/set/maternity_care_db', {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(JSON.stringify(db))
      });
      if (!res.ok) throw new Error('Upstash save failed: ' + res.status);
    }
  };
}

// Adapter 3: Netlify Blobs (auto-provisioned on Netlify deployments)
function createNetlifyBlobsAdapter() {
  let blobsMod = null;
  try {
    blobsMod = require('@netlify/blobs');
  } catch (e) {
    return null;
  }
  if (!blobsMod || typeof blobsMod.getStore !== 'function') return null;
  // In deployed Netlify Functions, connectLambda(event) in netlify/functions/api.js
  // establishes the Blobs request context. Netlify does not expose the same
  // site/auth environment variables in every deployment configuration, so
  // also allow the adapter in a serverless runtime. Keep it disabled for an
  // ordinary local Node server, where the file adapter should be used.
  const isServerlessRuntime = Boolean(
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.LAMBDA_TASK_ROOT ||
    process.env.NETLIFY_BLOBS_CONTEXT ||
    (process.env.NETLIFY_SITE_ID && process.env.NETLIFY_AUTH_TOKEN)
  );
  if (!isServerlessRuntime) return null;

  return {
    name: 'netlify-blobs',
    async load() {
      const store = blobsMod.getStore({ name: 'maternity-care-db', consistency: 'strong' });
      const raw = await store.get('main', { type: 'json' });
      if (!raw) {
        const init = createInitialDb();
        await this.save(init);
        return init;
      }
      return normalizeDb(raw);
    },
    async save(db) {
      const store = blobsMod.getStore({ name: 'maternity-care-db', consistency: 'strong' });
      await store.setJSON('main', db);
    }
  };
}

// Adapter 4: Local Persistent File Database (for Node server.js & netlify dev)
function createFileAdapter(filePath) {
  const target = filePath || DEFAULT_DB_PATH;
  return {
    name: 'file',
    path: target,
    async load() {
      const dir = path.dirname(target);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      if (!fs.existsSync(target)) {
        const init = createInitialDb();
        await this.save(init);
        return init;
      }
      const raw = fs.readFileSync(target, 'utf8');
      if (!raw.trim()) {
        const init = createInitialDb();
        await this.save(init);
        return init;
      }
      return normalizeDb(JSON.parse(raw));
    },
    async save(db) {
      const dir = path.dirname(target);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const tmp = target + '.' + process.pid + '.' + Date.now() + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
      fs.renameSync(tmp, target);
    }
  };
}

let writeQueue = Promise.resolve();

function getAdapter() {
  const supa = createSupabaseAdapter();
  if (supa) return supa;
  const upstash = createUpstashAdapter();
  if (upstash) return upstash;
  const blobs = createNetlifyBlobsAdapter();
  if (blobs) return blobs;

  const isServerless = Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT);
  if (isServerless) {
    throw new Error(
      'No persistent cloud database configured for serverless runtime. Configure Netlify Blobs (@netlify/blobs) or set SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in Netlify environment variables.'
    );
  }
  return createFileAdapter(DEFAULT_DB_PATH);
}

async function readDb() {
  const adapter = getAdapter();
  return adapter.load();
}

function mutateDb(mutator) {
  const run = writeQueue.then(async function () {
    const adapter = getAdapter();
    const db = await adapter.load();
    const result = await mutator(db);
    await adapter.save(db);
    return result;
  });
  writeQueue = run.catch(function () {});
  return run;
}

module.exports = {
  createInitialDb,
  getAdapter,
  readDb,
  mutateDb
};
