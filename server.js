'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT || 3000);
const ADMIN_TOKEN = process.env.ADMIN_TOKEN;
if (!ADMIN_TOKEN || ADMIN_TOKEN.length < 24) {
  console.error('Set ADMIN_TOKEN to a random secret of at least 24 characters.');
  process.exit(1);
}
const DB_FILE = path.join(__dirname, 'licenses.json');

function loadDb() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return {}; throw e; }
}
function saveDb(db) {
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, DB_FILE);
}
function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}
function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => { raw += chunk; if (raw.length > 16_384) req.destroy(); });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); }
      catch { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}
function adminOk(req) {
  const supplied = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const a = Buffer.from(supplied);
  const b = Buffer.from(ADMIN_TOKEN);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function makeKey() {
  const part = () => crypto.randomBytes(2).toString('hex').toUpperCase();
  return `PWUP-${part()}-${part()}-${part()}`;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  try {
    if (req.method === 'GET' && url.pathname === '/health') return send(res, 200, { ok: true });

    if (req.method === 'POST' && url.pathname === '/admin/keys') {
      if (!adminOk(req)) return send(res, 401, { ok: false, error: 'Unauthorized' });
      const body = await readJson(req);
      const count = Math.max(1, Math.min(25, Number(body.count || 1)));
      const hours = Math.max(1, Math.min(720, Number(body.hours || 3)));
      const db = loadDb();
      const createdAt = Date.now();
      const expiresAt = createdAt + hours * 60 * 60 * 1000;
      const keys = [];
      for (let i = 0; i < count; i++) {
        let key;
        do { key = makeKey(); } while (db[key]);
        db[key] = { createdAt, expiresAt, status: 'active', note: String(body.note || '').slice(0, 120) };
        keys.push(key);
      }
      saveDb(db);
      return send(res, 201, { ok: true, keys, hours, createdAt: new Date(createdAt).toISOString(), expiresAt: new Date(expiresAt).toISOString() });
    }

    if (req.method === 'POST' && url.pathname === '/api/validate') {
      const body = await readJson(req);
      const key = String(body.key || '').trim().toUpperCase();
      const db = loadDb();
      const item = db[key];
      if (!item) return send(res, 200, { valid: false, reason: 'not_found' });
      if (item.status !== 'active') return send(res, 200, { valid: false, reason: 'revoked' });
      if (Date.now() >= item.expiresAt) return send(res, 200, { valid: false, reason: 'expired', expiresAt: new Date(item.expiresAt).toISOString() });
      return send(res, 200, { valid: true, expiresAt: new Date(item.expiresAt).toISOString(), remainingSeconds: Math.floor((item.expiresAt - Date.now()) / 1000) });
    }

    if (req.method === 'GET' && url.pathname === '/admin/keys') {
      if (!adminOk(req)) return send(res, 401, { ok: false, error: 'Unauthorized' });
      const db = loadDb();
      const now = Date.now();
      const keys = Object.entries(db).map(([key, item]) => ({ key, ...item, expired: now >= item.expiresAt }));
      return send(res, 200, { ok: true, keys });
    }

    return send(res, 404, { error: 'Not found' });
  } catch (err) {
    return send(res, 400, { error: err.message || 'Bad request' });
  }
});
server.listen(PORT, '0.0.0.0', () => console.log(`License API listening on ${PORT}`));
