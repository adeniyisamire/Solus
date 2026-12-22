/* End-to-end software test for the offline trial instrument (trial/index.html).
 *
 * Uses SYNTHETIC software-test sessions in a temporary headless-Chrome profile.
 * These are not human participants and must never be reported as trial data.
 * Verifies: practice mode leaves no storage, real sessions alternate display
 * order, 12 case views per session, saved answers and scoring metadata, final
 * preference mapping, CSV/JSON exports, and zero network requests.
 *
 * Run: node tests/test_trial.mjs
 * Optional screenshots: node tests/test_trial.mjs --shots
 *   -> writes PNGs to the OS temp folder under solus-trial-shots/.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import vm from 'node:vm';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean);
const CHROME = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
const SHOTS_DIR = process.argv.includes('--shots') ? path.join(os.tmpdir(), 'solus-trial-shots') : null;
const SMALL_SCREEN = process.argv.includes('--small');
const MOBILE = process.argv.includes('--mobile');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const casesCode = fs.readFileSync(path.join(ROOT, 'trial', 'cases.js'), 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(casesCode, sandbox);
const CASES = sandbox.window.SOLUS_TRIAL_CASES;
const CASE_BY_ID = Object.fromEntries(CASES.map((c) => [c.id, c]));

function assert(cond, msg) {
  if (!cond) throw new Error('ASSERT: ' + msg);
  console.log('  ok  ' + msg);
}
function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.on('error', reject);
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
  });
}

class CDP {
  constructor(wsUrl) { this.wsUrl = wsUrl; this.id = 0; this.pending = new Map(); this.events = []; }
  async open() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', () => reject(new Error('CDP WebSocket failed')), { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      let msg; try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id); this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error))); else resolve(msg.result);
      } else if (msg.method) this.events.push(msg);
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => { this.pending.set(id, { resolve, reject }); this.ws.send(JSON.stringify({ id, method, params })); });
  }
  async eval(expression, awaitPromise = false) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true });
    if (r.exceptionDetails) throw new Error('Page exception: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result?.value;
  }
  async poll(fn, label, timeoutMs = 8000) {
    const start = Date.now();
    let last;
    while (Date.now() - start < timeoutMs) {
      last = await fn();
      if (last) return last;
      await sleep(25);
    }
    throw new Error('Timed out waiting for ' + label + ' (last=' + JSON.stringify(last) + ')');
  }
  async shot(name) {
    if (!SHOTS_DIR) return;
    fs.mkdirSync(SHOTS_DIR, { recursive: true });
    const r = await this.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
    fs.writeFileSync(path.join(SHOTS_DIR, name), Buffer.from(r.data, 'base64'));
  }
  close() { try { this.ws.close(); } catch { /* ignore */ } }
}

/* Synthetic software-test plans. Correct answers come from cases.js; wrong
 * answers are chosen deterministically from each case's distractors. */
function makeChoices(mode) {
  const out = {};
  for (const c of CASES) {
    const correctDiag = c.diagnostic.options.find((o) => o.correct).id;
    const correctAct = c.action.options.find((o) => o.category === 'correct').id;
    const wrongDiag = c.diagnostic.options.find((o) => !o.correct).id;
    const overTrust = c.action.options.find((o) => o.category === 'over_trust').id;
    out[c.id] = mode === 'correct'
      ? { diag: correctDiag, act: correctAct, conf: 4 }
      : { diag: wrongDiag, act: overTrust, conf: 2 };
  }
  return out;
}

async function playSession(cdp, opts) {
  await cdp.poll(() => cdp.eval(`!!document.getElementById('consent-form')`), 'welcome screen');
  if (opts.shotPrefix) { await sleep(260); await cdp.shot(`${opts.shotPrefix}-welcome.png`); }
  const startDisabled = await cdp.eval(`document.getElementById('start-btn').disabled`);
  assert(startDisabled === true, 'Start session is disabled before consent');
  const expectedFirst = opts.expectedIndex % 2 === 0 ? 'baseline' : 'solus';
  const expectedSecond = expectedFirst === 'baseline' ? 'solus' : 'baseline';
  await cdp.eval(`(() => {
    document.getElementById('role').value = ${JSON.stringify(opts.role)};
    document.getElementById('consent').click();
  })()`);
  await cdp.poll(() => cdp.eval(`!document.getElementById('start-btn').disabled`), 'start enabled after consent');
  await cdp.eval(`document.getElementById('start-btn').click()`);
  await cdp.poll(() => cdp.eval(`!!document.querySelector('[data-act="begin-block"]')`), 'Display 1 intro');
  const intro = await cdp.eval(`document.querySelector('.center-card h1')?.textContent`);
  assert(intro.includes('Display 1'), 'session starts with Display 1 intro');

  const blockOrders = [];
  for (let blockIdx = 0; blockIdx < 2; blockIdx++) {
    const expectedView = blockIdx === 0 ? expectedFirst : expectedSecond;
    const viewPlan = expectedView === 'baseline' ? opts.plan.baseline : opts.plan.solus;
    await cdp.poll(() => cdp.eval(`!!document.querySelector('[data-act="begin-block"]')`), 'block intro');
    const blockIntro = await cdp.eval(`document.querySelector('.center-card h1')?.textContent`);
    assert(blockIntro.includes('Display ' + (blockIdx + 1)), `block ${blockIdx + 1} intro names Display ${blockIdx + 1}`);
    if (opts.shotPrefix) { await sleep(260); await cdp.shot(`${opts.shotPrefix}-block-${blockIdx + 1}.png`); }
    await cdp.eval(`document.querySelector('[data-act="begin-block"]').click()`);
    await cdp.poll(() => cdp.eval(`!!document.querySelector('section[data-case-id]')`), 'first case');

    const seenIds = [];
    for (let i = 0; i < CASES.length; i++) {
      const info = await cdp.eval(`(() => {
        const s = document.querySelector('section[data-case-id]');
        if (!s) return null;
        return {
          caseId: s.getAttribute('data-case-id'), view: s.getAttribute('data-view'),
          nDiag: document.querySelectorAll('input[name="diagnostic"]').length,
          nAct: document.querySelectorAll('input[name="action"]').length,
          nConf: document.querySelectorAll('input[name="confidence"]').length,
          progress: s.querySelector('.case-top .meta:last-child')?.textContent,
          body: s.innerText
        };
      })()`);
      assert(!!info, `case view ${i + 1} visible`);
      assert(info.nDiag === 4 && info.nAct === 4 && info.nConf === 5, `${info.caseId}: 4 diagnostic, 4 action, 5 confidence choices visible`);
      assert(info.view === expectedView, `${info.caseId}: shows assigned view (${expectedView})`);
      const visibleText = info.body.toLowerCase();
      if (expectedView === 'baseline') {
        assert(visibleText.includes('illustrative mock-up') && visibleText.includes('not a real product'), `${info.caseId}: baseline is visibly labelled illustrative mock-up, not a real product`);
        assert(!visibleText.includes('separated evidence'), `${info.caseId}: baseline view does not show separated cards`);
      } else {
        assert(visibleText.includes('separated evidence') && visibleText.includes('constructed example'), `${info.caseId}: separated view is visibly labelled constructed example`);
        assert(!visibleText.includes('not a real product') && !visibleText.includes('trust score:'), `${info.caseId}: separated view shows no combined score`);
      }
      const expectedProgress = `${blockIdx * 6 + i + 1} / 12`;
      assert(info.progress === expectedProgress, `${info.caseId}: progress reads ${expectedProgress}`);
      const c = CASE_BY_ID[info.caseId];
      assert(!!c, `known case id ${info.caseId}`);
      assert(info.body.includes(c.scenario), `${info.caseId}: scenario text matches cases.js`);
      seenIds.push(info.caseId);

      const choice = viewPlan[info.caseId];
      await cdp.eval(`(() => {
        document.querySelector('label[for="diag-${choice.diag}"]').click();
        document.querySelector('label[for="act-${choice.act}"]').click();
        document.querySelector('label[for="conf-${choice.conf}"]').click();
      })()`);
      await cdp.poll(() => cdp.eval(`!document.getElementById('next-btn')?.disabled`), 'next enabled');
      const nextLabel = await cdp.eval(`document.getElementById('next-btn').textContent`);
      if (opts.shotPrefix) {
        await sleep(280);
        await cdp.shot(`${opts.shotPrefix}-${blockIdx + 1}-${String(i + 1).padStart(2, '0')}-${expectedView}-${info.caseId}.png`);
      }
      await cdp.eval(`document.getElementById('next-btn').click()`);
      if (i < CASES.length - 1) {
        await cdp.poll(async () => {
          const id = await cdp.eval(`document.querySelector('section[data-case-id]')?.getAttribute('data-case-id')`);
          return id && id !== info.caseId;
        }, 'next case');
      } else if (blockIdx === 0) {
        assert(nextLabel === 'Finish Display 1', 'last case of Display 1 button says Finish Display 1');
        await cdp.poll(() => cdp.eval(`!!document.querySelector('[data-act="begin-block"]')`), 'Display 2 intro');
        const intro2 = await cdp.eval(`document.querySelector('.center-card h1')?.textContent`);
        assert(intro2.includes('Display 2'), 'after first block the next screen introduces Display 2');
      } else {
        assert(nextLabel === 'Finish Display 2', 'last case of Display 2 button says Finish Display 2');
        await cdp.poll(() => cdp.eval(`!!document.getElementById('final-form')`), 'final preference screen');
        if (opts.shotPrefix) { await sleep(260); await cdp.shot(`${opts.shotPrefix}-final.png`); }
      }
    }
    assert(new Set(seenIds).size === 6, `Display ${blockIdx + 1}: all six distinct cases shown once`);
    blockOrders.push(seenIds);
  }

  const finalDisabled = await cdp.eval(`document.getElementById('finish-btn').disabled`);
  assert(finalDisabled === true, 'Finish session is disabled until a preference is chosen');
  await cdp.eval(`(() => {
    document.querySelector('input[name="preference"][value="${opts.preference}"]').click();
    document.getElementById('reason').value = ${JSON.stringify(opts.reason)};
  })()`);
  await cdp.poll(() => cdp.eval(`!document.getElementById('finish-btn').disabled`), 'finish enabled');
  await cdp.eval(`document.getElementById('finish-btn').click()`);
  await cdp.poll(() => cdp.eval(`!!document.querySelector('.done-head')`), 'debrief screen');
  if (opts.shotPrefix) { await sleep(260); await cdp.shot(`${opts.shotPrefix}-done.png`); }
  const done = await cdp.eval(`document.querySelector('.done-badge').closest('.center-card').innerText`);
  assert(done.includes('That is the end of the study'), 'debrief thanks participant and tells them to hand back the laptop');
  assert(done.includes('Single Trust Score display (illustrative mock-up)'), 'debrief labels baseline as illustrative mock-up');
  assert(done.includes('Separated Evidence display (constructed Solus-format example)'), 'debrief labels separated display as constructed Solus-format example');
  assert(done.includes('not a validated test of accuracy'), 'debrief states small pilot limits');
  assert(opts.practice
    ? /in memory only; nothing saved/.test(done) && /Practice run complete/.test(done)
    : /sessions? saved on this browser/.test(done), 'debrief shows accurate saved/practice status');
  return { expectedFirst, expectedSecond, blockOrders, done };
}

const dbgPort = await freePort();
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'solus-trial-test-'));
const downloadsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'solus-trial-downloads-'));
const downloaded = (ext) => fs.readdirSync(downloadsDir).filter((f) => f.endsWith(ext) && !f.endsWith('.crdownload'));
const child = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
  '--hide-scrollbars', '--disable-background-networking', '--disable-sync', `--remote-debugging-port=${dbgPort}`,
  `--user-data-dir=${profile}`, '--window-size=1440,1000', 'about:blank',
], { stdio: 'ignore' });
let cdp;
try {
  let versionInfo;
  for (let i = 0; i < 120; i++) {
    try { versionInfo = await (await fetch(`http://127.0.0.1:${dbgPort}/json/version`)).json(); break; } catch { await sleep(150); }
  }
  if (!versionInfo) throw new Error('Chrome debug endpoint did not start');
  const target = await (await fetch(`http://127.0.0.1:${dbgPort}/json/new?${encodeURIComponent('about:blank')}`, { method: 'PUT' })).json();
  cdp = new CDP(target.webSocketDebuggerUrl);
  await cdp.open();
  await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Log.enable'); await cdp.send('Network.enable');
  try {
    await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadsDir, eventsEnabled: true });
  } catch {
    await cdp.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadsDir });
  }
  await cdp.send('Emulation.setDeviceMetricsOverride', MOBILE
    ? { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }
    : SMALL_SCREEN
      ? { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false }
      : { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  // Headless background targets can leave CSS entrance animations at frame 0.
  // Emulate reduced motion so screenshots show the settled screen.
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  const baseUrl = pathToFileURL(path.join(ROOT, 'trial', 'index.html')).href;

  console.log('1. Practice mode (?practice=1)');
  await cdp.send('Page.navigate', { url: baseUrl + '?practice=1' });
  await cdp.poll(() => cdp.eval(`!!document.getElementById('consent-form')`), 'practice welcome');
  await cdp.poll(() => cdp.eval(`document.getElementById('top-pill')?.textContent.includes('Practice')`), 'practice pill');
  const practicePlan = { baseline: makeChoices('correct'), solus: makeChoices('correct') };
  await playSession(cdp, { expectedIndex: 0, role: 'other', preference: 'none', reason: 'Practice comment only. (software test)', plan: practicePlan, practice: true });
  const practiceState = await cdp.eval(`({ raw: localStorage.getItem('solus.blindTrial.v1'), live: window.SOLUS_TRIAL_DEBUG.getStore().sessions.length, text: document.querySelector('.fac-bar')?.innerText })`);
  assert(practiceState.raw === null, 'practice mode writes nothing to localStorage');
  assert(practiceState.live === 1, 'practice session exists only in memory during practice');
  assert(/Practice mode/.test(practiceState.text) && /Nothing is saved or exported/.test(practiceState.text), 'practice facilitator bar says nothing is saved or exported');
  assert(!/Download JSON/.test(practiceState.text), 'practice mode shows no export buttons');

  console.log('2. Real session P01 (starts with Single Trust Score)');
  await cdp.send('Page.navigate', { url: baseUrl });
  await cdp.poll(() => cdp.eval(`!!document.getElementById('consent-form')`), 'real welcome');
  const cleanInitial = await cdp.eval(`({ raw: localStorage.getItem('solus.blindTrial.v1'), n: window.SOLUS_TRIAL_DEBUG.getStore().sessions.length })`);
  assert(cleanInitial.raw === null && cleanInitial.n === 0, 'leaving practice leaves real store empty');
  const plan1 = { baseline: makeChoices('correct'), solus: makeChoices('correct') };
  const p1 = await playSession(cdp, {
    expectedIndex: 0, role: 'student', preference: 'display1',
    reason: 'The checks were easier to read separately. (software test)', plan: plan1,
    shotPrefix: SHOTS_DIR ? (MOBILE ? 'trial-mobile' : 'trial-p01') : null,
  });
  assert(p1.expectedFirst === 'baseline', 'P01 order is baseline then separated (counterbalanced start)');
  assert(p1.blockOrders[0].join() !== p1.blockOrders[1].join(), 'P01 second block uses a different case order');
  assert(/1 session saved on this browser/.test(p1.done), 'P01 debrief reports one saved session');
  console.log('  downloading backup via the facilitator buttons after P01');
  await cdp.eval(`document.querySelector('[data-act="download-json"]').click()`);
  await cdp.poll(() => downloaded('.json').length >= 1, 'JSON browser download');
  await cdp.eval(`document.querySelector('[data-act="download-csv"]').click()`);
  await cdp.poll(() => downloaded('.csv').length >= 1, 'CSV browser download');
  const dlJson = JSON.parse(fs.readFileSync(path.join(downloadsDir, downloaded('.json')[0]), 'utf8'));
  const dlCsv = fs.readFileSync(path.join(downloadsDir, downloaded('.csv')[0]), 'utf8');
  assert(dlJson.schema === 'solus.trial.export/1' && dlJson.sessions.length === 1 && dlJson.sessions[0].sessionId === 'P01', 'downloaded JSON contains the saved session');
  assert(dlCsv.trim().split(/\r?\n/).length === 13, 'downloaded CSV contains header plus 12 P01 responses');
  await cdp.eval(`document.querySelector('[data-act="next-participant"]').click()`);
  await cdp.poll(() => cdp.eval(`!!document.getElementById('consent-form')`), 'welcome for P02');
  const afterP1 = await cdp.eval(`window.SOLUS_TRIAL_DEBUG.getStore()`);
  assert(afterP1.sessions.length === 1 && afterP1.orderCounter === 1, 'P01 persisted in the anonymous store');

  console.log('3. Real session P02 (starts with Separated Evidence)');
  const plan2 = { baseline: makeChoices('wrong'), solus: makeChoices('correct') };
  const p2 = await playSession(cdp, {
    expectedIndex: 1, role: 'teacher', preference: 'display1',
    reason: 'Separate records made the limits visible. (software test)', plan: plan2,
    shotPrefix: SHOTS_DIR && !MOBILE ? 'trial-p02' : null,
  });
  assert(p2.expectedFirst === 'solus', 'P02 order is separated then baseline (counterbalanced)');
  assert(/2 sessions saved on this browser/.test(p2.done), 'P02 debrief reports two saved sessions');
  await sleep(1100);
  await cdp.eval(`document.querySelector('[data-act="download-json"]').click()`);
  await cdp.poll(() => downloaded('.json').length >= 2, 'second JSON browser download (multiple downloads not blocked)');
  await cdp.eval(`document.querySelector('[data-act="download-csv"]').click()`);
  await cdp.poll(() => downloaded('.csv').length >= 2, 'second CSV browser download (multiple downloads not blocked)');
  const latestJsonName = downloaded('.json').sort((a, b) => fs.statSync(path.join(downloadsDir, b)).mtimeMs - fs.statSync(path.join(downloadsDir, a)).mtimeMs)[0];
  const dlJson2 = JSON.parse(fs.readFileSync(path.join(downloadsDir, latestJsonName), 'utf8'));
  assert(dlJson2.sessions.length === 2 && dlJson2.sessions[1].sessionId === 'P02', 'second downloaded JSON contains both sessions');

  console.log('4. Stored data and exports');
  const data = await cdp.eval(`window.SOLUS_TRIAL_DEBUG.buildExport()`);
  const csv = await cdp.eval(`window.SOLUS_TRIAL_DEBUG.buildCsv()`);
  assert(data.schema === 'solus.trial.export/1', 'export schema is solus.trial.export/1');
  assert(data.sessions.length === 2, 'export has two sessions');
  assert(data.sessions[0].sessionId === 'P01' && data.sessions[1].sessionId === 'P02', 'session IDs are P01 and P02');
  for (const s of data.sessions) {
    assert(s.completedAt && s.startedAt, `session ${s.sessionId} has start and completion timestamps`);
    assert(s.blocks.length === 2, `session ${s.sessionId} has two blocks`);
    assert(s.blocks[0].view === s.firstView && s.blocks[1].view === s.secondView, `session ${s.sessionId} block views match assignment`);
    assert(s.blocks[0].view !== s.blocks[1].view, `session ${s.sessionId} blocks use opposite views`);
    for (const b of s.blocks) {
      assert(b.responses.length === 6, `session ${s.sessionId} block ${b.block} has six responses`);
      assert(new Set(b.caseOrder).size === 6 && b.caseOrder.slice().sort().join() === 'C1,C2,C3,C4,C5,C6', `session ${s.sessionId} block ${b.block} case order is a permutation of six cases`);
      for (const r of b.responses) {
        assert(r.confidence >= 1 && r.confidence <= 5 && Number.isFinite(r.timeMs) && r.timeMs >= 0, `session ${s.sessionId} ${r.caseId}: confidence and time recorded`);
        assert(typeof r.diagnosticCorrect === 'boolean' && typeof r.actionCorrect === 'boolean', `session ${s.sessionId} ${r.caseId}: correctness flags recorded`);
        const c = CASE_BY_ID[r.caseId];
        assert(!!c.diagnostic.options.find((o) => o.id === r.diagnosticChoice) && !!c.action.options.find((o) => o.id === r.actionChoice), `session ${s.sessionId} ${r.caseId}: choices are valid option IDs`);
      }
    }
  }
  const s1 = data.sessions[0], s2 = data.sessions[1];
  assert(s1.role === 'student' && s1.preference === 'display1' && s1.reason.includes('software test'), 'P01 role/preference/reason stored');
  assert(s1.blocks.every((b) => b.responses.every((r) => r.diagnosticCorrect && r.actionCorrect)), 'P01 all 12 diagnostic and action answers marked correct');
  assert(s2.blocks[0].view === 'solus' && s2.blocks[1].view === 'baseline', 'P02 separated view first, baseline second');
  assert(s2.blocks[0].responses.every((r) => r.diagnosticCorrect && r.actionCorrect), 'P02 separated answers all marked correct');
  assert(s2.blocks[1].responses.every((r) => !r.diagnosticCorrect && !r.actionCorrect && r.actionCategory === 'over_trust'), 'P02 baseline distractors marked incorrect with over_trust category');

  const csvLines = csv.trim().split(/\r?\n/);
  assert(csvLines.length === 1 + 2 * 12, 'CSV has header plus 24 response rows');
  assert(csvLines[0].startsWith('sessionId,startedAt,completedAt,role,firstView,block,displayLabel,view,caseId'), 'CSV header is stable');
  const p1Lines = csvLines.filter((l) => l.startsWith('P01,'));
  const p1Base = p1Lines.filter((l) => l.split(',')[7] === 'baseline');
  const p2Lines = csvLines.filter((l) => l.startsWith('P02,'));
  assert(p1Base.length === 6 && p1Base.every((l) => l.includes(',display1,baseline,')), 'CSV rows map P01 Display 1 to baseline');
  assert(p2Lines.every((l) => l.includes(',display1,solus,')), 'CSV rows map P02 Display 1 (preferred) to separated evidence');

  console.log('5. Analyzer on SYNTHETIC software-test exports (not participant data)');
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'solus-trial-analysis-test-'));
  const jsonPath = path.join(outDir, 'synthetic-export.json');
  const csvPath = path.join(outDir, 'synthetic-export.csv');
  const aggPath = path.join(outDir, 'synthetic-analysis.json');
  const mdPath = path.join(outDir, 'synthetic-analysis.md');
  const csvAggPath = path.join(outDir, 'synthetic-analysis-csv.json');
  fs.writeFileSync(jsonPath, JSON.stringify(data, null, 2));
  fs.writeFileSync(csvPath, csv);
  const runAnalyzer = (args) => spawnSync('python', [path.join(ROOT, 'tools', 'analyze_trial.py'), ...args], { encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
  const an = runAnalyzer([jsonPath, '--out', mdPath, '--json', aggPath]);
  assert(an.status === 0, 'analyzer accepts the JSON export (exit 0)');
  const agg = JSON.parse(fs.readFileSync(aggPath, 'utf8'));
  const md = fs.readFileSync(mdPath, 'utf8');
  assert(agg.schema === 'solus.trial.analysis/1' && agg.sessions === 2, 'analysis summary has schema and two sessions');
  assert(!/composite/i.test(Object.keys(agg).join(' ')) && !('overallScore' in agg) && !('combinedScore' in agg), 'analysis JSON has no composite/combined score key');
  assert(/never combined/.test(md) && /no composite or combined trust score is produced/.test(md), 'report states displays remain separate and no combined score is computed');
  const vb = agg.views.baseline, vs = agg.views.solus;
  assert(vb.label.includes('illustrative mock-up') && vs.label.includes('constructed Solus-format example'), 'report labels the two displays honestly');
  assert(vb.diagnostic.correct === 6 && vb.diagnostic.total === 12, 'baseline diagnostic 6/12 on synthetic test sessions');
  assert(vb.action.correct === 6 && vb.actionCategories.over_trust.count === 6, 'baseline action 6/12 with 6 over-trust choices on synthetic test sessions');
  assert(vs.diagnostic.correct === 12 && vs.action.correct === 12 && vs.actionCategories.over_trust.count === 0, 'separated diagnostic/action 12/12 on synthetic test sessions');
  assert(vb.confidence.mean === 3 && vs.confidence.mean === 4, 'confidence means 3.0 baseline vs 4.0 separated on synthetic test sessions');
  assert(vb.confidence.meanWhenDiagnosticCorrect === 4 && vb.confidence.meanWhenDiagnosticIncorrect === 2, 'confidence split by diagnostic correctness matches synthetic test sessions');
  assert(vb.abstentionCases.bothRecognizedPerSession.count === 1 && vs.abstentionCases.bothRecognizedPerSession.count === 2, 'abstention-case recognition counts: baseline 1/2, separated 2/2');
  assert(agg.paired.diagnosticAccuracy.solusMinusBaselineMean === 0.5 && agg.paired.diagnosticAccuracy.solusHigher === 1 && agg.paired.diagnosticAccuracy.equal === 1, 'paired diagnostic difference +0.5 (one higher, one equal) on synthetic test sessions');
  assert(agg.paired.orderBalance.baselineFirst === 1 && agg.paired.orderBalance.solusFirst === 1, 'order balance recorded 1/1');
  assert(agg.preference.raw.display1 === 2 && agg.preference.mappedToView.baseline === 1 && agg.preference.mappedToView.solus === 1, 'preferences mapped through each session display assignment');
  assert(agg.comments.length === 2 && agg.comments[0].sessionId === 'P01', 'optional comments listed with session IDs');
  assert(/6 of 9/.test(md) === false && /6 \/ 12/.test(md) && /12 \/ 12/.test(md), 'Markdown report shows counts with denominators');
  const csvAn = runAnalyzer([csvPath, '--json', csvAggPath]);
  assert(csvAn.status === 0, 'analyzer accepts the CSV export (exit 0)');
  const csvAgg = JSON.parse(fs.readFileSync(csvAggPath, 'utf8'));
  assert(csvAgg.sessions === 2 && csvAgg.views.baseline.diagnostic.correct === 6 && csvAgg.views.solus.diagnostic.correct === 12, 'CSV reassembly gives the same synthetic diagnostic counts');
  assert(csvAgg.preference.mappedToView.baseline === 1 && csvAgg.preference.mappedToView.solus === 1, 'CSV preference mapping matches JSON');
  const badPath = path.join(outDir, 'synthetic-incomplete.json');
  const bad = JSON.parse(JSON.stringify(data));
  delete bad.sessions[0].completedAt;
  fs.writeFileSync(badPath, JSON.stringify(bad));
  const badRun = runAnalyzer([badPath]);
  assert(badRun.status === 2 && /VALIDATION ERROR/.test(badRun.stderr), 'incomplete session is rejected with a validation error');
  fs.rmSync(outDir, { recursive: true, force: true });

  console.log('6. Network and console errors');
  const reqs = cdp.events.filter((e) => e.method === 'Network.requestWillBeSent').map((e) => e.params.request.url);
  const external = reqs.filter((u) => /^https?:/i.test(u));
  assert(external.length === 0, 'no http/https requests made by the trial instrument');
  assert(reqs.every((u) => u.startsWith('file://') || u.startsWith('data:') || u.startsWith('blob:')), 'all requests are local file/data/blob URLs');
  const errs = cdp.events.filter((e) =>
    e.method === 'Runtime.exceptionThrown' ||
    (e.method === 'Log.entryAdded' && e.params.entry.level === 'error') ||
    (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error'));
  assert(errs.length === 0, 'zero page exceptions or console errors');
  console.log('  total local requests:', reqs.length, '| external:', external.length);
  if (SHOTS_DIR) console.log('  screenshots:', SHOTS_DIR);

  console.log('PASS: trial instrument end-to-end test');
} catch (err) {
  console.error('FAIL:', err && err.stack || err);
  process.exitCode = 1;
} finally {
  try { cdp?.close(); } catch { /* ignore */ }
  try { child.kill(); } catch { /* ignore */ }
  await sleep(300);
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* ignore */ }
  try { fs.rmSync(downloadsDir, { recursive: true, force: true }); } catch { /* ignore */ }
}
