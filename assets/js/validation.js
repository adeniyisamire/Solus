/* Solus — client-side input validation and safe file preflight.
 * Pure helpers (no DOM) so Node tests can import them directly.
 * Analysis stays local; these checks only bound memory/CPU and reject
 * obviously mismatched file contents before a file is read in full.
 */

export const MIB = 1024 * 1024;

export const LIMITS = Object.freeze({
  imageBytes: 20 * MIB,
  videoBytes: 100 * MIB,
  logFileBytes: 5 * MIB,
  pastedLogChars: 1_000_000,
  trustCardBytes: 256 * 1024,
  signFileBytes: 100 * MIB,
  verifyMediaBytes: 100 * MIB,
  reportTitle: 120,
  reportDetails: 4000,
  reportOutcome: 600,
  reportContact: 200,
});

export function formatLimit(bytes) {
  if (bytes >= MIB) return `${Math.round(bytes / MIB)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

const IMAGE_MAGIC = {
  'image/jpeg': (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) => b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a,
  'image/webp': (b) => b.length >= 12 && String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP',
};

const VIDEO_MAGIC = {
  'video/mp4': (b) => b.length >= 12 && String.fromCharCode(...b.slice(4, 8)) === 'ftyp',
  'video/quicktime': (b) => b.length >= 12 && String.fromCharCode(...b.slice(4, 8)) === 'ftyp',
  'video/webm': (b) => b.length >= 4 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3,
};

const hasNul = (bytes) => bytes.includes(0);

/**
 * Preflight a browser File/Blob before the app reads it in full.
 * kind: 'media' | 'log' | 'trustcard' | 'sign' | 'verify-media'
 * Returns {ok, type?, error?}.
 */
export async function preflightFile(file, kind) {
  if (!file || typeof file.size !== 'number') return { ok: false, error: 'No file selected.' };
  const name = String(file.name || '');
  const declared = String(file.type || '').toLowerCase();

  if (kind === 'sign') {
    if (file.size > LIMITS.signFileBytes) return { ok: false, error: `File is too large to sign (${formatLimit(LIMITS.signFileBytes)} limit).` };
    return { ok: true, type: declared || 'application/octet-stream' };
  }
  if (kind === 'verify-media') {
    if (file.size > LIMITS.verifyMediaBytes) return { ok: false, error: `File is too large to verify (${formatLimit(LIMITS.verifyMediaBytes)} limit).` };
    return { ok: true, type: declared || 'application/octet-stream' };
  }
  if (kind === 'trustcard') {
    if (file.size > LIMITS.trustCardBytes) return { ok: false, error: `Trust Card file is too large (${formatLimit(LIMITS.trustCardBytes)} limit).` };
    if (declared && declared !== 'application/json' && !declared.endsWith('+json')) {
      return { ok: false, error: 'Trust Card must be a JSON file.' };
    }
    const bytes = new Uint8Array(await file.slice(0, 256).arrayBuffer());
    if (hasNul(bytes)) return { ok: false, error: 'Trust Card is not a text JSON file.' };
    return { ok: true, type: 'application/json' };
  }
  if (kind === 'log') {
    if (file.size > LIMITS.logFileBytes) return { ok: false, error: `Log file is too large (${formatLimit(LIMITS.logFileBytes)} limit).` };
    if (file.size === 0) return { ok: false, error: 'Log file is empty.' };
    const bytes = new Uint8Array(await file.slice(0, 4096).arrayBuffer());
    if (hasNul(bytes)) return { ok: false, error: 'Log file looks binary; supply JSON Lines, JSON, CSV, or plain text.' };
    const extOk = /\.(jsonl|json|csv|txt)$/i.test(name);
    const typeOk = !declared || ['application/json', 'text/csv', 'text/plain', 'application/x-ndjson', 'text/x-csv'].includes(declared);
    if (!extOk && !typeOk) return { ok: false, error: 'Unsupported log file type. Use .jsonl, .json, .csv, or .txt.' };
    return { ok: true, type: declared || 'text/plain' };
  }
  if (kind === 'media') {
    const isDeclaredImage = declared in IMAGE_MAGIC;
    const isDeclaredVideo = declared in VIDEO_MAGIC;
    if (isDeclaredImage) {
      if (file.size > LIMITS.imageBytes) return { ok: false, error: `Image is too large (${formatLimit(LIMITS.imageBytes)} limit).` };
      const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
      if (!IMAGE_MAGIC[declared](bytes)) return { ok: false, error: `File contents do not match the declared image type (${declared}).` };
      return { ok: true, type: declared };
    }
    if (isDeclaredVideo) {
      if (file.size > LIMITS.videoBytes) return { ok: false, error: `Video is too large (${formatLimit(LIMITS.videoBytes)} limit).` };
      const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
      if (!VIDEO_MAGIC[declared](bytes)) return { ok: false, error: `File contents do not match the declared video type (${declared}).` };
      return { ok: true, type: declared };
    }
    return { ok: false, error: `Unsupported media type "${declared || 'unknown'}". Use JPEG, PNG, WebP, MP4, WebM, or MOV.` };
  }
  return { ok: false, error: 'Unknown file check.' };
}

/** Validate the optional public-beta feedback form before sending. */
export function validateReportDraft(draft = {}) {
  const type = String(draft.type || '').trim();
  const types = ['bug', 'feature', 'result', 'general'];
  if (!types.includes(type)) return { ok: false, field: 'type', error: 'Choose a report type.' };
  const title = String(draft.title || '').trim();
  const details = String(draft.details || '').trim();
  const outcome = String(draft.outcome || '').trim();
  const contact = String(draft.contact || '').trim();
  const system = String(draft.system || 'not_applicable').trim();
  if (title.length < 3) return { ok: false, field: 'title', error: 'Add a short title (at least 3 characters).' };
  if (title.length > LIMITS.reportTitle) return { ok: false, field: 'title', error: `Title is limited to ${LIMITS.reportTitle} characters.` };
  if (details.length < 10) return { ok: false, field: 'details', error: 'Describe the report in at least 10 characters.' };
  if (details.length > LIMITS.reportDetails) return { ok: false, field: 'details', error: `Details are limited to ${LIMITS.reportDetails} characters.` };
  if (outcome.length > LIMITS.reportOutcome) return { ok: false, field: 'outcome', error: `Outcome is limited to ${LIMITS.reportOutcome} characters.` };
  if (contact.length > LIMITS.reportContact) return { ok: false, field: 'contact', error: `Contact is limited to ${LIMITS.reportContact} characters.` };
  if (!['A', 'B', 'C', 'D', 'not_applicable'].includes(system)) return { ok: false, field: 'system', error: 'Choose a valid system.' };
  if (type === 'result' && (system === 'not_applicable' || outcome.length < 3)) {
    return { ok: false, field: 'outcome', error: 'For a result report, choose a system and describe the observed result.' };
  }
  if (draft.consent !== true) return { ok: false, field: 'consent', error: 'Confirm that this report contains no files, logs, or sensitive data.' };
  return { ok: true };
}

export const REPORT_TYPES = Object.freeze([
  { value: 'bug', label: 'Bug report' },
  { value: 'feature', label: 'Feature request' },
  { value: 'result', label: 'Result report' },
  { value: 'general', label: 'General feedback' },
]);
