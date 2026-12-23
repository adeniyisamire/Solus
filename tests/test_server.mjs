#!/usr/bin/env node
/* Solus public-beta server security + API tests (zero npm dependencies).
 * Uses a real HTTP server on an ephemeral localhost port and an in-memory
 * SQLite database. Covers: password hashing, admin session/CSRF/origin/rate
 * limits, report validation/honeypot/rate limits, SQL wildcard escaping,
 * pagination/filtering, audit log, retention purge, static allowlist, security
 * headers, and the deployment staging allowlist.
 *
 * Run: node tests/test_server.mjs
 * Writes evidence/server_test.json.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

process.env.SOLUS_DB_PATH = ':memory:';
process.env.SOLUS_TRUST_PROXY = '1';
delete process.env.SOLUS_SECURE_COOKIES;

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(here, '..');
const EVIDENCE = path.join(ROOT, 'evidence', 'server_test.json');

const serverMod = await import('../server.mjs');
const { openDb, createServer, purgeExpired, createAdmin, hashPassword, verifyPassword, publicRelPath, validateReport } = serverMod;

const checks = [];
const add = (name, pass, detail = '') => {
  checks.push({ name, pass: !!pass, detail: String(detail) });
  if (!pass) console.error(`FAIL  ${name} — ${detail}`);
};

const db = openDb();
const server = createServer(db);
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

async function req(p, { method = 'GET', body, headers = {}, cookie, csrf, ip = '198.51.100.1', origin } = {}) {
  const h = { ...headers };
  if (ip) h['X-Forwarded-For'] = ip;
  if (cookie) h.Cookie = cookie;
  if (csrf) h['X-CSRF-Token'] = csrf;
  if (origin) h.Origin = origin;
  let payload;
  if (body !== undefined) {
    if (typeof body === 'string') payload = body;
    else {
      payload = JSON.stringify(body);
      if (!h['Content-Type']) h['Content-Type'] = 'application/json';
    }
  }
  const res = await fetch(base + p, { method, headers: h, body: payload });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* not JSON */ }
  return { res, status: res.status, text, json };
}
function setCookieOf(res) {
  const list = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [res.headers.get('set-cookie') || ''];
  return list[0] || '';
}
const cookiePair = (setCookie) => setCookie.split(';')[0];

const GOOD = { type: 'bug', title: 'Sample beta bug', details: 'Steps to reproduce the visible problem in enough detail.', system: 'not_applicable', outcome: '', contact: '', consent: true, website: '' };
const reportBody = (over = {}) => ({ ...GOOD, ...over });

try {
  /* ---------------- password hashing + admin creation ---------------- */
  const h1 = hashPassword('correct horse battery staple');
  const h2 = hashPassword('correct horse battery staple');
  add('scrypt hash format is scrypt$N$r$p$salt$hash', /^scrypt\$16384\$8\$1\$[0-9a-f]{32}\$[0-9a-f]{128}$/.test(h1), h1.slice(0, 30) + '…');
  add('same password gets a different salt and hash', h1 !== h2);
  add('correct password verifies', verifyPassword('correct horse battery staple', h1) === true);
  add('wrong password is rejected', verifyPassword('correct horse battery stapl', h1) === false);
  add('malformed stored hash is rejected without throwing', verifyPassword('x', 'not-a-hash') === false && verifyPassword('x', '') === false);
  add('plaintext password is not present in the hash string', !h1.includes('correct horse'));

  const throws = (fn) => { try { fn(); return ''; } catch (err) { return err.message; } };
  add('admin username is validated', /Username must be/.test(throws(() => createAdmin(db, 'a!', 'correct horse battery staple'))));
  add('admin password minimum length is enforced', /at least 12/.test(throws(() => createAdmin(db, 'admin', 'short'))));
  add('admin password maximum length is enforced', /too long/.test(throws(() => createAdmin(db, 'admin', 'x'.repeat(201)))));
  createAdmin(db, 'admin', 'correct horse battery staple');
  add('duplicate admin is rejected', /already exists/.test(throws(() => createAdmin(db, 'Admin', 'another long password 123'))));
  const adminRow = db.prepare('SELECT username, password_hash FROM admin_users WHERE username = ?').get('admin');
  add('admin row stores only a scrypt hash', adminRow && adminRow.password_hash.startsWith('scrypt$') && !adminRow.password_hash.includes('correct horse'));

  /* ---------------- validateReport unit checks ---------------- */
  add('report validation accepts a well-formed report', validateReport(reportBody()).report?.title === GOOD.title);
  add('report validation rejects missing consent', /Confirm/.test(validateReport(reportBody({ consent: false })).error || ''));
  add('report validation rejects non-boolean consent', /Confirm/.test(validateReport(reportBody({ consent: 'yes' })).error || ''));
  add('report validation rejects short title', /at least 3/.test(validateReport(reportBody({ title: 'ab' })).error || ''));
  add('report validation rejects overlong title', /at most 120/.test(validateReport(reportBody({ title: 'x'.repeat(121) })).error || ''));
  add('report validation rejects short details', /at least 10/.test(validateReport(reportBody({ details: 'short' })).error || ''));
  add('report validation rejects overlong details', /at most 4000/.test(validateReport(reportBody({ details: 'x'.repeat(4001) })).error || ''));
  add('report validation rejects unknown type', /valid report type/.test(validateReport(reportBody({ type: 'other' })).error || ''));
  add('report validation rejects unknown system', /valid system/.test(validateReport(reportBody({ system: 'Z' })).error || ''));
  add('result report requires a system and outcome', /require a system/.test(validateReport(reportBody({ type: 'result' })).error || ''));
  add('result report with system + outcome passes', !!validateReport(reportBody({ type: 'result', system: 'A', outcome: 'Clear result on demo portrait' })).report);
  add('report validation strips control characters and trims', validateReport(reportBody({ title: '  Title\u0000 here  ', details: '  Details\u0007 with enough text.  ' })).report?.title === 'Title here');

  /* ---------------- publicRelPath allowlist ---------------- */
  const allowed = ['/', '/index.html', '/sw.js', '/robots.txt', '/manifest.webmanifest', '/assets/js/app.js', '/assets/css/app.css', '/assets/models/communityforensics-vit-int8.onnx', '/data/registry.json', '/data/logs_sample.jsonl', '/evidence/log_benchmark.json', '/evidence/test_receipt.json', '/evidence/media_benchmark_heuristic_v1.json'];
  const denied = ['/server.mjs', '/package.json', '/serve.py', '/README.md', '/DEPLOY.md', '/netlify.toml', '/_headers', '/.gitignore', '/.git/config', '/tests/run_tests.mjs', '/tests/test_server.mjs', '/tools/stage_public.py', '/trial/anything.txt', '/submission/Solus_2027_Trailblazer_Skyline.pdf', '/docs/screenshots/home.png', '/benchmark_media/x.jpg', '/video/master.mp4', '/var/solus-beta.sqlite', '/evidence/data_boundary.md', '/evidence/server_test.json', '/data/anything-else.json', '/assets/../server.mjs', '/assets/js/../../server.mjs', '/../server.mjs', '/%2e%2e/server.mjs', '/assets/%2e%2e/%2e%2e/server.mjs', '/assets\\..\\server.mjs', '/index.html%00', '/.env', '/assets/.hidden.js'];
  add('publicRelPath allows the public site allowlist', allowed.every((p) => publicRelPath(p) !== null), allowed.filter((p) => publicRelPath(p) === null).join(', ') || `${allowed.length} allowed paths`);
  add('publicRelPath denies non-public files and traversal', denied.every((p) => publicRelPath(p) === null), denied.filter((p) => publicRelPath(p) !== null).join(', ') || `${denied.length} denied paths`);

  /* ---------------- HTTP static serving + headers ---------------- */
  const html = await req('/');
  add('GET / serves index.html', html.status === 200 && /<title>Solus/.test(html.text) && html.text.includes('Digital Trust. Cybersecurity. Intelligence.'));
  const csp = html.res.headers.get('content-security-policy') || '';
  add('static response has locked-down CSP', csp.includes("script-src 'self' 'wasm-unsafe-eval'") && csp.includes("script-src-attr 'none'") && csp.includes("connect-src 'self'") && csp.includes("frame-ancestors 'none'") && csp.includes("object-src 'none'") && !/https?:/.test(csp), csp.slice(0, 120) + '…');
  add('static response has HSTS, nosniff, no-referrer, DENY framing, COOP/CORP, Permissions-Policy', html.res.headers.get('strict-transport-security') === 'max-age=31536000; includeSubDomains' && html.res.headers.get('x-content-type-options') === 'nosniff' && html.res.headers.get('referrer-policy') === 'no-referrer' && html.res.headers.get('x-frame-options') === 'DENY' && html.res.headers.get('cross-origin-opener-policy') === 'same-origin' && html.res.headers.get('cross-origin-resource-policy') === 'same-origin' && /camera=\(\)/.test(html.res.headers.get('permissions-policy') || ''));
  const swRes = await req('/sw.js');
  add('sw.js is served with no-cache and Service-Worker-Allowed', swRes.status === 200 && swRes.res.headers.get('cache-control') === 'no-cache, max-age=0' && swRes.res.headers.get('service-worker-allowed') === '/');
  const assetRes = await req('/assets/js/validation.js');
  add('public JS asset is served with revalidating cache and JS content type', assetRes.status === 200 && /javascript/.test(assetRes.res.headers.get('content-type') || '') && /must-revalidate/.test(assetRes.res.headers.get('cache-control') || ''));
  add('assets get the public, max-age=3600, must-revalidate cache header', assetRes.res.headers.get('cache-control') === 'public, max-age=3600, must-revalidate', assetRes.res.headers.get('cache-control'));
  for (const p of ['/server.mjs', '/tests/run_tests.mjs', '/submission/Solus_2027_Trailblazer_Skyline.pdf', '/trial/anything', '/docs/screenshots/home.png', '/tools/stage_public.py', '/var/solus-beta.sqlite', '/.git/config', '/evidence/data_boundary.md', '/package.json', '/%2e%2e/server.mjs', '/assets/%2e%2e/server.mjs']) {
    const r = await req(p);
    add(`HTTP deny ${p} → 404`, r.status === 404, `status ${r.status}`);
  }
  const head = await req('/assets/css/app.css', { method: 'HEAD' });
  add('HEAD /assets/css/app.css returns headers without a body', head.status === 200 && Number(head.res.headers.get('content-length')) > 1000 && head.text === '', `length ${head.res.headers.get('content-length')}`);
  const postStatic = await req('/index.html', { method: 'POST' });
  add('POST to a static file is rejected with 405 + Allow', postStatic.status === 405 && postStatic.res.headers.get('allow') === 'GET, HEAD');
  const health = await req('/api/health');
  add('GET /api/health reports the beta service with no-store', health.status === 200 && health.json?.service === 'solus-public-beta' && health.res.headers.get('cache-control') === 'no-store');
  add('unknown API route returns 404 JSON', (await req('/api/nope')).status === 404 && (await req('/api/reports')).status === 404);

  /* ---------------- report submission API ---------------- */
  const reportsBefore = db.prepare('SELECT COUNT(*) AS n FROM reports').get().n;
  const okReport = await req('/api/reports', { method: 'POST', ip: '198.51.100.11', body: reportBody({ title: '  First public beta bug  ', details: 'Details with enough characters to pass validation.' }) });
  add('valid report is stored with a SOL reference', okReport.status === 201 && /^SOL-\d{8}-[0-9A-F]{6}$/.test(okReport.json?.reference || ''), okReport.json?.reference);
  const stored = db.prepare('SELECT * FROM reports WHERE id = ?').get(okReport.json.reference);
  add('stored report has trimmed title, status new, and no IP column', stored?.title === 'First public beta bug' && stored?.status === 'new' && !('ip' in stored), JSON.stringify(stored && { title: stored.title, status: stored.status }));
  add('reports table has no IP or user-agent columns', !db.prepare('PRAGMA table_info(reports)').all().some((c) => /ip|agent|user/i.test(c.name)));

  const cross = await req('/api/reports', { method: 'POST', ip: '198.51.100.12', origin: 'https://evil.example', body: reportBody() });
  add('cross-origin report is blocked with 403', cross.status === 403 && /Cross-origin/.test(cross.json?.error || ''));
  const sameOrigin = await req('/api/reports', { method: 'POST', ip: '198.51.100.13', origin: base, body: reportBody({ title: 'Same origin report' }) });
  add('same-origin report with Origin header is accepted', sameOrigin.status === 201, `status ${sameOrigin.status}`);

  const wrongType = await req('/api/reports', { method: 'POST', ip: '198.51.100.14', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(reportBody()) });
  add('non-JSON Content-Type is rejected with 415', wrongType.status === 415);
  const badJson = await req('/api/reports', { method: 'POST', ip: '198.51.100.15', headers: { 'Content-Type': 'application/json' }, body: '{not json' });
  add('malformed JSON is rejected with 400', badJson.status === 400 && /valid JSON/.test(badJson.json?.error || ''));
  const arrayBody = await req('/api/reports', { method: 'POST', ip: '198.51.100.16', headers: { 'Content-Type': 'application/json' }, body: '[1,2,3]' });
  add('JSON array body is rejected with 400', arrayBody.status === 400);
  const huge = await req('/api/reports', { method: 'POST', ip: '198.51.100.17', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...GOOD, padding: 'x'.repeat(17 * 1024) }) });
  add('oversized JSON body is rejected with 413', huge.status === 413, `status ${huge.status}`);
  const noConsent = await req('/api/reports', { method: 'POST', ip: '198.51.100.18', body: reportBody({ consent: false }) });
  add('report without consent is rejected with 422', noConsent.status === 422 && /Confirm/.test(noConsent.json?.error || ''));

  const beforeHoney = db.prepare('SELECT COUNT(*) AS n FROM reports').get().n;
  const honey = await req('/api/reports', { method: 'POST', ip: '198.51.100.19', body: reportBody({ website: 'https://spam.example', title: 'Spam bot report' }) });
  add('honeypot report gets a fake 201 reference and is not stored', honey.status === 201 && /-HONEY$/.test(honey.json?.reference || '') && db.prepare('SELECT COUNT(*) AS n FROM reports').get().n === beforeHoney, honey.json?.reference);

  const extraFields = await req('/api/reports', { method: 'POST', ip: '198.51.100.20', body: { ...reportBody({ title: 'Report with extra fields' }), file: 'AAAA', mediaBase64: 'BBBB', adminNote: 'injected', status: 'resolved' } });
  const extraRow = extraFields.json?.reference ? db.prepare('SELECT * FROM reports WHERE id = ?').get(extraFields.json.reference) : null;
  add('unexpected body fields (file, media, status, admin_note) are ignored', extraFields.status === 201 && extraRow && extraRow.status === 'new' && extraRow.admin_note === '', extraFields.status);

  const xss = await req('/api/reports', { method: 'POST', ip: '198.51.100.21', body: reportBody({ title: '<img src=x onerror=alert(1)>', details: '<script>alert(1)</script> details for the stored text report.' }) });
  add('HTML/script payload is stored as plain text (escaped at render time)', xss.status === 201 && db.prepare('SELECT title, details FROM reports WHERE id = ?').get(xss.json.reference)?.title === '<img src=x onerror=alert(1)>');

  // Report rate limit: 5 per 10 minutes per IP.
  const rlIp = '203.0.113.77';
  const rlStatuses = [];
  for (let i = 0; i < 5; i++) rlStatuses.push((await req('/api/reports', { method: 'POST', ip: rlIp, body: reportBody({ title: `Rate limit report ${i}` }) })).status);
  const rlSixth = await req('/api/reports', { method: 'POST', ip: rlIp, body: reportBody({ title: 'Rate limit report 6' }) });
  add('report submission is limited to 5 per IP per window, then 429 + Retry-After', rlStatuses.every((s) => s === 201) && rlSixth.status === 429 && Number(rlSixth.res.headers.get('retry-after')) > 0, `statuses ${rlStatuses.join(',')} → ${rlSixth.status}`);

  /* ---------------- admin login + sessions ---------------- */
  const sessionAnon = await req('/api/admin/session');
  add('admin session probe returns 200 authenticated:false when signed out', sessionAnon.status === 200 && sessionAnon.json?.authenticated === false);
  add('admin reports endpoint requires auth', (await req('/api/admin/reports')).status === 401);
  add('admin audit endpoint requires auth', (await req('/api/admin/audit')).status === 401);

  const badLogin = await req('/api/admin/login', { method: 'POST', ip: '198.51.100.31', body: { username: 'admin', password: 'wrong password 123' } });
  add('wrong admin password returns generic 401', badLogin.status === 401 && badLogin.json?.error === 'Invalid username or password.');
  const sqliLogin = await req('/api/admin/login', { method: 'POST', ip: '198.51.100.32', body: { username: "admin' OR 1=1 --", password: 'anything at all' } });
  add('SQL-injection style username fails with 401', sqliLogin.status === 401);
  const wrongOriginLogin = await req('/api/admin/login', { method: 'POST', ip: '198.51.100.33', origin: 'https://evil.example', body: { username: 'admin', password: 'correct horse battery staple' } });
  add('cross-origin admin login is blocked with 403', wrongOriginLogin.status === 403);

  const loginRes = await req('/api/admin/login', { method: 'POST', ip: '198.51.100.34', origin: base, body: { username: 'admin', password: 'correct horse battery staple' } });
  const setCookie = setCookieOf(loginRes.res);
  const cookie = cookiePair(setCookie);
  const csrf = loginRes.json?.csrfToken || '';
  add('correct admin login returns user + CSRF token', loginRes.status === 200 && loginRes.json?.ok === true && loginRes.json?.user?.username === 'admin' && /^[0-9a-f]{48}$/.test(csrf));
  add('session cookie is HttpOnly, SameSite=Strict, Path=/, Max-Age, and not Secure over HTTP', /HttpOnly/.test(setCookie) && /SameSite=Strict/.test(setCookie) && /Path=\//.test(setCookie) && /Max-Age=28800/.test(setCookie) && !/Secure/.test(setCookie), setCookie.replace(/=[^;]+/, '=<redacted>'));
  add('login response never includes the password hash', !JSON.stringify(loginRes.json).includes('scrypt$'));

  const httpsLogin = await req('/api/admin/login', { method: 'POST', ip: '198.51.100.35', headers: { 'X-Forwarded-Proto': 'https' }, body: { username: 'admin', password: 'correct horse battery staple' } });
  add('Secure flag is added to the cookie when the request is HTTPS', /;\s*Secure/.test(setCookieOf(httpsLogin.res)), setCookieOf(httpsLogin.res).replace(/=[^;]+/, '=<redacted>'));

  const session = await req('/api/admin/session', { cookie });
  add('session endpoint returns authenticated user + CSRF with cookie', session.status === 200 && session.json?.authenticated === true && session.json?.csrfToken === csrf);
  const badSession = await req('/api/admin/session', { cookie: 'solus_admin_session=not-a-real-token' });
  add('forged session cookie is rejected', badSession.status === 200 && badSession.json?.authenticated === false);

  // Login rate limit: 8 attempts per IP + username, 9th → 429.
  const loginRlIp = '203.0.113.88';
  const loginRlStatuses = [];
  for (let i = 0; i < 8; i++) loginRlStatuses.push((await req('/api/admin/login', { method: 'POST', ip: loginRlIp, body: { username: 'admin', password: 'definitely wrong password' } })).status);
  const loginNinth = await req('/api/admin/login', { method: 'POST', ip: loginRlIp, body: { username: 'admin', password: 'correct horse battery staple' } });
  add('login attempts are limited to 8 per IP+username, then 429 even with the right password', loginRlStatuses.every((s) => s === 401) && loginNinth.status === 429 && Number(loginNinth.res.headers.get('retry-after')) > 0, `statuses ${loginRlStatuses.join(',')} → ${loginNinth.status}`);

  /* ---------------- admin report list / filters ---------------- */
  const makeReport = (ip, body) => req('/api/reports', { method: 'POST', ip, body: reportBody(body) });
  const rBug = await makeReport('198.51.100.41', { type: 'bug', title: 'Filtered bug alpha', details: 'Bug details for filter test alpha.' });
  const rFeature = await makeReport('198.51.100.42', { type: 'feature', title: 'Filtered feature beta', details: 'Feature details for filter test beta.' });
  const rResult = await makeReport('198.51.100.43', { type: 'result', system: 'A', outcome: 'Real portrait cleared with a low fake probability', title: 'Filtered result gamma', details: 'Result details for filter test gamma.' });

  const listAll = await req('/api/admin/reports?limit=100', { cookie });
  add('admin report list returns reports, total, and per-status counts', listAll.status === 200 && Array.isArray(listAll.json?.reports) && listAll.json.total >= 3 && typeof listAll.json.counts?.new === 'number', `total ${listAll.json?.total}`);
  const listType = await req('/api/admin/reports?type=feature', { cookie });
  add('admin list can filter by type', listType.status === 200 && listType.json.reports.length >= 1 && listType.json.reports.every((r) => r.type === 'feature'), `${listType.json?.reports?.length} feature reports`);
  const listQ = await req('/api/admin/reports?q=alpha', { cookie });
  add('admin list can search id/title/details', listQ.status === 200 && listQ.json.reports.some((r) => r.id === rBug.json.reference) && !listQ.json.reports.some((r) => r.id === rFeature.json.reference));
  const listWildcard = await req('/api/admin/reports?q=%25', { cookie });
  const listInjection = await req('/api/admin/reports?q=' + encodeURIComponent("' OR 1=1 --"), { cookie });
  add('search escapes LIKE wildcards and SQL injection text', listWildcard.status === 200 && listWildcard.json.reports.length === 0 && listInjection.status === 200 && listInjection.json.reports.length === 0, `% → ${listWildcard.json?.reports?.length}, injection → ${listInjection.json?.reports?.length}`);
  const listLimit = await req('/api/admin/reports?limit=2&offset=0', { cookie });
  add('admin list honors limit/offset pagination', listLimit.status === 200 && listLimit.json.reports.length === 2 && listLimit.json.limit === 2);
  add('admin list rejects non-numeric limit safely', (await req('/api/admin/reports?limit=abc', { cookie })).status === 200);

  const bugId = rBug.json.reference;
  const featureId = rFeature.json.reference;

  /* ---------------- admin PATCH / DELETE with CSRF ---------------- */
  const patchNoCsrf = await req(`/api/admin/reports/${bugId}`, { method: 'PATCH', cookie, body: { status: 'triaged', adminNote: 'n' } });
  add('PATCH without CSRF token is rejected with 403', patchNoCsrf.status === 403 && /CSRF/.test(patchNoCsrf.json?.error || ''));
  const patchBadCsrf = await req(`/api/admin/reports/${bugId}`, { method: 'PATCH', cookie, csrf: 'deadbeef', body: { status: 'triaged', adminNote: 'n' } });
  add('PATCH with wrong CSRF token is rejected with 403', patchBadCsrf.status === 403);
  const patchBadOrigin = await req(`/api/admin/reports/${bugId}`, { method: 'PATCH', cookie, csrf, origin: 'https://evil.example', body: { status: 'triaged', adminNote: 'n' } });
  add('PATCH with wrong Origin is rejected with 403', patchBadOrigin.status === 403 && /Cross-origin/.test(patchBadOrigin.json?.error || ''));
  const patchNoAuth = await req(`/api/admin/reports/${bugId}`, { method: 'PATCH', csrf, body: { status: 'triaged' } });
  add('PATCH without a session is rejected with 401', patchNoAuth.status === 401);
  const patchBadStatus = await req(`/api/admin/reports/${bugId}`, { method: 'PATCH', cookie, csrf, body: { status: 'hacked' } });
  add('PATCH with invalid status is rejected with 422', patchBadStatus.status === 422);
  const patchLongNote = await req(`/api/admin/reports/${bugId}`, { method: 'PATCH', cookie, csrf, body: { status: 'triaged', adminNote: 'n'.repeat(2001) } });
  add('PATCH with overlong admin note is rejected with 422', patchLongNote.status === 422);
  const patchOk = await req(`/api/admin/reports/${bugId}`, { method: 'PATCH', cookie, csrf, origin: base, body: { status: 'triaged', adminNote: 'Reproduced locally on Chrome.' } });
  add('valid PATCH updates status and admin note', patchOk.status === 200 && patchOk.json?.report?.status === 'triaged' && patchOk.json?.report?.adminNote === 'Reproduced locally on Chrome.');
  const listResolved = await req('/api/admin/reports?status=triaged', { cookie });
  add('status filter returns the updated report', listResolved.status === 200 && listResolved.json.reports.some((r) => r.id === bugId) && listResolved.json.reports.every((r) => r.status === 'triaged'));
  const getOne = await req(`/api/admin/reports/${bugId}`, { cookie });
  add('single report GET returns the updated report', getOne.status === 200 && getOne.json?.report?.id === bugId && getOne.json.report.status === 'triaged');
  const getMissing = await req('/api/admin/reports/SOL-00000000-NOPE00', { cookie });
  add('missing report returns 404', getMissing.status === 404);
  const getNoAuth = await req(`/api/admin/reports/${bugId}`);
  add('single report GET requires auth', getNoAuth.status === 401);

  const delNoCsrf = await req(`/api/admin/reports/${featureId}`, { method: 'DELETE', cookie });
  add('DELETE without CSRF token is rejected with 403', delNoCsrf.status === 403);
  const delOk = await req(`/api/admin/reports/${featureId}`, { method: 'DELETE', cookie, csrf, origin: base });
  add('valid DELETE removes the report', delOk.status === 200 && delOk.json?.ok === true && db.prepare('SELECT id FROM reports WHERE id = ?').get(featureId) === undefined);
  const delAgain = await req(`/api/admin/reports/${featureId}`, { method: 'DELETE', cookie, csrf });
  add('deleting an already-deleted report returns 404', delAgain.status === 404);

  const audit = await req('/api/admin/audit', { cookie });
  const actions = (audit.json?.entries || []).map((e) => e.action);
  add('audit log records login, update, delete in order', audit.status === 200 && actions.includes('admin.login') && actions.includes('report.update') && actions.includes('report.delete') && actions.indexOf('report.delete') < actions.indexOf('report.update'), actions.slice(0, 6).join(','));
  const updateEntry = (audit.json?.entries || []).find((e) => e.action === 'report.update' && e.targetId === bugId);
  add('audit update entry names the actor, target, and status change', updateEntry?.actor === 'admin' && /status new -> triaged/.test(updateEntry?.detail || ''), JSON.stringify(updateEntry));
  add('audit log does not contain password or session token data', !JSON.stringify(audit.json).includes('correct horse') && !JSON.stringify(audit.json).includes(csrf) && !JSON.stringify(audit.json).includes(cookie.split('=')[1] || 'x'));

  /* ---------------- logout ---------------- */
  const logoutNoCsrf = await req('/api/admin/logout', { method: 'POST', cookie });
  add('logout without CSRF token is rejected with 403', logoutNoCsrf.status === 403);
  const logoutOk = await req('/api/admin/logout', { method: 'POST', cookie, csrf, origin: base });
  const logoutCookie = setCookieOf(logoutOk.res);
  const afterLogout = await req('/api/admin/session', { cookie });
  add('logout clears the cookie with Max-Age=0 and deletes the session', logoutOk.status === 200 && /Max-Age=0/.test(logoutCookie) && afterLogout.status === 200 && afterLogout.json?.authenticated === false, logoutCookie.replace(/=[^;]*/, '=<redacted>'));
  add('audit log records admin.logout', db.prepare("SELECT COUNT(*) AS n FROM audit_log WHERE action = 'admin.logout'").get().n >= 1);

  /* ---------------- retention purge ---------------- */
  const oldIso = new Date(Date.now() - 91 * 86400000).toISOString();
  const recentIso = new Date(Date.now() - 10 * 86400000).toISOString();
  const oldAuditIso = new Date(Date.now() - 400 * 86400000).toISOString();
  db.prepare("INSERT INTO reports (id, created_at, type, title, details, system, outcome, contact, page, status, admin_note, updated_at) VALUES ('SOL-OLD-000001', ?, 'bug', 'Old report', 'Old report details here.', 'not_applicable', '', '', '', 'new', '', ?)").run(oldIso, oldIso);
  db.prepare("INSERT INTO reports (id, created_at, type, title, details, system, outcome, contact, page, status, admin_note, updated_at) VALUES ('SOL-RECENT-01', ?, 'bug', 'Recent report', 'Recent report details here.', 'not_applicable', '', '', '', 'new', '', ?)").run(recentIso, recentIso);
  db.prepare('INSERT INTO audit_log (at, actor, action, target_id, detail) VALUES (?, ?, ?, ?, ?)').run(oldAuditIso, 'admin', 'old.action', '', '');
  db.prepare('INSERT INTO audit_log (at, actor, action, target_id, detail) VALUES (?, ?, ?, ?, ?)').run(recentIso, 'admin', 'recent.action', '', '');
  db.prepare('INSERT INTO sessions (token_hash, user_id, csrf_token, created_at, expires_at) VALUES (?, 1, ?, ?, ?)').run('expired-session-hash', 'csrf', Date.now() - 20000, Date.now() - 10000);
  const removed = purgeExpired(db);
  add('retention purge deletes reports older than the retention window', removed === 1 && db.prepare("SELECT id FROM reports WHERE id = 'SOL-OLD-000001'").get() === undefined);
  add('retention purge keeps recent reports', db.prepare("SELECT id FROM reports WHERE id = 'SOL-RECENT-01'").get() !== undefined);
  add('retention purge trims old audit entries but keeps recent ones', db.prepare("SELECT id FROM audit_log WHERE action = 'old.action'").get() === undefined && db.prepare("SELECT id FROM audit_log WHERE action = 'recent.action'").get() !== undefined);
  add('retention purge removes expired sessions', db.prepare("SELECT token_hash FROM sessions WHERE token_hash = 'expired-session-hash'").get() === undefined);

  /* ---------------- staging script allowlist ---------------- */
  const tmpStage = fs.mkdtempSync(path.join(ROOT, '.stage-test-'));
  try {
    const pythonCmd = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
    const staged = spawnSync(pythonCmd, [path.join('tools', 'stage_public.py'), tmpStage], { cwd: ROOT, encoding: 'utf8' });
    if (staged.status !== 0) {
      add('tools/stage_public.py runs successfully', false, (staged.stderr || staged.stdout || '').slice(0, 300));
    } else {
      add('tools/stage_public.py runs successfully', true, (staged.stdout || '').split('\n')[0]);
      const stagedFiles = [];
      const walk = (dir) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) walk(full);
          else stagedFiles.push(path.relative(tmpStage, full).replace(/\\/g, '/'));
        }
      };
      walk(tmpStage);
      const mustHave = ['index.html', 'manifest.webmanifest', 'sw.js', 'robots.txt', '_headers', 'assets/css/app.css', 'assets/js/app.js', 'assets/js/validation.js', 'assets/models/communityforensics-vit-int8.onnx', 'assets/vendor/ort/ort-wasm-simd-threaded.wasm', 'assets/samples/demo_real_portrait.jpg', 'data/registry.json', 'data/logs_sample.jsonl', 'evidence/log_benchmark.json', 'evidence/test_receipt.json', 'evidence/media_benchmark.json'];
      const missing = mustHave.filter((f) => !stagedFiles.includes(f));
      add('staged public site contains the required public files', missing.length === 0, missing.join(', ') || `${stagedFiles.length} files staged`);
      const forbidden = stagedFiles.filter((f) => /^(server\.mjs|package\.json|serve\.py|README\.md|QUICKSTART\.md|DEPLOY\.md|netlify\.toml|vercel\.json|trial\/|submission\/|tests\/|tools\/|docs\/|benchmark_media\/|video\/|var\/|\.git\/|\.github\/|\.env)/.test(f) || /\.sqlite/.test(f) || /^evidence\/(?!log_benchmark\.json$|test_receipt\.json$|adversarial_results\.json$|media_benchmark\.json$|media_benchmark_heuristic_v1\.json$)/.test(f) || /^data\/(?!registry\.json$|logs_sample\.jsonl$)/.test(f));
      add('staged public site excludes private, test, server, and database files', forbidden.length === 0, forbidden.slice(0, 8).join(', ') || 'no forbidden files');
    }
  } finally {
    try { fs.rmSync(tmpStage, { recursive: true, force: true }); } catch { /* ignore */ }
  }
} finally {
  await new Promise((resolve) => server.close(resolve));
  try { db.close(); } catch { /* ignore */ }
}

const passed = checks.filter((c) => c.pass).length;
const failed = checks.length - passed;
const receipt = {
  schema: 'solus.server_test/1',
  suite: 'Solus public-beta server security tests',
  ranAt: new Date().toISOString(),
  runtime: `Node.js ${process.version}`,
  database: 'in-memory SQLite via node:sqlite',
  total: checks.length,
  passed,
  failed,
  allPassed: failed === 0,
  note: 'Runs a real local HTTP server against an in-memory database; no production credentials, network, or persistent data are used.',
  checks,
};
fs.mkdirSync(path.dirname(EVIDENCE), { recursive: true });
fs.writeFileSync(EVIDENCE, JSON.stringify(receipt, null, 2));

console.log(`\nSolus server security tests: ${passed}/${checks.length} passed, ${failed} failed`);
if (failed) for (const c of checks.filter((x) => !x.pass)) console.log(`FAIL  ${c.name} — ${c.detail}`);
process.exit(failed ? 1 : 0);
