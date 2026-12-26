# Maternity Care – Smart Mother & Baby Healthcare Management System

A full-stack, bilingual (**English & Kannada**) maternal and newborn healthcare management portal with persistent backend storage, salted password authentication (`scrypt`), and dedicated role dashboards for **Mothers**, **Doctors**, **Nurses / ASHA**, and **Administrators**.

## Architecture

- **Frontend (`index.html`, `css/`, `js/`)**: Responsive HTML5, CSS3, and modular vanilla JavaScript with Web Speech API voice playback/commands, Large Text & High Contrast accessibility modes, and strict English/Kannada language separation.
- **Backend API (`backend/core.js`, `server.js`, `netlify/functions/api.js`)**:
  - `POST /api/auth/register` — Registers Mother, Doctor, Nurse, or Admin accounts with unique IDs (`MC-MTH-...`, `MC-DOC-...`, `MC-NRS-...`, `MC-ADM-...`) and salted `scrypt` password hashes.
  - `POST /api/auth/login` — Authenticates mobile number, role, and password; returns a signed HMAC-SHA256 bearer token.
  - `GET /api/dashboard` & `GET /api/users` — Fetches real registered users, clinical stats, appointments, vaccinations, records, queue tokens, home visits, announcements, and SOS alerts from the database.
  - `PATCH /api/profile`, `PATCH /api/mother/wellness`, `POST /api/patients/:id/risk`, `POST /api/home-visits`, `POST /api/announcements`, `PATCH /api/vaccinations/:id`, `POST/DELETE /api/appointments`, `POST /api/queue`, `POST /api/queue/advance`, `POST /api/records`, `POST /api/emergencies`.
- **Persistent Database (`backend/storage.js`)**:
  1. **Local Node Server (`node server.js`)**: Stores data permanently on disk in `data/maternity-care-db.json` with atomic writes (zero external dependencies required).
  2. **Netlify Serverless (`netlify.toml` + `netlify/functions/api.js`)**:
     - Automatically uses **Netlify Blobs** (`@netlify/blobs`) when deployed via Netlify CLI or Git.
     - Optionally uses **Supabase PostgreSQL** (`docs/supabase-schema.sql`) when `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set in Netlify Environment Variables, or **Upstash Redis** when `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are set.

## Running Locally

```bash
node server.js
```

Then open `http://localhost:8090` in your browser. Registered accounts and clinical records persist in `data/maternity-care-db.json` across page refreshes, logouts, browser restarts, and server restarts.

## Deploying to Netlify

> **Important:** Netlify Drop (`app.netlify.com/drop`) only hosts static files and does **not** deploy `netlify/functions/`. To run the backend API on Netlify, deploy using **Netlify CLI** or **Git integration**:

```bash
npm install
npx netlify deploy --prod
```

If using Supabase Postgres on Netlify, run [docs/supabase-schema.sql](docs/supabase-schema.sql) in Supabase and set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in Netlify Site Settings → Environment Variables.
