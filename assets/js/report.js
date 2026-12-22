/* Solus — separated report builder. Presentation only.
 * There is no composite score field, by design. Missing systems stay missing.
 */
export const REPORT_SCHEMA = 'solus.report/1';

const pickMedia = (m) => m ? {
  system: 'A',
  status: 'result_recorded',
  verdict: m.verdict,
  verdictLabel: m.verdictLabel,
  modelVersion: m.modelVersion,
  score: m.score ?? null,
  scoreMeaning: m.scoreMeaning || 'AI fake-class probability (sigmoid output). Uncalibrated; not a trust score and not proof of manipulation.',
  fileName: m.fileName || null,
  fileType: m.fileType || null,
  sha256: m.sha256 || null,
  ai: m.ai ? {
    status: m.ai.status || null,
    evidenceId: m.ai.evidenceId || 'A-AI-1',
    modelId: m.ai.modelId || null,
    modelName: m.ai.modelName || null,
    probability: m.ai.probability ?? null,
    logit: m.ai.logit ?? null,
    classification: m.ai.classification || null,
    thresholds: m.ai.thresholds || null,
    scoreMeaning: m.ai.scoreMeaning || null,
    runtime: m.ai.runtime || null,
    inferenceMs: m.ai.inferenceMs ?? null,
    modelLoadMs: m.ai.modelLoadMs ?? null,
    framesScored: m.ai.framesScored ?? null,
    detectedFrames: m.ai.detectedFrames ?? null,
    clearedFrames: m.ai.clearedFrames ?? null,
    borderlineFrames: m.ai.borderlineFrames ?? null,
    reason: m.ai.reason || null,
  } : null,
  heuristic: m.heuristic ? {
    verdict: m.heuristic.verdict || null,
    score: m.heuristic.score ?? null,
    notableCount: m.heuristic.notableCount ?? null,
    reason: m.heuristic.reason || null,
    note: 'Heuristic supporting signals. Never averaged with the AI probability.',
  } : null,
  signals: (m.signals || []).map((s) => ({ id: s.id, name: s.name, value: s.value, normalized: s.normalized, plain: s.plain })),
  frames: m.frames || null,
  reason: m.reason || '',
  framesAnalyzed: m.framesAnalyzed ?? null,
  limits: m.limits || [],
} : null;

const pickProvenance = (p) => p ? {
  system: 'B',
  status: p.status?.code || p.code || 'unavailable',
  statusLabel: p.status?.label || p.label || 'Verification unavailable.',
  recordId: p.recordId || null,
  fileName: p.fileName || null,
  computedHash: p.computedHash || null,
  expectedHash: p.expectedHash || null,
  signerFingerprint: p.fingerprint || null,
  signedAt: p.signedAt || null,
  checks: p.checks || [],
  proves: p.status?.proves || '',
  doesNotProve: p.status?.doesNotProve || '',
} : null;

const pickSecurity = (s) => s ? {
  system: 'C',
  status: s.status,
  statusLabel: s.statusLabel,
  ruleVersion: s.ruleVersion,
  dataSource: s.dataSource,
  eventsAnalyzed: s.eventsAnalyzed,
  window: s.window || null,
  alerts: (s.alerts || []).map((a) => ({
    system: 'C', alertId: a.alertId, ruleId: a.ruleId, ruleVersion: a.ruleVersion,
    risk: a.risk, reviewStatus: a.reviewStatus, windowStart: a.windowStart, windowEnd: a.windowEnd,
    evidenceIds: a.evidenceIds, whatHappened: a.whatHappened, whyFlagged: a.whyFlagged,
    cannotEstablish: a.cannotEstablish, nextStep: a.nextStep, dataSource: a.dataSource,
  })),
  audit: s.audit || [],
  limits: s.limits || [],
} : null;

const pickExplanation = (e) => e ? {
  system: e.system,
  version: e.version,
  whatHappened: e.whatHappened,
  evidence: e.evidence,
  why: e.why,
  confidence: e.confidence,
  doesNotEstablish: e.doesNotEstablish,
  nextStep: e.nextStep,
} : null;

/**
 * state: { media, provenance, security, explanation, history, generatedAt }
 * Each system lands in its own section. Nothing is averaged, ranked, or merged.
 */
export function buildReport(state = {}) {
  const sections = {
    media_assessment: pickMedia(state.media),
    provenance_assessment: pickProvenance(state.provenance),
    security_assessment: pickSecurity(state.security),
    explanations: pickExplanation(state.explanation),
  };
  const present = Object.entries(sections).filter(([, v]) => v !== null).map(([k]) => k);
  return {
    schema: REPORT_SCHEMA,
    generatedAt: state.generatedAt || new Date().toISOString(),
    separationRule: 'Media, provenance, and security sections are independent. No combined trust, authenticity, or risk score is computed or exported.',
    ...sections,
    missingSystems: present.length === 0 ? ['media_assessment', 'provenance_assessment', 'security_assessment'] : [],
    humanReviewNotes: state.humanReviewNotes || [],
  };
}

const esc = (v) => String(v ?? '').replace(/[|]/g, '\\|').replace(/\n/g, ' ');

export function reportToMarkdown(report) {
  const lines = [];
  lines.push('# Solus security report');
  lines.push('');
  lines.push(`Generated: ${report.generatedAt}`);
  lines.push('');
  lines.push(`> ${report.separationRule}`);
  lines.push('');
  lines.push('## 1. Media Security');
  if (!report.media_assessment) lines.push('_No data for this system._');
  else {
    const m = report.media_assessment;
    lines.push(`- Verdict: **${m.verdictLabel}**`);
    lines.push(`- File: ${esc(m.fileName)}`);
    lines.push(`- SHA-256: ${m.sha256 || 'not computed'}`);
    lines.push(`- Model version: ${m.modelVersion}`);
    lines.push(`- AI evidence (A-AI-1): ${m.ai?.status === 'ok' ? `${m.ai.modelName || 'on-device model'}; fake-class probability ${m.ai.probability}; classification ${m.ai.classification} — uncalibrated, not a trust score, not proof.` : `not available (${m.ai?.status || 'not run'})`}`);
    lines.push(`- Checklist verdict (separate): ${m.heuristic?.verdict || 'not run'}${m.heuristic?.score === null || m.heuristic?.score === undefined ? '' : ` (checklist score ${m.heuristic.score}; never averaged with AI)`}`);
    lines.push(`- Reason: ${esc(m.reason)}`);
    if (m.signals?.length) {
      lines.push('', '| Evidence ID | Supporting signal | Observed |', '|---|---|---|');
      for (const s of m.signals) lines.push(`| ${s.id} | ${esc(s.name)} | ${esc(s.value)} |`);
    }
  }
  lines.push('', '## 2. Digital Verification');
  if (!report.provenance_assessment) lines.push('_No data for this system._');
  else {
    const p = report.provenance_assessment;
    lines.push(`- Status: **${p.statusLabel}**`);
    lines.push(`- File: ${esc(p.fileName)}`);
    lines.push(`- Record ID: ${p.recordId || 'none'}`);
    lines.push(`- Computed hash: ${p.computedHash || 'not computed'}`);
    lines.push(`- Expected hash: ${p.expectedHash || 'not present'}`);
    lines.push(`- Signer key fingerprint: ${p.signerFingerprint || 'n/a'}`);
    lines.push(`- Proves: ${esc(p.proves)}`);
    lines.push(`- Does not prove: ${esc(p.doesNotProve)}`);
  }
  lines.push('', '## 3. Cybersecurity Monitoring');
  if (!report.security_assessment) lines.push('_No data for this system._');
  else {
    const s = report.security_assessment;
    lines.push(`- Status: **${s.statusLabel}**`);
    lines.push(`- Data source: ${s.dataSource}`);
    lines.push(`- Events analyzed: ${s.eventsAnalyzed}`);
    lines.push(`- Rule version: ${s.ruleVersion}`);
    if (s.alerts.length) {
      lines.push('', '| Alert | Rule | Risk | Review | Evidence IDs | What happened |', '|---|---|---|---|---|---|');
      for (const a of s.alerts) lines.push(`| ${a.alertId} | ${a.ruleId} | ${a.risk} | ${a.reviewStatus} | ${a.evidenceIds.slice(0, 6).join(', ')}${a.evidenceIds.length > 6 ? '…' : ''} | ${esc(a.whatHappened)} |`);
    } else lines.push('', 'No alert fired on the supplied logs.');
  }
  lines.push('', '## 4. Security Reports');
  if (!report.explanations) lines.push('_No explanation recorded._');
  else {
    const e = report.explanations;
    lines.push(`- System: ${e.system}`);
    lines.push(`- Template version: ${e.version}`);
    lines.push(`- What happened: ${esc(e.whatHappened)}`);
    lines.push(`- Why: ${esc(e.why)}`);
    lines.push(`- Confidence: ${esc(e.confidence)}`);
    lines.push(`- What this does not establish: ${esc(e.doesNotEstablish.join(' '))}`);
    lines.push(`- Next step: ${esc(e.nextStep)}`);
    lines.push('', 'Evidence:');
    for (const ev of e.evidence) lines.push(`- [${ev.id}] ${esc(ev.fact)}`);
  }
  lines.push('', '---', 'Solus does not tell you what to trust. It shows you what the evidence supports.');
  return lines.join('\n');
}

/** Guard used by tests and export: returns any composite-score-like keys found. */
export function findCompositeKeys(obj, path = '') {
  const banned = /^(trustScore|overallScore|authenticityScore|riskScore|compositeScore|combinedScore|confidenceScoreOverall|totalScore)$/i;
  const found = [];
  if (!obj || typeof obj !== 'object') return found;
  for (const [k, v] of Object.entries(obj)) {
    if (banned.test(k)) found.push(path ? `${path}.${k}` : k);
    if (v && typeof v === 'object') found.push(...findCompositeKeys(v, path ? `${path}.${k}` : k));
  }
  return found;
}
