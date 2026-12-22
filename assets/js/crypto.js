/* Solus — hashing and Ed25519 helpers. No custom cryptography. */

export function toHex(bytes) {
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function fromHex(hex) {
  const clean = String(hex).trim().toLowerCase();
  if (!/^[0-9a-f]*$/.test(clean) || clean.length % 2) throw new Error('Invalid hex string.');
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function bytesToBase64(bytes) {
  const arr = new Uint8Array(bytes);
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < arr.length; i += chunk) bin += String.fromCharCode(...arr.subarray(i, i + chunk));
  return btoa(bin);
}

export function base64ToBytes(b64) {
  const bin = atob(String(b64));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function sha256Hex(data) {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return toHex(digest);
}

/** Deterministic JSON: keys sorted recursively. The signature covers exactly this form. */
export function canonicalize(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(',')}]`;
  const keys = Object.keys(value).filter((k) => value[k] !== undefined).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalize(value[k])}`).join(',')}}`;
}

export function ed25519Available() {
  return typeof crypto !== 'undefined' && !!crypto.subtle;
}

export async function generateSigningKey() {
  if (!ed25519Available()) throw new Error('Web Crypto is unavailable in this browser.');
  const pair = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
  const publicJwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
  return { privateKey: pair.privateKey, publicKey: pair.publicKey, publicJwk };
}

export async function importPublicKey(jwk) {
  return crypto.subtle.importKey('jwk', jwk, { name: 'Ed25519' }, true, ['verify']);
}

export async function signCanonical(privateKey, payload) {
  const bytes = new TextEncoder().encode(canonicalize(payload));
  const sig = await crypto.subtle.sign({ name: 'Ed25519' }, privateKey, bytes);
  return bytesToBase64(sig);
}

export async function verifyCanonical(publicKey, payload, signatureB64) {
  const bytes = new TextEncoder().encode(canonicalize(payload));
  return crypto.subtle.verify({ name: 'Ed25519' }, publicKey, base64ToBytes(signatureB64), bytes);
}

export async function keyFingerprint(jwk) {
  const hex = await sha256Hex(canonicalize({ crv: jwk.crv, kty: jwk.kty, x: jwk.x }));
  return hex.slice(0, 32);
}

/* ------------------------- Key storage (demo) ------------------------- */
/* The private key is a non-exportable-in-practice CryptoKey kept in IndexedDB.
 * On Android the plan is Android Keystore; this browser demo discloses the difference. */

const DB_NAME = 'solus-keys';
const STORE = 'keys';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function dbGet(key) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).get(key);
    req.onsuccess = () => resolve(req.result ?? null);
    req.onerror = () => reject(req.error);
  });
}

async function dbPut(key, value) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(value, key);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

async function dbDelete(key) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(key);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadOrCreateKey() {
  const existing = await dbGet('signing');
  if (existing?.privateKey && existing?.publicJwk) {
    return { ...existing, created: false };
  }
  const generated = await generateSigningKey();
  const record = {
    privateKey: generated.privateKey,
    publicJwk: generated.publicJwk,
    createdAt: new Date().toISOString(),
    fingerprint: await keyFingerprint(generated.publicJwk),
  };
  await dbPut('signing', record);
  return { ...record, created: true };
}

export async function resetKey() {
  await dbDelete('signing');
}
