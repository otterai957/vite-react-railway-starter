import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, '..', 'dist');

const app = express();
const PORT = process.env.PORT || 3000;

// -----------------------------------------------------------------------------
// API routes — must be registered BEFORE express.static and the SPA fallback
// -----------------------------------------------------------------------------

// Dedicated healthcheck — cheap, no side effects, used by Railway
app.get('/api/health', (req, res) => {
  res.set('cache-control', 'no-store');
  res.json({ ok: true, uptime: process.uptime() });
});

// Sample API endpoint — demonstrates the request/response shape
app.get('/api/hello', (req, res) => {
  res.set('cache-control', 'no-store');
  res.json({
    message: 'Hello from Railway',
    timestamp: new Date().toISOString(),
    region: process.env.RAILWAY_REGION || 'local',
    deployment: process.env.RAILWAY_DEPLOYMENT_ID || 'local',
    node: process.version
  });
});

// Example: echo back a POST body
app.use(express.json());
app.post('/api/echo', (req, res) => {
  res.json({ youSent: req.body, at: new Date().toISOString() });
});

// -----------------------------------------------------------------------------
// Static files from Vite build
// -----------------------------------------------------------------------------
app.use(express.static(distDir));

// -----------------------------------------------------------------------------
// SPA fallback — any non-API, non-static GET serves index.html
// Uses app.use (not app.get('*')) for Express 5 forward-compatibility
// -----------------------------------------------------------------------------
app.use((req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Listening on 0.0.0.0:${PORT}`);
});
