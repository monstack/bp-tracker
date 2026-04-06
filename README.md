# Mom's Blood Pressure Tracker

A minimal, elderly-friendly web app for logging daily blood pressure readings. Built for iPad use with large inputs, magic link login (no password), and a clean one-handed interface.

## Features

- **Magic link login** — enter email, click link, stay logged in
- **Log readings** — Systolic + Diastolic with instant validation
- **History** — view, edit, and delete past readings
- **Graph** — line chart with 7D / 30D / 3M / All time filters
- **User isolation** — each user sees only their own data (Supabase RLS)

## Tech Stack

- **Frontend** — HTML5, Tailwind CSS (CDN), Vanilla JS, Chart.js
- **Auth + Database** — Supabase (magic link auth, PostgreSQL)
- **Hosting** — Cloudflare Pages

## Project Structure

```
bp-tracker/
├── frontend/
│   ├── index.html          # Entire frontend — single file, no build step
│   ├── config.js           # Local credentials (gitignored)
│   └── config.example.js   # Template — copy to config.js and fill in values
├── supabase/
│   ├── migration.sql       # Initial table schema
│   └── add_user_id.sql     # Migration: user isolation + RLS policies
└── worker/                 # Cloudflare Worker (not used — kept for reference)
```

## Setup

### 1. Supabase

1. Create a new Supabase project
2. Run `supabase/migration.sql` in the SQL Editor
3. Run `supabase/add_user_id.sql` in the SQL Editor
4. Go to **Authentication → URL Configuration** and add your app URL to Redirect URLs

### 2. Frontend config

```bash
cp frontend/config.example.js frontend/config.js
```

Edit `frontend/config.js`:

```js
const CONFIG = {
  SUPABASE_URL:  'https://your-project.supabase.co',
  SUPABASE_ANON: 'your-anon-key',
  REDIRECT_URL:  'http://localhost:3000',  // change to Pages URL after deploy
};
```

- **SUPABASE_URL** — Supabase dashboard → Settings → API → Project URL
- **SUPABASE_ANON** — Supabase dashboard → Settings → API → anon public key
- **REDIRECT_URL** — where magic links redirect after clicking (your app URL)

### 3. Run locally

```bash
npx http-server frontend -p 3000 --cors
```

Open [http://localhost:3000](http://localhost:3000)

## Deployment (Cloudflare Pages)

1. Push this repo to GitHub
2. Cloudflare dashboard → **Pages → Create a project → Connect to Git**
3. Select this repo
4. Set **build output directory** to `frontend` (no build command needed)
5. Deploy — note your `*.pages.dev` URL

After deploy:
- Update `REDIRECT_URL` in `frontend/config.js` to your Pages URL
- Add the Pages URL to Supabase → Authentication → URL Configuration → Redirect URLs
- Redeploy (or just upload the updated `config.js` manually)

> `config.js` is gitignored. For Cloudflare Pages you can upload it via the dashboard under **Pages → your project → Deployments → upload files**, or use `wrangler pages deploy frontend`.

## Security

| Key | Location | Notes |
|---|---|---|
| `SUPABASE_ANON` | `frontend/config.js` | Safe to expose — anon key is public by design |
| `SUPABASE_URL` | `frontend/config.js` | Not sensitive |
| Supabase `service_role` | Never used | RLS + user session handles auth |

Row Level Security is enabled on `bp_logs`. Each user can only read, insert, update, and delete their own rows.
