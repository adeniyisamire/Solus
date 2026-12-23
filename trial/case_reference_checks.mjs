/* Reference checks for the six constructed trial cases.
 *
 * These are SOFTWARE checks using synthetic inputs only. They are not
 * participant data and not trial results. They verify that the case facts
 * shown in trial/cases.js follow the current Solus modules:
 *   - C1/C2/C3/C5: scoreFeatures() thresholds and verdict labels (media.js)
 *   - C4: Ed25519 Trust Card status label and limits (trustcard.js, crypto.js)
 *   - C6: R2 alert fields from the supplied-log fixture (logs.js, parse/analyze)
 *   - benchmark figures quoted in the cards match the archived pre-AI baseline
 *     evidence/media_benchmark_heuristic_v1.json (this trial kit predates the AI model)
 *   - answer-key structure: one correct diagnostic and one correct action per case
 *
 * Run: node trial/case_reference_checks.mjs --write
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const load = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const checks = [];
function check(name, pass, detail = '') {
  checks.push({ name, pass: !!pass, detail });
  if (!pass) console.error('FAIL: ' + name + (detail ? ' — ' + detail : ''));
}

const sandbox = { window: {} };
vm.runInNewContext(load('trial/cases.js'), sandbox);
const CASES = sandbox.window.SOLUS_TRIAL_CASES;
const byId = Object.fromEntries(CASES.map((c) => [c.id, c]));

const { scoreFeatures, VERDICT } = await import('../assets/js/media.js');
const { parseLogs, analyzeLogs, RULES } = await import('../assets/js/logs.js');
const { generateSigningKey, canonicalize } = await import('../assets/js/crypto.js');
const { createTrustCard, verifyTrustCard, STATUS } = await import('../assets/js/trustcard.js');
const benchmark = JSON.parse(load('evidence/media_benchmark_heuristic_v1.json'));

/* ---- answer-key structure ---- */
const ids = CASES.map((c) => c.id).join(',');
check('six cases C1..C6 in order', ids === 'C1,C2,C3,C4,C5,C6', ids);
for (const c of CASES) {
  const dCorrect = c.diagnostic.options.filter((o) => o.correct === true);
  const aCorrect = c.action.options.filter((o) => o.category === 'correct');
  const cats = c.action.options.map((o) => o.category);
  const dIds = new Set(c.diagnostic.options.map((o) => o.id));
  const aIds = new Set(c.action.options.map((o) => o.id));
  check(`${c.id} has one correct diagnostic among four`, c.diagnostic.options.length === 4 && dCorrect.length === 1 && dIds.size === 4);
  check(`${c.id} has one correct action and valid categories`, c.action.options.length === 4 && aCorrect.length === 1 && aIds.size === 4 && cats.every((x) => ['correct', 'over_trust', 'over_caution', 'other'].includes(x)));
  check(`${c.id} baseline is a fixed 0-100 illustrative value with label/tone`, Number.isInteger(c.baseline.score) && c.baseline.score >= 0 && c.baseline.score <= 100 && !!c.baseline.label && ['good', 'mid', 'bad'].includes(c.baseline.tone));
  check(`${c.id} use only documented subsystem keys A/B/C/D`, c.solus.cards.every((x) => ['A', 'B', 'C', 'D'].includes(x.key)));
}
const baseScores = CASES.map((c) => c.baseline.score);
check('baseline scores are six different fixed values', new Set(baseScores).size === 6, baseScores.join(','));

/* ---- media cases: feature vectors -> scoreFeatures -> documented thresholds ---- */
function decide(scored) {
  if (scored.score >= 0.60 && scored.notableCount >= 2) return 'detected';
  if (scored.score <= 0.30 && scored.notableCount === 0) return 'clear';
  return 'cannot';
}
const mediaFixtures = {
  C1: { expect: 'detected', labelKey: 'detected', f: { noiseCV: 2.0, elaRatio: 14.8, channelDelta: 0.32, generatorTag: 'midjourney' } },
  C2: { expect: 'cannot', labelKey: 'cannot', f: { noiseCV: 1.2, elaRatio: 4.2, channelDelta: 0.05, generatorTag: 'midjourney' } },
  C3: { expect: 'cannot', labelKey: 'cannot', f: { noiseCV: 1.65, elaRatio: 7.0, channelDelta: 0.28, generatorTag: null } },
  C5: { expect: 'clear', labelKey: 'clear', f: { noiseCV: 1.0, elaRatio: 2.0, channelDelta: 0.05, generatorTag: null } },
};
const mediaEvidence = {};
for (const [caseId, fx] of Object.entries(mediaFixtures)) {
  const c = byId[caseId];
  const card = c.solus.cards.find((x) => x.key === 'A');
  const scored = scoreFeatures(fx.f);
  const verdict = decide(scored);
  const label = VERDICT[fx.labelKey].label;
  const allLines = c.solus.cards.flatMap((x) => x.lines).join(' ');
  check(`${caseId} synthetic feature vector yields ${fx.expect}`, verdict === fx.expect, JSON.stringify({ score: scored.score, notableCount: scored.notableCount, verdict }));
  check(`${caseId} card shows official verdict label "${label}"`, card.lines.includes(label), card.lines[0]);
  check(`${caseId} card uses normalized signals (A-EV-1..4) from scoreFeatures`, scored.signals.length === 4 && scored.signals.every((s, i) => s.id === `A-EV-${i + 1}`));
  if (caseId === 'C1') {
    check('C1 card signal count and score match the formula (3 notable, 0.85)', scored.notableCount === 3 && scored.score.toFixed(2) === '0.85' && allLines.includes('3 of 4 signal checks') && allLines.includes('prototype score 0.85'));
  }
  if (caseId === 'C2') {
    check('C2 card correctly says only one signal crossed its cutoff', scored.notableCount === 1 && allLines.includes('Only one signal crossed its cutoff') && allLines.includes('at least two and a score of 0.60'));
  }
  if (caseId === 'C5') {
    check('C5 card correctly says no signal crossed a cutoff', scored.notableCount === 0 && card.lines.some((l) => l.includes('No signal crossed its a-priori cutoffs')));
  }
  mediaEvidence[caseId] = {
    syntheticFeatures: fx.f,
    score: scored.score,
    normalized: scored.signals.map((s) => [s.id, s.normalized]),
    notableCount: scored.notableCount,
    verdict,
    officialLabel: label,
  };
}

/* ---- benchmark figures quoted on the cards ---- */
const metrics = benchmark.metrics;
const fakeClass = metrics.classes.fake_positive;
const realClass = metrics.classes.real_negative;
const recall = metrics.tp / fakeClass;
const abstention = metrics.abstention.overall;
check('benchmark class counts are 40 fake / 40 real (n=80)',
  metrics.n === 80 && fakeClass === 40 && realClass === 40,
  JSON.stringify({ n: metrics.n, fakeClass, realClass }));
check('benchmark fixed rule detected 0 of 40 fake images (recall 0.00)',
  metrics.tp === 0 && metrics.fn === 40 && metrics.recall === 0 && recall === 0,
  JSON.stringify({ tp: metrics.tp, fn: metrics.fn, recall }));
check('benchmark outcomes have zero detected calls on either class',
  metrics.outcomes.fake.detected === 0 && metrics.outcomes.real.detected === 0,
  JSON.stringify(metrics.outcomes));
check('benchmark abstention is 53.8% when rounded to one decimal',
  (abstention * 100).toFixed(1) === '53.8', (abstention * 100).toFixed(3) + '%');
const c2Lines = byId.C2.solus.cards.flatMap((x) => x.lines).join(' ');
const c3Lines = byId.C3.solus.cards.flatMap((x) => x.lines).join(' ');
const c1Lines = byId.C1.solus.cards.flatMap((x) => x.lines).join(' ');
const c5Lines = byId.C5.solus.cards.flatMap((x) => x.lines).join(' ');
check('C1/C5 quote "0 of 40 fake images" consistent with benchmark', c1Lines.includes('0 of 40 fake images') && c5Lines.includes('0 of 40 fake images'));
check('C2/C3 quote "53.8%" consistent with benchmark', c2Lines.includes('53.8%') && c3Lines.includes('53.8%'));

/* ---- C4: valid Trust Card over a synthetic notice ---- */
const noticeBytes = new TextEncoder().encode(load('trial/reference/c4_synthetic_notice.txt'));
const key = await generateSigningKey();
const card = await createTrustCard({ bytes: noticeBytes, name: 'c4-synthetic-notice.txt', type: 'text/plain' }, key);
const verified = await verifyTrustCard(card, noticeBytes);
const c4 = byId.C4;
const c4Card = c4.solus.cards.find((x) => x.key === 'B');
const c4Text = c4.solus.cards.flatMap((x) => x.lines).join(' ');
check('C4 synthetic notice + Trust Card returns status valid', verified.status.code === 'valid' && card.schema === 'solus.trustcard/1');
check('C4 status label shown exactly', c4Card.lines.includes(STATUS.valid.label) && verified.status.label === STATUS.valid.label);
check('C4 card states what the card does not prove', c4Text.includes('Does not prove') && /true/.test(c4Text) && /who the signer is/.test(c4Text));
check('C4 action matches separation principle (verify truth separately, do not call the card forged)', /confirm the closure with the school office/i.test(c4.action.options.find((o) => o.category === 'correct').text));
check('C4 synthetic bytes include a claim the signature cannot verify', /Classes are cancelled Friday/.test(new TextDecoder().decode(noticeBytes)) && noticeBytes.length > 0);
void canonicalize;

/* ---- C6: analyze the supplied-log fixture with the real rule engine ---- */
const logText = load('trial/reference/c6_supplied_logs.jsonl');
const parsed = parseLogs(logText);
const sec = analyzeLogs(parsed.events);
const alert = sec.alerts[0];
const c6 = byId.C6;
const c6AlertCard = c6.solus.cards[0];
const c6RecordsCard = c6.solus.cards[1];
const c6All = c6.solus.cards.flatMap((x) => x.lines).join(' ');
check('C6 fixture parses with no errors and four events', parsed.errors.length === 0 && sec.eventsAnalyzed === 4, JSON.stringify(parsed.errors));
check('C6 log result is "Suspicious activity requiring review." with one alert', sec.status === 'review' && sec.alerts.length === 1 && sec.statusLabel === 'Suspicious activity requiring review.', sec.statusLabel);
check('C6 alert is R2 Medium risk, unreviewed, one evidence event', alert.ruleId === 'R2' && alert.risk === 'Medium' && alert.reviewStatus === 'unreviewed' && alert.evidenceIds.join(',') === 'EVT-001204' && alert.system === 'C');
check('C6 alert uses the real R2 rule name and version', RULES.R2.id === 'R2' && alert.ruleId === 'R2' && alert.ruleVersion === '1.0.0' && /Successful login unusual relative to available baseline/.test(RULES.R2.name));
check('C6 card includes exact whatHappened and whyFlagged text', c6All.includes(alert.whatHappened) && c6All.includes(alert.whyFlagged), JSON.stringify({ whatHappened: alert.whatHappened, whyFlagged: alert.whyFlagged }));
check('C6 card states the real scope limit (review, not confirmed attack)', c6All.includes('not a confirmed attack') && alert.cannotEstablish.includes('not a confirmed attack'));
check('C6 action follows the real nextStep (contact owner via known channel to confirm)', /Contact the account owner through a known channel/i.test(c6.action.options.find((o) => o.category === 'correct').text) && /known channel/i.test(alert.nextStep));
const supplied = parsed.events;
check('C6 three earlier supplied events match the record card facts', supplied.length === 4 && supplied[0].event_type === 'auth_success' && supplied[0].device === 'staff-phone' && supplied[1].device === 'staff-phone' && supplied[2].event_type === 'access' && supplied[2].device === 'staff-tablet' && supplied[3].timestampRaw === '2026-12-20T02:13:00Z' && supplied[3].ip === '198.51.100.7');
check('C6 alert card states the official status label', c6All.includes(sec.statusLabel), sec.statusLabel);
check('C6 record card shows 3 earlier events and alert line says Medium/unreviewed', c6RecordsCard.badge === '3 earlier events' && /Medium risk, unreviewed/.test(c6AlertCard.lines.join(' ')));
check('R2 baseline used only 2 prior successful logins (access event not counted)', /prior 2 successful login/.test(alert.whyFlagged) && alert.observed === '1 successful login with device "staff-tablet"; baseline of 2 prior login(s) in 14 days.', alert.observed);

/* ---- rendered card consistency for abstention wording ---- */
check('C2/C3 official abstention wording is "Cannot determine."', byId.C2.solus.cards[0].lines[0] === VERDICT.cannot.label && byId.C3.solus.cards[0].lines[0] === VERDICT.cannot.label);
check('C1 own-limit wording says evidence for review, not proof', /not proof/.test(c1Lines) && /not validated/i.test(c1Lines));
check('C5 card calls the low score uncalibrated and the detector unvalidated', /uncalibrated/.test(c5Lines) && /Prototype, not validated/.test(c5Lines));

const passed = checks.filter((c) => c.pass).length;
const out = {
  schema: 'solus.trial.case_reference_checks/1',
  kind: 'software reference check with synthetic inputs only; no participant data; not a trial result',
  checkedAt: new Date().toISOString(),
  casesChecked: CASES.map((c) => c.id),
  passed,
  total: checks.length,
  pass: passed === checks.length,
  mediaFixtures: mediaEvidence,
  benchmark: { n: benchmark.metrics.n, fake: fakeClass, real: realClass, tp: benchmark.metrics.tp, fn: benchmark.metrics.fn, recall, abstentionOverall: abstention },
  trustCard: { status: verified.status.code, label: verified.status.label, checks: verified.checks.map((x) => ({ name: x.name, pass: x.pass })), proves: verified.status.proves, doesNotProve: verified.status.doesNotProve },
  logCase: { status: sec.status, statusLabel: sec.statusLabel, alerts: sec.alerts.map((a) => ({ alertId: a.alertId, ruleId: a.ruleId, ruleVersion: a.ruleVersion, risk: a.risk, reviewStatus: a.reviewStatus, evidenceIds: a.evidenceIds, whatHappened: a.whatHappened, whyFlagged: a.whyFlagged, nextStep: a.nextStep, cannotEstablish: a.cannotEstablish })) },
  checks,
};
if (process.argv.includes('--write')) {
  fs.writeFileSync(path.join(HERE, 'case_reference_checks.json'), JSON.stringify(out, null, 2) + '\n');
}
console.log(JSON.stringify({ pass: out.pass, passed: out.passed, total: out.total, casesChecked: out.casesChecked, benchmark: out.benchmark }, null, 2));
if (!out.pass) process.exit(1);
