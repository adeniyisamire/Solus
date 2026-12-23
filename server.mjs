#!/usr/bin/env node
/* Solus public-beta server (zero npm dependencies).
 *
 * - Serves ONLY the public site files via an explicit allowlist (never trial/,
 *   submission/, tests/, tools/, docs/, .git/, this server file, or the DB).
 * - Runs the local analysis app unchanged in the browser; files and logs never
 *   reach this server.
 * - Accepts optional, user-initiated text feedback/bug/feature/result reports.
 * - Provides a single-admin dashboard API with scrypt password hashing,
 *   HttpOnly SameSite=Strict sessions, CSRF tokens, rate limiting, audit log,
 *   safe errors, and retention cleanup.
 *
 * Run:            node server.mjs
 * Create admin:   SOLUS_ADMIN_PASSWORD='...' node server.mjs --create-admin admin
 * Env: PORT, HOST, SOLUS_DB_PATH, SOLUS_RETENTION_DAYS, SOLUS_TRUST_PROXY=1,
 *      SOLUS_SECURE_COOKIES=1
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = __dirname;
const DB_PATH = process.env.SOLUS_DB_PATH || path.join(ROOT, 'var', 'solus-beta.sqlite');
const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 8080);
const TRUST_PROXY = process.env.SOLUS_TRUST_PROXY === '1';
const RETENTION_DAYS = Math.min(3650, Math.max(1, Number(process.env.SOLUS_RETENTION_DAYS || 90) || 90));
const COOKIE_NAME = 'solus_admin_session';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const BODY_LIMIT = 16 * 1024;
const CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; script-src-attr 'none'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; font-src 'self'; connect-src 'self'; manifest-src 'self'; object-src 'none'; frame-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
const REPORT_TYPES = new Set(['bug', 'feature', 'result', 'general']);
const REPORT_SYSTEMS = new Set(['A', 'B', 'C', 'D', 'not_applicable']);
const REPORT_STATUSES = new Set(['new', 'triaged', 'planned', 'in_progress', 'resolved', 'closed']);

const PUBLIC_EVIDENCE = new Set([
  'evidence/log_benchmark.json',
  'evidence/test_receipt.json',
  'evidence/adversarial_results.json',
  'evidence/media_benchmark.json',
  'evidence/media_benchmark_heuristic_v1.json',
]);
const PUBLIC_ROOT_FILES = new Set(['index.html', 'manifest.webmanifest', 'sw.js', 'robots.txt']);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jsonl': 'application/x-ndjson; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.wasm': 'application/wasm',
  '.onnx': 'application/octet-stream',
  '.txt': 'text/plain; charset=utf-8',
};

function openDb() {
  const dir = path.dirname(DB_PATH);
  if (DB_PATH !== ':memory:' && dir) fs.mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  if (DB_PATH !== ':memory:') { try { db.exec('PRAGMA journal_mode = WAL;'); } catch { /* ignore */ } }
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      last_login_at TEXT
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
      csrf_token TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('bug','feature','result','general')),
      title TEXT NOT NULL,
      details TEXT NOT NULL,
      system TEXT NOT NULL DEFAULT 'not_applicable' CHECK(system IN ('A','B','C','D','not_applicable')),
      outcome TEXT NOT NULL DEFAULT '',
      contact TEXT NOT NULL DEFAULT '',
      page TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','triaged','planned','in_progress','resolved','closed')),
      admin_note TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_reports_created ON reports(created_at);
    CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
    CREATE TABLE IF NOT EXISTS audit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      at TEXT NOT NULL,
      actor TEXT NOT NULL,
      action TEXT NOT NULL,
      target_id TEXT NOT NULL DEFAULT '',
      detail TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS idx_audit_at ON audit_log(at);
  `);
  return db;
}

/* ------------------------------ auth helpers ------------------------------ */
const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, maxmem: 64 * 1024 * 1024 });
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('hex')}$${hash.toString('hex')}`;
}

function verifyPassword(password, stored) {
  try {
    const parts = String(stored || '').split('$');
    if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
    const [, n, r, p, saltHex, hashHex] = parts;
    const salt = Buffer.from(saltHex, 'hex');
    const expected = Buffer.from(hashHex, 'hex');
    const actual = crypto.scryptSync(String(password), salt, expected.length, { N: Number(n), r: Number(r), p: Number(p), maxmem: 64 * 1024 * 1024 });
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch { return false; }
}

function validateAdminCredentials(username, password) {
  if (!/^[a-zA-Z0-9._-]{3,32}$/.test(username || '')) return 'Username must be 3-32 characters: letters, digits, dot, dash, underscore.';
  if (typeof password !== 'string' || password.length < 12) return 'Admin password must be at least 12 characters.';
  if (password.length > 200) return 'Admin password is too long.';
  return '';
}

function createAdmin(db, username, password) {
  const err = validateAdminCredentials(username, password);
  if (err) throw new Error(err);
  const existing = db.prepare('SELECT id FROM admin_users WHERE username = ?').get(username);
  if (existing) throw new Error(`Admin "${username}" already exists.`);
  db.prepare('INSERT INTO admin_users (username, password_hash, created_at) VALUES (?, ?, ?)')
    .run(username, hashPassword(password), new Date().toISOString());
}

/* ------------------------------ HTTP helpers ------------------------------ */
function isSecureRequest(req) {
  if (process.env.SOLUS_SECURE_COOKIES === '1') return true;
  if (req.socket && req.socket.encrypted) return true;
  if (TRUST_PROXY) {
    const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
    if (proto === 'https') return true;
  }
  return false;
}

function securityHeaders(extra = {}) {
  return {
    'Content-Security-Policy': CSP,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    'X-Frame-Options': 'DENY',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    ...extra,
  };
}

function sendJson(res, status, payload, extraHeaders = {}) {
  if (res.headersSent) return;
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    ...securityHeaders(),
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function sendText(res, status, text, extraHeaders = {}) {
  if (res.headersSent) return;
  const body = String(text);
  res.writeHead(status, {
    ...securityHeaders(),
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function clientIp(req) {
  if (TRUST_PROXY) {
    const xff = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    if (xff) return xff.slice(0, 120);
  }
  return String(req.socket?.remoteAddress || 'unknown');
}

function originAllowed(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const host = new URL(origin).host;
    return host === req.headers.host;
  } catch { return false; }
}

function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key && !(key in out)) out[key] = val;
  }
  return out;
}

function sessionCookie(req, token, maxAgeSec) {
  const parts = [`${COOKIE_NAME}=${token}`, 'Path=/', 'HttpOnly', 'SameSite=Strict', `Max-Age=${maxAgeSec}`];
  if (isSecureRequest(req)) parts.push('Secure');
  return parts.join('; ');
}

function sha256Hex(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a || ''));
  const bb = Buffer.from(String(b || ''));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

function getSession(req, db) {
  const token = parseCookies(req)[COOKIE_NAME];
  if (!token || token.length > 200) return null;
  const hash = sha256Hex(token);
  const row = db.prepare(`
    SELECT s.token_hash, s.csrf_token, s.expires_at, u.id AS user_id, u.username
    FROM sessions s JOIN admin_users u ON u.id = s.user_id WHERE s.token_hash = ?
  `).get(hash);
  if (!row) return null;
  if (row.expires_at <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hash);
    return null;
  }
  return row;
}

/* ------------------------------ rate limiting ------------------------------ */
const buckets = new Map();
function hitLimit(key, limit, windowMs) {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || b.resetAt <= now) { b = { count: 0, resetAt: now + windowMs }; buckets.set(key, b); }
  b.count += 1;
  if (b.count > limit) return { allowed: false, retryAfter: Math.max(1, Math.ceil((b.resetAt - now) / 1000)) };
  return { allowed: true, retryAfter: 0 };
}
function resetLimit(key) { buckets.delete(key); }
setInterval(() => {
  const now = Date.now();
  for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
}, 5 * 60 * 1000).unref();

/* ------------------------------ validation ------------------------------ */
function cleanLine(value, max) {
  return String(value ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}
function cleanText(value, max) {
  return String(value ?? '').normalize('NFC').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, max);
}

function readJson(req, res, limit = BODY_LIMIT) {
  return new Promise((resolve) => {
    const ct = String(req.headers['content-type'] || '').toLowerCase();
    if (!ct.startsWith('application/json')) {
      sendJson(res, 415, { ok: false, error: 'Content-Type must be application/json.' });
      req.resume();
      resolve(null);
      return;
    }
    let size = 0;
    let done = false;
    const chunks = [];
    req.on('data', (chunk) => {
      if (done) return;
      size += chunk.length;
      if (size > limit) {
        done = true;
        sendJson(res, 413, { ok: false, error: 'Request body is too large.' });
        req.resume();
        resolve(null);
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (done) return;
      done = true;
      try {
        const buf = Buffer.concat(chunks).toString('utf8');
        if (!buf.trim()) { sendJson(res, 400, { ok: false, error: 'Request body is required.' }); resolve(null); return; }
        const data = JSON.parse(buf);
        if (!data || typeof data !== 'object' || Array.isArray(data)) {
          sendJson(res, 400, { ok: false, error: 'Request body must be a JSON object.' });
          resolve(null);
          return;
        }
        resolve(data);
      } catch {
        sendJson(res, 400, { ok: false, error: 'Request body is not valid JSON.' });
        resolve(null);
      }
    });
    req.on('error', () => {
      if (done) return;
      done = true;
      sendJson(res, 400, { ok: false, error: 'Request could not be read.' });
      resolve(null);
    });
  });
}

function newReference(db) {
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  for (let i = 0; i < 5; i++) {
    const ref = `SOL-${day}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    if (!db.prepare('SELECT id FROM reports WHERE id = ?').get(ref)) return ref;
  }
  return `SOL-${day}-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
}

function validateReport(body) {
  const type = cleanLine(body.type, 20);
  if (!REPORT_TYPES.has(type)) return { error: 'Choose a valid report type.' };
  const title = cleanLine(body.title, 500);
  const details = cleanText(body.details, 10000);
  const system = cleanLine(body.system || 'not_applicable', 20) || 'not_applicable';
  const outcome = cleanText(body.outcome, 2000);
  const contact = cleanLine(body.contact, 500);
  const page = cleanLine(body.page, 200);
  if (title.length < 3) return { error: 'Title must be at least 3 characters.' };
  if (title.length > 120) return { error: 'Title must be at most 120 characters.' };
  if (details.length < 10) return { error: 'Details must be at least 10 characters.' };
  if (details.length > 4000) return { error: 'Details must be at most 4000 characters.' };
  if (outcome.length > 600) return { error: 'Observed result must be at most 600 characters.' };
  if (contact.length > 200) return { error: 'Contact must be at most 200 characters.' };
  if (!REPORT_SYSTEMS.has(system)) return { error: 'Choose a valid system.' };
  if (type === 'result' && (system === 'not_applicable' || outcome.length < 3)) {
    return { error: 'Result reports require a system and a short observed outcome.' };
  }
  if (body.consent !== true) return { error: 'Confirm that the report contains no files, logs, or sensitive data.' };
  return { report: { type, title, details, system, outcome, contact, page } };
}

/* ------------------------------ API handlers ------------------------------ */
async function handleReportSubmit(req, res, db) {
  if (!originAllowed(req)) { sendJson(res, 403, { ok: false, error: 'Cross-origin request blocked.' }); return; }
  const ip = clientIp(req);
  const rl = hitLimit(`report:${ip}`, 5, 10 * 60 * 1000);
  if (!rl.allowed) {
    sendJson(res, 429, { ok: false, error: 'Too many reports from this connection. Try again later.' }, { 'Retry-After': String(rl.retryAfter) });
    return;
  }
  const globalRl = hitLimit('report:global', 300, 60 * 60 * 1000);
  if (!globalRl.allowed) { sendJson(res, 429, { ok: false, error: 'Reporting is temporarily rate limited. Try again later.' }); return; }
  const body = await readJson(req, res);
  if (!body) return;
  if (typeof body.website === 'string' && body.website.trim()) {
    // Honeypot: silently accept without storing.
    sendJson(res, 201, { ok: true, reference: `SOL-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-HONEY` });
    return;
  }
  const v = validateReport(body);
  if (v.error) { sendJson(res, 422, { ok: false, error: v.error }); return; }
  const { report } = v;
  const now = new Date().toISOString();
  const id = newReference(db);
  db.prepare(`
    INSERT INTO reports (id, created_at, type, title, details, system, outcome, contact, page, status, admin_note, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', '', ?)
  `).run(id, now, report.type, report.title, report.details, report.system, report.outcome, report.contact, report.page, now);
  sendJson(res, 201, { ok: true, reference: id });
}

async function handleLogin(req, res, db) {
  if (!originAllowed(req)) { sendJson(res, 403, { ok: false, error: 'Cross-origin request blocked.' }); return; }
  const body = await readJson(req, res, 8 * 1024);
  if (!body) return;
  const username = cleanLine(body.username, 64);
  const password = typeof body.password === 'string' ? body.password : '';
  const ip = clientIp(req);
  const limitKey = `login:${ip}:${username.toLowerCase()}`;
  const pre = hitLimit(limitKey, 8, 15 * 60 * 1000);
  if (!pre.allowed) {
    sendJson(res, 429, { ok: false, error: 'Too many sign-in attempts. Try again later.' }, { 'Retry-After': String(pre.retryAfter) });
    return;
  }
  const user = db.prepare('SELECT id, username, password_hash FROM admin_users WHERE username = ?').get(username);
  const ok = user && verifyPassword(password, user.password_hash);
  if (!ok) {
    // Small uniform delay slows scripted guessing; limiter already counts every attempt.
    await new Promise((r) => setTimeout(r, 180));
    sendJson(res, 401, { ok: false, error: 'Invalid username or password.' });
    return;
  }
  resetLimit(limitKey);
  const token = crypto.randomBytes(32).toString('base64url');
  const csrf = crypto.randomBytes(24).toString('hex');
  const now = Date.now();
  const tokenHash = sha256Hex(token);
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now);
  db.prepare('INSERT INTO sessions (token_hash, user_id, csrf_token, created_at, expires_at) VALUES (?, ?, ?, ?, ?)')
    .run(tokenHash, user.id, csrf, now, now + SESSION_TTL_MS);
  db.prepare('UPDATE admin_users SET last_login_at = ? WHERE id = ?').run(new Date(now).toISOString(), user.id);
  db.prepare('INSERT INTO audit_log (at, actor, action, target_id, detail) VALUES (?, ?, ?, ?, ?)')
    .run(new Date(now).toISOString(), user.username, 'admin.login', '', '');
  sendJson(res, 200, { ok: true, user: { username: user.username }, csrfToken: csrf, expiresIn: SESSION_TTL_MS / 1000 }, {
    'Set-Cookie': sessionCookie(req, token, SESSION_TTL_MS / 1000),
  });
}

function requireAdmin(req, res, db, { csrf = false } = {}) {
  const session = getSession(req, db);
  if (!session) { sendJson(res, 401, { ok: false, error: 'Authentication required.' }); return null; }
  if (csrf) {
    if (!originAllowed(req)) { sendJson(res, 403, { ok: false, error: 'Cross-origin request blocked.' }); return null; }
    const tok = String(req.headers['x-csrf-token'] || '');
    if (!tok || !safeEqual(tok, session.csrf_token)) { sendJson(res, 403, { ok: false, error: 'CSRF check failed.' }); return null; }
  }
  return session;
}

function reportRow(row) {
  return {
    id: row.id, createdAt: row.created_at, updatedAt: row.updated_at, type: row.type, title: row.title,
    details: row.details, system: row.system, outcome: row.outcome, contact: row.contact, page: row.page,
    status: row.status, adminNote: row.admin_note,
  };
}

async function handleAdmin(req, res, db, url) {
  const p = url.pathname;
  if (p === '/api/admin/login' && req.method === 'POST') return handleLogin(req, res, db);
  if (p === '/api/admin/session' && req.method === 'GET') {
    const s = getSession(req, db);
    // Session probe answers 200 with authenticated:false so static/passive checks
    // do not log an expected 401 in the browser console.
    if (!s) { sendJson(res, 200, { ok: true, authenticated: false }); return; }
    sendJson(res, 200, { ok: true, authenticated: true, user: { username: s.username }, csrfToken: s.csrf_token, expiresAt: new Date(s.expires_at).toISOString() });
    return;
  }
  if (p === '/api/admin/logout' && req.method === 'POST') {
    const s = requireAdmin(req, res, db, { csrf: true });
    if (!s) return;
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(s.token_hash);
    db.prepare('INSERT INTO audit_log (at, actor, action, target_id, detail) VALUES (?, ?, ?, ?, ?)')
      .run(new Date().toISOString(), s.username, 'admin.logout', '', '');
    sendJson(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(req, '', 0) });
    return;
  }
  if (p === '/api/admin/reports' && req.method === 'GET') {
    const s = requireAdmin(req, res, db);
    if (!s) return;
    const status = cleanLine(url.searchParams.get('status') || '', 20);
    const type = cleanLine(url.searchParams.get('type') || '', 20);
    const q = cleanLine(url.searchParams.get('q') || '', 80);
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit') || 50) || 50));
    const offset = Math.max(0, Number(url.searchParams.get('offset') || 0) || 0);
    const where = [];
    const params = [];
    if (status && REPORT_STATUSES.has(status)) { where.push('status = ?'); params.push(status); }
    if (type && REPORT_TYPES.has(type)) { where.push('type = ?'); params.push(type); }
    if (q) {
      const esc = q.replace(/[\\%_]/g, (m) => '\\' + m);
      where.push("(id LIKE ? ESCAPE '\\' OR title LIKE ? ESCAPE '\\' OR details LIKE ? ESCAPE '\\')");
      params.push(`%${esc}%`, `%${esc}%`, `%${esc}%`);
    }
    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const total = db.prepare(`SELECT COUNT(*) AS n FROM reports ${clause}`).get(...params).n;
    const rows = db.prepare(`SELECT * FROM reports ${clause} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
    const counts = {};
    for (const row of db.prepare('SELECT status, COUNT(*) AS n FROM reports GROUP BY status').all()) counts[row.status] = row.n;
    sendJson(res, 200, { ok: true, reports: rows.map(reportRow), total, counts, limit, offset });
    return;
  }
  const reportMatch = p.match(/^\/api\/admin\/reports\/([A-Za-z0-9-]{4,48})$/);
  if (reportMatch) {
    const id = reportMatch[1];
    if (req.method === 'GET') {
      const s = requireAdmin(req, res, db);
      if (!s) return;
      const row = db.prepare('SELECT * FROM reports WHERE id = ?').get(id);
      if (!row) { sendJson(res, 404, { ok: false, error: 'Report not found.' }); return; }
      sendJson(res, 200, { ok: true, report: reportRow(row) });
      return;
    }
    if (req.method === 'PATCH') {
      const s = requireAdmin(req, res, db, { csrf: true });
      if (!s) return;
      const body = await readJson(req, res, 8 * 1024);
      if (!body) return;
      const row = db.prepare('SELECT * FROM reports WHERE id = ?').get(id);
      if (!row) { sendJson(res, 404, { ok: false, error: 'Report not found.' }); return; }
      const nextStatus = body.status === undefined ? row.status : cleanLine(body.status, 20);
      const nextNote = body.adminNote === undefined ? row.admin_note : cleanText(body.adminNote, 100000);
      if (!REPORT_STATUSES.has(nextStatus)) { sendJson(res, 422, { ok: false, error: 'Choose a valid status.' }); return; }
      if (nextNote.length > 2000) { sendJson(res, 422, { ok: false, error: 'Admin note is limited to 2000 characters.' }); return; }
      const now = new Date().toISOString();
      db.prepare('UPDATE reports SET status = ?, admin_note = ?, updated_at = ? WHERE id = ?').run(nextStatus, nextNote, now, id);
      db.prepare('INSERT INTO audit_log (at, actor, action, target_id, detail) VALUES (?, ?, ?, ?, ?)')
        .run(now, s.username, 'report.update', id, `status ${row.status} -> ${nextStatus}`);
      sendJson(res, 200, { ok: true, report: reportRow(db.prepare('SELECT * FROM reports WHERE id = ?').get(id)) });
      return;
    }
    if (req.method === 'DELETE') {
      const s = requireAdmin(req, res, db, { csrf: true });
      if (!s) return;
      const row = db.prepare('SELECT id FROM reports WHERE id = ?').get(id);
      if (!row) { sendJson(res, 404, { ok: false, error: 'Report not found.' }); return; }
      db.prepare('DELETE FROM reports WHERE id = ?').run(id);
      db.prepare('INSERT INTO audit_log (at, actor, action, target_id, detail) VALUES (?, ?, ?, ?, ?)')
        .run(new Date().toISOString(), s.username, 'report.delete', id, 'deleted by admin');
      sendJson(res, 200, { ok: true });
      return;
    }
  }
  if (p === '/api/admin/audit' && req.method === 'GET') {
    const s = requireAdmin(req, res, db);
    if (!s) return;
    const rows = db.prepare('SELECT id, at, actor, action, target_id, detail FROM audit_log ORDER BY id DESC LIMIT 100').all();
    sendJson(res, 200, { ok: true, entries: rows.map((r) => ({ id: r.id, at: r.at, actor: r.actor, action: r.action, targetId: r.target_id, detail: r.detail })) });
    return;
  }
  sendJson(res, 404, { ok: false, error: 'Not found.' });
}

/* ------------------------------ static files ------------------------------ */
function publicRelPath(pathname) {
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { return null; }
  if (!decoded || decoded.includes('\0') || decoded.includes('\\')) return null;
  let rel = path.posix.normalize('/' + decoded).replace(/^\/+/, '');
  if (rel === '' || rel === '.') rel = 'index.html';
  if (rel.split('/').some((seg) => seg.startsWith('.'))) return null;
  const file = path.resolve(ROOT, rel);
  if (!(file === ROOT || file.startsWith(ROOT + path.sep))) return null;
  const allowed = PUBLIC_ROOT_FILES.has(rel) || rel.startsWith('assets/') || rel === 'data/registry.json' || rel === 'data/logs_sample.jsonl' || PUBLIC_EVIDENCE.has(rel);
  return allowed ? rel : null;
}

function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') { sendText(res, 405, 'Method not allowed.', { Allow: 'GET, HEAD' }); return; }
  const rel = publicRelPath(url.pathname);
  if (!rel) { sendText(res, 404, 'Not found.'); return; }
  const file = path.resolve(ROOT, rel);
  let stat;
  try { stat = fs.statSync(file); } catch { sendText(res, 404, 'Not found.'); return; }
  if (!stat.isFile()) { sendText(res, 404, 'Not found.'); return; }
  const ext = path.extname(file).toLowerCase();
  let cache = 'no-cache';
  if (rel === 'sw.js') cache = 'no-cache, max-age=0';
  else if (rel.startsWith('assets/')) cache = 'public, max-age=3600, must-revalidate';
  const headers = securityHeaders({
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': cache,
  });
  if (rel === 'sw.js') headers['Service-Worker-Allowed'] = '/';
  res.writeHead(200, headers);
  if (req.method === 'HEAD') { res.end(); return; }
  fs.createReadStream(file).on('error', () => { try { res.destroy(); } catch { /* ignore */ } }).pipe(res);
}

/* ------------------------------ lifecycle ------------------------------ */
function purgeExpired(db) {
  const now = Date.now();
  const reportCutoff = new Date(now - RETENTION_DAYS * 86400000).toISOString();
  const auditCutoff = new Date(now - 365 * 86400000).toISOString();
  const removedReports = db.prepare('DELETE FROM reports WHERE created_at < ?').run(reportCutoff).changes;
  db.prepare('DELETE FROM audit_log WHERE at < ?').run(auditCutoff);
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now);
  return removedReports;
}

function createServer(db) {
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      if (url.pathname.startsWith('/api/')) {
        if (req.method === 'POST' && url.pathname === '/api/reports') return await handleReportSubmit(req, res, db);
        if (req.method === 'GET' && url.pathname === '/api/health') {
          return sendJson(res, 200, { ok: true, service: 'solus-public-beta', storage: 'sqlite', version: 'beta-1' });
        }
        if (url.pathname.startsWith('/api/admin/')) return await handleAdmin(req, res, db, url);
        return sendJson(res, 404, { ok: false, error: 'Not found.' });
      }
      return serveStatic(req, res, url);
    } catch (err) {
      console.error('[solus] request error:', err?.message || 'unknown');
      if (!res.headersSent) sendJson(res, 500, { ok: false, error: 'Request failed.' });
      else { try { res.end(); } catch { /* ignore */ } }
    }
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const db = openDb();
  if (process.argv[2] === '--create-admin') {
    const username = process.argv[3] || '';
    const password = process.env.SOLUS_ADMIN_PASSWORD || '';
    try {
      createAdmin(db, username, password);
      console.log(`Admin "${username}" created. No password was printed or stored in plain text.`);
      db.close();
      process.exit(0);
    } catch (err) {
      console.error(`Could not create admin: ${err.message}`);
      db.close();
      process.exit(1);
    }
  }
  const removed = purgeExpired(db);
  if (removed) console.log(`Retention cleanup removed ${removed} expired report(s).`);
  const purgeTimer = setInterval(() => { try { purgeExpired(db); } catch (e) { console.error('[solus] retention error:', e.message); } }, 60 * 60 * 1000);
  purgeTimer.unref();
  const server = createServer(db);
  server.listen(PORT, HOST, () => {
    console.log(`Solus public-beta server listening on http://${HOST}:${PORT}/ (retention ${RETENTION_DAYS} days; DB ${path.relative(ROOT, DB_PATH) || DB_PATH})`);
  });
  const shutdown = () => {
    server.close(() => { try { db.close(); } catch { /* ignore */ } process.exit(0); });
    setTimeout(() => process.exit(0), 2000).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

export { openDb, createServer, purgeExpired, createAdmin, hashPassword, verifyPassword, publicRelPath, validateReport };
