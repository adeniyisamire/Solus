/* Solus — System B: signed Trust Card.
 * Proves: the file matches the registered SHA-256 and the record was signed by
 * the holder of the corresponding key. Does NOT prove capture authenticity,
 * truth, or the real-world identity of the signer.
 */
import { sha256Hex, signCanonical, verifyCanonical, importPublicKey, keyFingerprint, canonicalize } from './crypto.js';

export const CARD_SCHEMA = 'solus.trustcard/1';
export const RECORD_VERSION = '1.0.0';
export const SUPPORTED_SCHEMAS = new Set([CARD_SCHEMA]);

export const STATUS = {
  valid: {
    code: 'valid',
    short: 'Valid signature and matching hash',
    label: 'Valid signature and matching file hash.',
    tone: 'ok',
    proves: 'The file matches the registered SHA-256, and the record was signed by the holder of the embedded public key.',
    doesNotProve: 'It does not prove the recording is authentic, truthful, or free of manipulation, and it does not verify who the signer is in the real world.',
  },
  invalid_signature: {
    code: 'invalid_signature',
    short: 'Invalid signature',
    label: 'Invalid signature.',
    tone: 'bad',
    proves: 'Nothing about this record. The signature does not match the signed fields and public key.',
    doesNotProve: 'Do not treat this file as verified. The record may have been edited, or signed by a different key.',
  },
  integrity_mismatch: {
    code: 'integrity_mismatch',
    short: 'File integrity mismatch',
    label: 'File integrity mismatch.',
    tone: 'bad',
    proves: 'The supplied file is not byte-identical to the file registered in this card.',
    doesNotProve: 'A mismatch does not by itself prove manipulation. The file may have been re-encoded, trimmed, or replaced.',
  },
  no_record: {
    code: 'no_record',
    short: 'No verification record',
    label: 'No verification record.',
    tone: 'neutral',
    proves: 'Nothing. No Trust Card was supplied for this file.',
    doesNotProve: 'Missing provenance does not mean the media is AI-generated or manipulated.',
  },
  unavailable: {
    code: 'unavailable',
    short: 'Verification unavailable',
    label: 'Verification unavailable.',
    tone: 'warn',
    proves: 'Nothing. Verification could not run.',
    doesNotProve: 'An unavailable verifier is not a pass. Do not read it as valid or invalid.',
  },
};

export function newRecordId() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `TC-${[...bytes].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

export async function createTrustCard({ bytes, name, type }, keyRecord, detectorContext = null) {
  if (!keyRecord?.privateKey || !keyRecord?.publicJwk) throw new Error('No signing key is available.');
  const mediaSha256 = await sha256Hex(bytes);
  const payload = {
    schema: CARD_SCHEMA,
    recordVersion: RECORD_VERSION,
    recordId: newRecordId(),
    signedAt: new Date().toISOString(),
    signatureAlg: 'Ed25519',
    publicKey: { kty: keyRecord.publicJwk.kty, crv: keyRecord.publicJwk.crv, x: keyRecord.publicJwk.x },
    signerLabel: 'Local demo key (key holder, not a verified identity)',
    media: {
      name: String(name || 'unnamed'),
      type: String(type || 'application/octet-stream'),
      size: bytes.byteLength ?? bytes.length,
      sha256: mediaSha256,
    },
    detectorContext: detectorContext || null,
    statement: 'This card records file integrity at signing time. It does not certify that the content is true or unmanipulated.',
  };
  const signature = await signCanonical(keyRecord.privateKey, payload);
  return { ...payload, signature };
}

/**
 * Verify a card against file bytes.
 * Returns one of the five documented statuses plus a check list.
 */
export async function verifyTrustCard(card, fileBytes) {
  const checks = [];
  const add = (name, pass, detail) => checks.push({ name, pass, detail });

  if (!card || typeof card !== 'object') {
    add('Record present', false, 'No Trust Card was supplied.');
    return { status: STATUS.no_record, checks, fingerprint: null, computedHash: null };
  }

  if (typeof card.schema !== 'string' || !SUPPORTED_SCHEMAS.has(card.schema)) {
    add('Record version supported', false, `Unsupported record schema: ${String(card.schema ?? 'missing')}.`);
    return { status: STATUS.unavailable, checks, fingerprint: null, computedHash: null, reason: 'Unsupported Trust Card schema. This verifier supports solus.trustcard/1.' };
  }

  const required = ['recordId', 'signedAt', 'publicKey', 'media', 'signature'];
  const missing = required.filter((k) => card[k] === undefined || card[k] === null);
  if (missing.length) {
    add('Record fields present', false, `Missing: ${missing.join(', ')}.`);
    return { status: STATUS.unavailable, checks, fingerprint: null, computedHash: null, reason: 'The Trust Card is incomplete.' };
  }

  if (!fileBytes || !fileBytes.byteLength) {
    add('File supplied', false, 'No media file was supplied for hash comparison.');
    return { status: STATUS.no_record, checks, fingerprint: null, computedHash: null };
  }

  const computedHash = await sha256Hex(fileBytes);
  const expected = String(card.media?.sha256 || '').toLowerCase();
  const hashMatch = computedHash === expected;
  add('SHA-256 recomputed', true, `${computedHash.slice(0, 16)}… (${computedHash.length * 4} bits)`);
  add('File hash matches card', hashMatch, hashMatch ? 'The file is byte-identical to the registered file.' : 'The file differs from the registered file.');

  let signatureValid = false;
  let signatureError = '';
  try {
    const publicKey = await importPublicKey(card.publicKey);
    const { signature, ...payload } = card;
    signatureValid = await verifyCanonical(publicKey, payload, signature);
    add('Ed25519 signature', signatureValid, signatureValid ? 'Signature verifies over the canonical record.' : 'Signature does not verify over the canonical record.');
  } catch (err) {
    signatureError = err?.message || 'Signature verification failed.';
    add('Ed25519 signature', false, signatureError);
    return { status: STATUS.unavailable, checks, fingerprint: null, computedHash, reason: `Verification could not run: ${signatureError}` };
  }

  let fingerprint = null;
  try { fingerprint = await keyFingerprint(card.publicKey); } catch { /* non-fatal */ }

  if (!signatureValid) return { status: STATUS.invalid_signature, checks, fingerprint, computedHash };
  if (!hashMatch) return { status: STATUS.integrity_mismatch, checks, fingerprint, computedHash };
  add('Signer = key holder', true, 'The signature identifies a key holder. It does not establish a real-world identity.');
  return { status: STATUS.valid, checks, fingerprint, computedHash };
}

/** Returns a copy with one signed field changed, for the tamper demonstration. */
export function tamperSignedField(card) {
  const copy = JSON.parse(JSON.stringify(card));
  copy.signedAt = new Date(Date.parse(copy.signedAt || Date.now()) + 1000).toISOString();
  copy.media.name = `${copy.media.name} (edited after signing)`;
  return copy;
}

export function cardHash(card) {
  return sha256Hex(canonicalize(card));
}
