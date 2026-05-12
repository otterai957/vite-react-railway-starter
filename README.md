# Vite + React + Express → Railway Starter

A minimal, deploy-ready starter: one Vite + React frontend, one Express server that handles `/api/*`, packaged for Railway. One container, one URL.

```
┌─────────────────────────────────────────────────┐
│           Railway container (1 service)          │
│                                                  │
│   Browser → Express on $PORT                     │
│            ├─ GET /api/health  → JSON            │
│            ├─ GET /api/hello   → JSON            │
│            ├─ POST /api/echo   → JSON            │
│            └─ GET /*           → dist/index.html │
└─────────────────────────────────────────────────┘
```

---

## Project layout

```
vite-react-railway-starter/
├── README.md                  ← this file
├── .gitignore
├── package.json               ← scripts + deps (express in dependencies)
├── railway.json               ← Railway config-as-code
├── vite.config.js             ← dev proxy: /api → http://localhost:3000
├── index.html                 ← Vite entry HTML
├── server/
│   └── index.js               ← Express: /api routes + static dist + SPA fallback
└── src/
    ├── main.jsx               ← React entry
    ├── App.jsx                ← Demo UI: button + JSON output
    ├── App.css                ← Demo styling
    └── index.css              ← Global reset
```

---

## Local setup (5 minutes)

### Prerequisites

- Node.js 20+ (`node --version`)
- npm (`npm --version`)
- Git (`git --version`)

### Install and run

```bash
# 1. Install dependencies
npm install

# 2. Build the frontend
npm run build

# 3. Run the production server (exactly what Railway will run)
PORT=3000 npm start

# 4. In another terminal:
curl http://localhost:3000/api/hello    # → JSON
curl http://localhost:3000/             # → HTML (React app)
```

Open `http://localhost:3000` in a browser. Click "Call API". You should see the JSON response.

### Dev mode (with hot reload)

For active development, run frontend and backend in two terminals:

```bash
# Terminal 1 — Express API
npm run dev:server

# Terminal 2 — Vite dev server with hot reload
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api/*` calls to the Express server on `:3000`, so `fetch('/api/hello')` just works.

---

## Deploy to Railway — step by step

### Step 1 — Push to GitHub

```bash
git init
git add -A
git commit -m "initial commit"
```

Create an empty repo on github.com (no README, no .gitignore — they'd conflict), then:

```bash
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

**Verify on github.com in your browser:**
- `railway.json` is at the root
- `server/index.js` is present
- `package.json` has `"express"` in `"dependencies"`
- `node_modules/` and `dist/` are NOT there

If it's not visible on GitHub, Railway can't see it.

### Step 2 — Create the Railway project

1. Go to https://railway.com → **Login** (or sign up; free trial includes ~$5 credit)
2. **New Project** → **Deploy from GitHub repo**
3. Authorize Railway's GitHub app if prompted (scope to just this repo, ideally)
4. Pick your repo

Railway will immediately start the first deploy. **First deploy takes 1–3 minutes.**

### Step 3 — Generate a public URL

By default, Railway services are private. To expose yours to the internet:

1. Click into the service
2. **Settings** → **Networking** → **Public Networking** → **Generate Domain**
3. Railway gives you `https://<service-name>-<hash>.up.railway.app`

You can also click **Custom Domain** to attach your own — Railway provisions TLS automatically once DNS resolves.

### Step 4 — Verify the deploy (30-second smoke test)

Run this checklist in order using your `.up.railway.app` URL:

| # | Check | What to look for |
|---|---|---|
| 1 | **Deploy log** (Deployments tab → latest deploy) | "Build successful" + "Healthcheck succeeded" |
| 2 | **Server logs** | `Listening on 0.0.0.0:<port>` |
| 3 | **Open the URL** | The React app renders, no console errors (open DevTools) |
| 4 | **Hit `/api/health` directly** | Returns JSON `{"ok":true,...}`, not HTML |
| 5 | **Hit `/api/hello` directly** | Returns JSON, includes `region` and `deployment` fields |
| 6 | **Click "Call API" in the UI** | Output box shows the JSON response |

If any step fails, see [Troubleshooting](#troubleshooting) below.

### Step 5 — Iterate

Every push to `main` auto-deploys:

```bash
# Make changes
git add -A
git commit -m "describe your change"
git push                # this is the only line that affects Railway
```

Watch the new deployment in the Deployments tab. Run the smoke test again.

---

## Adding your own API routes

Edit `server/index.js`. Add new handlers **before** `express.static(distDir)`:

```js
app.get('/api/users', (req, res) => {
  res.json({ users: [{ id: 1, name: 'Alice' }] });
});

app.get('/api/users/:id', (req, res) => {
  res.json({ id: req.params.id });
});

app.post('/api/orders', (req, res) => {
  // req.body is parsed because express.json() is already wired
  res.json({ created: req.body });
});
```

Three rules — break any and your API will fail in production:

1. **API routes go before `express.static(distDir)`** — or static will eat `/api/*`
2. **Handlers must respond** — no hanging promises, no missed `res.send`
3. **Don't hardcode port** — always `process.env.PORT || 3000`

---

## Environment variables and secrets

Never commit secrets. Add them in the Railway dashboard:

1. Service → **Variables** → **New Variable**
2. Set name (e.g. `BINANCE_API_KEY`) and value
3. Save — Railway redeploys automatically

Read them in `server/index.js`:

```js
const apiKey = process.env.BINANCE_API_KEY;
if (!apiKey) {
  console.warn('BINANCE_API_KEY not set');
}
```

**Frontend env vars must be prefixed `VITE_`** and are baked into the build at build time (not secret):

```js
// In React code:
const publicUrl = import.meta.env.VITE_PUBLIC_API_URL;
```

For a Railway database (Postgres, Redis, etc.), use reference variables:

```
DATABASE_URL=${{ Postgres.DATABASE_URL }}
```

Railway resolves this at deploy time.

---

## Troubleshooting

### Healthcheck failed

This is the single most common Railway failure mode. Check in order:

| Cause | Fix |
|---|---|
| App not binding `0.0.0.0` | Confirm `app.listen(PORT, '0.0.0.0', ...)` — `localhost` won't work in a container |
| App not reading `process.env.PORT` | Confirm `const PORT = process.env.PORT \|\| 3000` |
| Healthcheck path returns non-200 | `curl https://your-app.up.railway.app/api/health` should return 200 |
| App takes >100s to boot | Raise `healthcheckTimeout` in `railway.json` |
| App crashed during boot | Check Service → Deployments → View Logs for the stack trace |

### `Cannot find module 'express'`

`express` is in `devDependencies` instead of `dependencies`. Railpack strips devDependencies from the production image. Fix:

```bash
npm uninstall express
npm install express        # without --save-dev
```

Verify in `package.json` — `express` should be under `"dependencies"`.

### API returns HTML instead of JSON

Your API route is registered after `express.static(distDir)`, so the static handler serves `index.html` for `/api/*`. Move all `app.get('/api/*', ...)` calls above `app.use(express.static(...))`.

### Push to GitHub doesn't trigger Railway deploy

Check:
- **Service Settings → Source → Branch** matches the branch you pushed to (usually `main`)
- The commit is actually visible on github.com (open the repo in a browser)
- If you set `watchPatterns` in `railway.json`, the changed files match a pattern

### Container restarts in a loop

Crash on startup. Check Service → Deployments → View Logs:
- Missing required env var → add it under Variables
- Syntax error → fix locally first; reproduce with `npm start`
- Port already in use → never hardcode port

### Build succeeds but service is unresponsive

The container started but never started serving. Confirm:
- `npm start` actually starts a server (not just prints something and exits)
- Server binds to `0.0.0.0:$PORT` (not `localhost`, not a different port)

### Deploys cost more than expected

Railway charges by resource-seconds. By default, services run 24/7. To reduce cost:
- Service → Settings → enable "App Sleeping" (sleeps when no traffic)
- Or set replicas to 0 when not in use

---

## Reference

| File | Purpose |
|---|---|
| `railway.json` | Build + deploy config; healthcheck path; restart policy |
| `server/index.js` | Express server; the only thing Railway runs in production |
| `vite.config.js` | Dev proxy: `/api` → `localhost:3000` so frontend code is identical in dev and prod |
| `package.json` | `"type": "module"` (for ES imports); `start` script; `express` in dependencies |
| `dist/` (gitignored) | Vite's build output; served by Express |

| Command | What it does |
|---|---|
| `npm install` | Install all dependencies |
| `npm run dev` | Start Vite dev server (hot reload) on `:5173` |
| `npm run dev:server` | Start Express in dev (no auto-reload) on `:3000` |
| `npm run build` | Build the frontend → `dist/` |
| `npm start` | Start the production Express server on `$PORT` |

| Railway URL | What you get |
|---|---|
| `https://<service>.up.railway.app/` | Your React app |
| `https://<service>.up.railway.app/api/health` | Healthcheck JSON |
| `https://<service>.up.railway.app/api/hello` | Sample JSON |

---

## What's next?

- Replace the demo `App.jsx` and `App.css` with your real frontend
- Add API routes in `server/index.js` (one per endpoint, or split into modules and `app.use('/api/foo', router)`)
- Add a Railway database (Postgres / Redis / MongoDB) from the project dashboard — Railway auto-injects `DATABASE_URL`
- Add a custom domain in Service → Settings → Networking
- Add environment-specific configs by nesting under `environments.production.deploy` in `railway.json`

**One-line summary:** Bind `0.0.0.0:$PORT`, register `/api` routes before `express.static`, keep `express` in dependencies. Everything else is configuration.
