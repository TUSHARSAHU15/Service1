/* Apna Mistri — complete system server */
const path = require('path');
const express = require('express');
const db = require('./src/db');
const h = require('./src/helpers');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';

app.disable('x-powered-by');
// Make sure the database is ready before the first request (also on Vercel)
app.use(async (req, res, next) => {
  try { await db.initDb(); next(); } catch (err) { next(err); }
});
app.use(express.json({ limit: '100kb' }));
app.use(h.attachUser);

// Static front-end + local assets
app.use(express.static(path.join(__dirname, 'public'), { index: 'index.html' }));
app.use('/assets', express.static(path.join(__dirname, 'assets')));

app.get('/api/health', (req, res) => res.json({ ok: true, service: 'apna-mistri', time: new Date().toISOString() }));

app.use('/api', require('./src/routes-public'));
app.use('/api/admin', require('./src/routes-admin'));

// API 404 (JSON)
app.use('/api', (req, res) => res.status(404).json({ error: 'API route nahi mili' }));

// SPA fallback for page routes
app.use((req, res, next) => {
  if (req.method !== 'GET') return next();
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Error handler
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err && err.type === 'entity.too.large') return res.status(413).json({ error: 'Request bahut bada hai' });
  if (err instanceof SyntaxError && 'body' in err) return res.status(400).json({ error: 'Galat JSON bheja gaya' });
  const status = err && err.status ? err.status : 500;
  if (status >= 500) console.error('[server error]', err);
  res.status(status).json({ error: status >= 500 ? 'Server me kuch galat hua. Dobara koshish karein.' : err.message });
});

async function start() {
  await db.initDb();
  return new Promise((resolve) => {
    const server = app.listen(PORT, HOST, () => {
      console.log(`Apna Mistri system chal raha hai: http://${HOST}:${PORT}`);
      console.log(`DB: ${db.DB_FILE}`);
      resolve(server);
    });
  });
}

if (require.main === module) {
  start().catch(err => { console.error('Server start fail:', err); process.exit(1); });
}

// Vercel detects server.js as the Express entry and calls the default export
module.exports = app;
module.exports.app = app;
module.exports.start = start;
