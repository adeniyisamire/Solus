/* Solus — System C: defensive log analysis (pure module, no DOM).
 * Analyzes only supplied logs. Never scans, never monitors live systems.
 * Rule version is part of every alert so explanations stay traceable.
 */
export const RULE_VERSION = '1.0.0';
export const DATA_SOURCE_DEFAULT = 'USER-PROVIDED LOGS';

export const RULES = {
  R1a: {
    id: 'R1a',
    family: 'R1',
    name: 'Repeated failed authentication — one account',
    description: 'Five or more failed authentication events for the same account inside a 10-minute window.',
    threshold: 5, windowMinutes: 10,
    requiredFields: ['event_id', 'timestamp', 'event_type', 'user'],
    risk: 'Medium',
    falsePositiveCauses: 'User mistyping a password, stale saved credentials, or a misconfigured device.',
  },
  R1b: {
    id: 'R1b',
    family: 'R1',
    name: 'Failed authentication across many accounts from one address',
    description: 'Five or more distinct accounts failing authentication from the same IP address inside a 10-minute window.',
    threshold: 5, windowMinutes: 10,
    requiredFields: ['event_id', 'timestamp', 'event_type', 'user', 'ip'],
    risk: 'High',
    falsePositiveCauses: 'Shared office or school address with an expired password policy or an SSO outage.',
  },
  R2: {
    id: 'R2',
    family: 'R2',
    name: 'Successful login unusual relative to available baseline',
    description: 'A successful login from a device or country never seen for that user in the prior 14 days (minimum 2 prior logins).',
    threshold: 2, baselineDays: 14,
    requiredFields: ['event_id', 'timestamp', 'event_type', 'user', 'device', 'country'],
    risk: 'Medium',
    falsePositiveCauses: 'New phone, travel, VPN, or an incomplete history window.',
  },
  R3: {
    id: 'R3',
    family: 'R3',
    name: 'Suspicious configuration change',
    description: 'A high-impact setting was disabled, weakened, or a privileged role was granted.',
    threshold: 0, windowMinutes: 0,
    requiredFields: ['event_id', 'timestamp', 'event_type', 'setting', 'new_value'],
    risk: 'High',
    falsePositiveCauses: 'Approved maintenance, documented change window, or a setting name that differs from this rule list.',
  },
  R4: {
    id: 'R4',
    family: 'R4',
    name: 'Unusual access volume (optional rule)',
    description: 'Thirty or more access events by one account inside a 10-minute window.',
    threshold: 30, windowMinutes: 10,
    requiredFields: ['event_id', 'timestamp', 'event_type', 'user'],
    risk: 'Medium',
    falsePositiveCauses: 'Backup scripts, bulk exports, or a shared service account.',
  },
};

export const RULE_BY_ID = RULES;

const FAIL_TYPES = new Set(['auth_failure', 'failed_login', 'login_failed']);
const SUCCESS_TYPES = new Set(['auth_success', 'login_success', 'login']);
const CONFIG_TYPES = new Set(['config_change', 'config', 'setting_change']);
const ACCESS_TYPES = new Set(['access', 'file_access']);
const HIGH_IMPACT = [
  { match: /logging|audit/, values: ['disabled', 'off', 'deleted', 'cleared'], risk: 'High', label: 'Security logging disabled or cleared' },
  { match: /admin|privileged|role/, values: ['granted', 'added', 'elevated', 'enabled'], risk: 'High', label: 'Privileged role granted' },
  { match: /mfa|two_factor|2fa/, values: ['disabled', 'off', 'bypassed'], risk: 'High', label: 'Multi-factor authentication disabled' },
  { match: /auth|password|session/, values: ['weakened', 'disabled', 'lowered', 'bypassed'], risk: 'Medium', label: 'Authentication policy weakened' },
];

const CSV_COLS = ['event_id', 'timestamp', 'event_type', 'user', 'ip', 'device', 'country', 'setting', 'new_value'];

export function parseTimestamp(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

function splitCsvLine(line) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

/** Parse JSON Lines or CSV. Never executes anything found in the data. */
export function parseLogs(text) {
  const errors = [];
  const raw = [];
  const trimmed = String(text ?? '').replace(/^\uFEFF/, '').trim();
  if (!trimmed) return { events: [], errors: ['The supplied log is empty.'], format: 'empty', rawCount: 0 };

  const firstLine = trimmed.split(/\r?\n/)[0].trim();
  let format = 'jsonl';
  if (!firstLine.startsWith('{')) {
    format = 'csv';
    const header = splitCsvLine(firstLine).map((h) => h.toLowerCase());
    const lines = trimmed.split(/\r?\n/).slice(1);
    for (let i = 0; i < lines.length; i++) {
      if (!lines[i].trim()) continue;
      const cells = splitCsvLine(lines[i]);
      const obj = {};
      header.forEach((h, idx) => { obj[h] = cells[idx] ?? ''; });
      raw.push(obj);
    }
  } else {
    const lines = trimmed.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      if (!lines[i].trim()) continue;
      try {
        const obj = JSON.parse(lines[i]);
        if (obj && typeof obj === 'object' && !Array.isArray(obj)) raw.push(obj);
        else errors.push(`Line ${i + 1}: not a JSON object.`);
      } catch {
        errors.push(`Line ${i + 1}: could not be parsed as JSON.`);
      }
    }
  }

  const events = [];
  const seen = new Set();
  raw.forEach((obj, idx) => {
    if (typeof obj.event_id !== 'string' || !obj.event_id.trim()) {
      errors.push(`Record ${idx + 1}: missing event_id.`);
      return;
    }
    const eventId = obj.event_id.trim();
    if (seen.has(eventId)) {
      errors.push(`Record ${idx + 1}: duplicate event_id ${eventId} ignored.`);
      return;
    }
    seen.add(eventId);
    const timestamp = parseTimestamp(obj.timestamp);
    if (timestamp === null) {
      errors.push(`Record ${idx + 1}: missing or invalid timestamp.`);
      return;
    }
    const eventType = String(obj.event_type ?? '').trim().toLowerCase();
    if (!eventType) {
      errors.push(`Record ${idx + 1}: missing event_type.`);
      return;
    }
    events.push({
      event_id: eventId,
      timestamp,
      timestampRaw: String(obj.timestamp),
      event_type: eventType,
      user: clean(obj.user),
      ip: clean(obj.ip),
      device: clean(obj.device),
      country: clean(obj.country),
      setting: clean(obj.setting),
      new_value: clean(obj.new_value),
      raw: obj,
    });
  });

  events.sort((a, b) => a.timestamp - b.timestamp || a.event_id.localeCompare(b.event_id));
  return { events, errors, format, rawCount: raw.length };
}

function clean(v) {
  if (v === undefined || v === null) return '';
  return String(v).trim();
}

function iso(ms) { return new Date(ms).toISOString(); }
function minutes(ms) { return ms / 60000; }

/** Analyze parsed events with the documented rule families. */
export function analyzeLogs(events, options = {}) {
  const dataSource = options.dataSource || DATA_SOURCE_DEFAULT;
  const eventsIn = Array.isArray(events) ? events.slice().sort((a, b) => a.timestamp - b.timestamp || a.event_id.localeCompare(b.event_id)) : [];
  const alerts = [];
  const notes = [];
  const seq = { n: 0 };
  const nextAlertId = () => `ALT-${String(++seq.n).padStart(4, '0')}`;

  if (eventsIn.length === 0) {
    return {
      system: 'C', ruleVersion: RULE_VERSION, status: 'cannot_determine',
      statusLabel: 'Cannot determine from the available logs.',
      reason: 'No usable events were supplied. An empty log is not evidence of safety.',
      alerts: [], audit: [], notes: ['No usable events.'], eventsAnalyzed: 0, dataSource,
      window: null,
    };
  }

  const missingRequired = eventsIn.filter((e) => !e.event_id || !Number.isFinite(e.timestamp) || !e.user || !e.event_type).length;
  const incompleteRatio = missingRequired / eventsIn.length;

  // Baseline for R2 uses only successes strictly before the event, inside baselineDays.
  const successes = eventsIn.filter((e) => SUCCESS_TYPES.has(e.event_type));
  const baselineByUser = new Map();
  const addBaseline = (e) => {
    if (!e.user) return;
    if (!baselineByUser.has(e.user)) baselineByUser.set(e.user, []);
    baselineByUser.get(e.user).push(e);
  };

  const r1a = new Map(); // user -> [events]
  const r1b = new Map(); // ip -> [events]
  const r4 = new Map();  // user -> [access events]
  const firedR1a = new Map();
  const firedR1b = new Map();
  const firedR4 = new Map();

  const pushWindow = (map, key, ev, windowMs) => {
    const arr = map.get(key) || [];
    arr.push(ev);
    const cutoff = ev.timestamp - windowMs;
    while (arr.length && arr[0].timestamp < cutoff) arr.shift();
    map.set(key, arr);
    return arr;
  };

  const makeAlert = (rule, ev, windowEvents, extra = {}) => {
    const sorted = windowEvents.slice().sort((a, b) => a.timestamp - b.timestamp);
    const start = sorted[0].timestamp, end = sorted[sorted.length - 1].timestamp;
    const alert = {
      system: 'C',
      alertId: nextAlertId(),
      ruleId: rule.id,
      ruleVersion: RULE_VERSION,
      risk: extra.risk || rule.risk,
      reviewStatus: 'unreviewed',
      dataSource,
      windowStart: iso(start),
      windowEnd: iso(end),
      evidenceIds: sorted.map((e) => e.event_id),
      observed: extra.observed || `${sorted.length} matching event(s)`,
      whatHappened: extra.whatHappened || rule.name,
      whyFlagged: extra.whyFlagged || rule.description,
      cannotEstablish: 'An alert is a reason for human review, not a confirmed attack. It does not identify who acted or why.',
      nextStep: extra.nextStep || 'Have an authorized reviewer inspect the listed evidence events and confirm or dismiss this alert.',
      relatedUser: extra.user || '',
    };
    alerts.push(alert);
    return alert;
  };

  for (const ev of eventsIn) {
    const t = ev.timestamp;

    // R3 — configuration changes (stateless)
    if (CONFIG_TYPES.has(ev.event_type) && ev.setting && ev.new_value) {
      const setting = ev.setting.toLowerCase();
      const value = ev.new_value.toLowerCase();
      for (const ruleDef of HIGH_IMPACT) {
        if (ruleDef.match.test(setting) && ruleDef.values.some((v) => value.includes(v))) {
          makeAlert(RULES.R3, ev, [ev], {
            risk: ruleDef.risk,
            whatHappened: `${ruleDef.label}: ${ev.setting} set to "${ev.new_value}".`,
            observed: `1 configuration event (${ev.setting} -> ${ev.new_value})`,
            user: ev.user,
            nextStep: 'Confirm whether an approved change ticket covers this setting. If not, preserve the log and involve the system owner.',
          });
          break;
        }
      }
    }

    // R2 — unusual login relative to available baseline
    if (SUCCESS_TYPES.has(ev.event_type)) {
      const prior = (baselineByUser.get(ev.user) || []).filter((p) => p.timestamp < t && p.timestamp >= t - RULES.R2.baselineDays * 86400000);
      if (prior.length >= RULES.R2.threshold) {
        const knownDevices = new Set(prior.map((p) => p.device).filter(Boolean));
        const knownCountries = new Set(prior.map((p) => p.country).filter(Boolean));
        const newDevice = ev.device && !knownDevices.has(ev.device);
        const newCountry = ev.country && !knownCountries.has(ev.country);
        if (newDevice || newCountry) {
          const parts = [];
          if (newDevice) parts.push(`device "${ev.device}"`);
          if (newCountry) parts.push(`country "${ev.country}"`);
          makeAlert(RULES.R2, ev, [ev], {
            observed: `1 successful login with ${parts.join(' and ')}; baseline of ${prior.length} prior login(s) in ${RULES.R2.baselineDays} days.`,
            whatHappened: `Successful login for ${ev.user} from a ${parts.join(' and ')} not in the available baseline.`,
            whyFlagged: `${parts.join(' and ')} did not appear in this account's prior ${prior.length} successful login(s) within ${RULES.R2.baselineDays} days.`,
            user: ev.user,
            nextStep: 'Contact the account owner through a known channel to confirm the login. Do not treat this alert as proof of compromise.',
          });
        }
      } else if (ev.user) {
        notes.push(`R2 skipped for ${ev.user} at ${iso(t)}: only ${prior.length} prior successful login(s) available (needs ${RULES.R2.threshold}).`);
      }
      addBaseline(ev);
    }

    // R1a — repeated failures per account
    if (FAIL_TYPES.has(ev.event_type) && ev.user) {
      const windowMs = RULES.R1a.windowMinutes * 60000;
      const arr = pushWindow(r1a, ev.user, ev, windowMs);
      const lastFired = firedR1a.get(ev.user) ?? -Infinity;
      if (arr.length >= RULES.R1a.threshold && t - lastFired > windowMs) {
        firedR1a.set(ev.user, t);
        makeAlert(RULES.R1a, ev, arr, {
          whatHappened: `${arr.length} failed authentication events for account ${ev.user} within ${RULES.R1a.windowMinutes} minutes.`,
          observed: `${arr.length} failed authentication events for account ${ev.user} between ${iso(arr[0].timestamp)} and ${iso(t)}.`,
          user: ev.user,
          nextStep: 'Check whether the account owner was active. If not, consider a password reset and review successful logins that follow.',
        });
      }
    }

    // R1b — one IP failing across many accounts
    if (FAIL_TYPES.has(ev.event_type) && ev.ip) {
      const windowMs = RULES.R1b.windowMinutes * 60000;
      const arr = pushWindow(r1b, ev.ip, ev, windowMs);
      const distinctUsers = new Set(arr.map((e) => e.user).filter(Boolean));
      const lastFired = firedR1b.get(ev.ip) ?? -Infinity;
      if (distinctUsers.size >= RULES.R1b.threshold && t - lastFired > windowMs) {
        firedR1b.set(ev.ip, t);
        makeAlert(RULES.R1b, ev, arr, {
          risk: RULES.R1b.risk,
          whatHappened: `Failed authentication against ${distinctUsers.size} distinct accounts from one IP address within ${RULES.R1b.windowMinutes} minutes.`,
          observed: `${arr.length} failed events across ${distinctUsers.size} accounts from ${ev.ip}.`,
          nextStep: 'Review whether the address is a shared gateway or VPN. If it is external and unexplained, block at the perimeter and preserve logs.',
        });
      }
    }

    // R4 — unusual access volume (optional rule, enabled)
    if (ACCESS_TYPES.has(ev.event_type) && ev.user) {
      const windowMs = RULES.R4.windowMinutes * 60000;
      const arr = pushWindow(r4, ev.user, ev, windowMs);
      const lastFired = firedR4.get(ev.user) ?? -Infinity;
      if (arr.length >= RULES.R4.threshold && t - lastFired > windowMs) {
        firedR4.set(ev.user, t);
        makeAlert(RULES.R4, ev, arr, {
          whatHappened: `${arr.length} access events by account ${ev.user} within ${RULES.R4.windowMinutes} minutes.`,
          observed: `${arr.length} access events by ${ev.user} between ${iso(arr[0].timestamp)} and ${iso(t)}.`,
          user: ev.user,
          nextStep: 'Confirm whether a scheduled job, backup, or bulk export explains the volume.',
        });
      }
    }
  }

  const highRisk = alerts.some((a) => a.risk === 'High');
  let status = 'none';
  let statusLabel = 'No suspicious activity detected in the supplied logs.';
  let reason = 'None of the documented rules fired on the supplied events. This covers only the supplied logs and the documented rules.';
  if (incompleteRatio > 0.2) {
    status = 'cannot_determine';
    statusLabel = 'Cannot determine from the available logs.';
    reason = `${Math.round(incompleteRatio * 100)}% of supplied events were missing required fields, so the log window is incomplete.`;
  } else if (alerts.length > 0) {
    status = highRisk ? 'high' : 'review';
    statusLabel = highRisk ? 'High-risk pattern requiring immediate review.' : 'Suspicious activity requiring review.';
    reason = `${alerts.length} alert(s) fired from the documented rule families. Alerts require human review and are not confirmed attacks.`;
  }

  const activeRules = ['R1a', 'R1b', 'R2', 'R3', 'R4'];
  const audit = alerts.map((a) => ({
    auditId: `AUD-${a.alertId}`,
    alertId: a.alertId,
    ruleId: a.ruleId,
    ruleVersion: a.ruleVersion,
    alertTimestamp: a.windowEnd,
    eventWindow: [a.windowStart, a.windowEnd],
    evidenceEventIds: a.evidenceIds,
    risk: a.risk,
    reviewStatus: a.reviewStatus,
    reviewerNote: '',
    dataSource: a.dataSource,
  }));

  return {
    system: 'C',
    ruleVersion: RULE_VERSION,
    rulesEvaluated: activeRules,
    status,
    statusLabel,
    reason,
    alerts,
    audit,
    notes,
    eventsAnalyzed: eventsIn.length,
    dataSource,
    window: { start: iso(eventsIn[0].timestamp), end: iso(eventsIn[eventsIn.length - 1].timestamp), spanDays: +(minutes(eventsIn[eventsIn.length - 1].timestamp - eventsIn[0].timestamp) / 1440).toFixed(2) },
    limits: [
      'Analyzes only the supplied logs. It does not scan networks or monitor live systems.',
      'An alert is a reason for review, not a confirmed attack. Only a human reviewer can confirm or dismiss one.',
      'No rule is a statement about a person. Rules describe event patterns.',
    ],
  };
}

/** Human review transition. The engine can never set "confirmed". */
export function setReviewStatus(result, alertId, newStatus, note = '') {
  const allowed = new Set(['unreviewed', 'confirmed_by_human', 'dismissed']);
  if (!allowed.has(newStatus)) return result;
  const alerts = result.alerts.map((a) => a.alertId === alertId ? { ...a, reviewStatus: newStatus, reviewerNote: note, reviewedBy: 'local reviewer' } : a);
  const audit = alerts.map((a) => ({
    auditId: `AUD-${a.alertId}`, alertId: a.alertId, ruleId: a.ruleId, ruleVersion: a.ruleVersion,
    alertTimestamp: a.windowEnd, eventWindow: [a.windowStart, a.windowEnd], evidenceEventIds: a.evidenceIds,
    risk: a.risk, reviewStatus: a.reviewStatus, reviewerNote: a.reviewerNote || '', dataSource: a.dataSource,
  }));
  return { ...result, alerts, audit };
}

/* ------------------------------------------------------------------ */
/* Evaluation against labeled scenarios (used by tests/benchmarks).    */
/* ------------------------------------------------------------------ */

export const RULE_TO_SCENARIO = { R1a: 'brute_force', R1b: 'spray', R2: 'unusual_login', R3: 'config_change', R4: 'bulk_access' };

/**
 * labels: [{ scenario_id, type, event_id }]
 * An alert is a true positive when at least one of its evidence events belongs
 * to a labeled scenario of the matching type. A scenario is detected when at
 * least one matching alert cites one of its events.
 */
export function evaluateAgainstLabels(result, labels) {
  const labelByEvent = new Map();
  for (const l of labels) labelByEvent.set(l.event_id, l);
  const scenarios = new Map();
  for (const l of labels) {
    if (!scenarios.has(l.scenario_id)) scenarios.set(l.scenario_id, { scenario_id: l.scenario_id, type: l.type, detected: false });
  }
  let tp = 0, fp = 0;
  const perRule = {};
  for (const a of result.alerts) {
    if (!perRule[a.ruleId]) perRule[a.ruleId] = { tp: 0, fp: 0, total: 0 };
    perRule[a.ruleId].total++;
    const expected = RULE_TO_SCENARIO[a.ruleId];
    let matched = false;
    for (const evId of a.evidenceIds) {
      const l = labelByEvent.get(evId);
      if (l && l.type === expected) {
        matched = true;
        const sc = scenarios.get(l.scenario_id);
        if (sc) sc.detected = true;
      }
    }
    if (matched) { tp++; perRule[a.ruleId].tp++; } else { fp++; perRule[a.ruleId].fp++; }
  }
  const byType = {};
  for (const sc of scenarios.values()) {
    if (!byType[sc.type]) byType[sc.type] = { total: 0, detected: 0 };
    byType[sc.type].total++;
    if (sc.detected) byType[sc.type].detected++;
  }
  const recall = scenarios.size ? [...scenarios.values()].filter((s) => s.detected).length / scenarios.size : null;
  return {
    alerts: result.alerts.length, tp, fp,
    precision: result.alerts.length ? tp / result.alerts.length : null,
    recall,
    scenariosTotal: scenarios.size,
    scenariosDetected: [...scenarios.values()].filter((s) => s.detected).length,
    perRule, byType,
  };
}
