/* System C benchmark on the labeled synthetic log set.
 * Usage: node tests/bench_logs.mjs
 * Writes evidence/log_benchmark.json and prints a summary.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parseLogs, analyzeLogs, evaluateAgainstLabels, RULES } from '../assets/js/logs.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const data = (f) => readFileSync(join(root, 'data', f), 'utf8');
const jsonl = (text) => text.trim().split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));

const trainLogs = jsonl(data('logs_train.jsonl'));
const testLogs = jsonl(data('logs_test.jsonl'));
const trainLabels = jsonl(data('labels_train.jsonl'));
const testLabels = jsonl(data('labels_test.jsonl'));

const parseTrain = parseLogs(data('logs_train.jsonl'));
const parseTest = parseLogs(data('logs_test.jsonl'));
if (parseTrain.errors.length || parseTest.errors.length) {
  console.error('Parse errors', parseTrain.errors, parseTest.errors);
  process.exit(1);
}

// Full chronological stream (train then test) so the baseline window is realistic.
const allEvents = [...parseTrain.events, ...parseTest.events];
const full = analyzeLogs(allEvents, { dataSource: 'SYNTHETIC DATA' });

const testStart = Math.min(...testLogs.map((e) => Date.parse(e.timestamp)));
const testEnd = Math.max(...testLogs.map((e) => Date.parse(e.timestamp)));
const trainEnd = Math.max(...trainLogs.map((e) => Date.parse(e.timestamp)));

const testAlerts = full.alerts.filter((a) => Date.parse(a.windowEnd) >= testStart && Date.parse(a.windowStart) <= testEnd);
const trainAlerts = full.alerts.filter((a) => Date.parse(a.windowEnd) <= trainEnd);

const trainEval = evaluateAgainstLabels({ alerts: trainAlerts }, trainLabels);
const testEval = evaluateAgainstLabels({ alerts: testAlerts }, testLabels);

// Latency: median and P95 over 25 runs.
const lat = [];
for (let i = 0; i < 25; i++) {
  const t0 = performance.now();
  analyzeLogs(allEvents, { dataSource: 'SYNTHETIC DATA' });
  lat.push(performance.now() - t0);
}
lat.sort((a, b) => a - b);
const median = lat[Math.floor(lat.length / 2)];
const p95 = lat[Math.min(lat.length - 1, Math.floor(lat.length * 0.95))];

const periodDays = 7; // held-out test window is 7 days
const falseAlertsPerPeriod = testEval.fp / periodDays * 7;

const round = (v, d = 3) => v === null ? null : +v.toFixed(d);

const result = {
  system: 'C',
  dataSource: 'SYNTHETIC DATA',
  measuredAt: new Date().toISOString(),
  ruleVersion: RULES.R1a ? '1.0.0' : null,
  dataset: {
    name: 'Solus synthetic authentication/configuration logs',
    generator: 'tools/generate_logs.py',
    seed: 2027,
    totalEvents: allEvents.length,
    trainEvents: trainLogs.length,
    testEvents: testLogs.length,
    trainWindow: [new Date(Math.min(...trainLogs.map((e) => Date.parse(e.timestamp)))).toISOString(), new Date(trainEnd).toISOString()],
    testWindow: [new Date(testStart).toISOString(), new Date(testEnd).toISOString()],
    splitMethod: 'chronological',
    unseenScenario: 'config_change',
    scenariosTrain: trainEval.scenariosTotal,
    scenariosTest: testEval.scenariosTotal,
  },
  validation: {
    alerts: trainEval.alerts, tp: trainEval.tp, fp: trainEval.fp,
    precision: round(trainEval.precision), recall: round(trainEval.recall),
    scenariosDetected: trainEval.scenariosDetected, scenariosTotal: trainEval.scenariosTotal,
    byType: trainEval.byType, perRule: trainEval.perRule,
  },
  test: {
    alerts: testEval.alerts, tp: testEval.tp, fp: testEval.fp,
    precision: round(testEval.precision), recall: round(testEval.recall),
    scenariosDetected: testEval.scenariosDetected, scenariosTotal: testEval.scenariosTotal,
    byType: testEval.byType, perRule: testEval.perRule,
    falseAlertsPerPeriod: round(falseAlertsPerPeriod, 2),
    periodDays,
  },
  performance: {
    eventsPerRun: allEvents.length,
    runs: lat.length,
    medianLatencyMs: round(median, 2),
    p95LatencyMs: round(p95, 2),
    runtime: 'Node.js ' + process.version,
  },
  limitations: [
    'Synthetic data only. These numbers do not prove real-world effectiveness.',
    'The generator encodes the same thresholds the rules use, so high recall on injected scenarios is expected and is not evidence of generalisation to real logs.',
    'One scenario type (config_change) never appears in the tuning window and is tested only in the held-out window.',
    'No published baseline exists for this generated dataset; a simple threshold baseline was not substituted.',
  ],
};

mkdirSync(join(root, 'evidence'), { recursive: true });
writeFileSync(join(root, 'evidence', 'log_benchmark.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify({
  validation: { ...result.validation, byType: undefined },
  test: { ...result.test, byType: undefined },
  byTypeTest: result.test.byType,
  performance: result.performance,
}, null, 2));
