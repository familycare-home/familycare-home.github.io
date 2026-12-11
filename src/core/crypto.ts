import { concat, fromB64, fromUtf8, toB64, utf8 } from './bytes';
import type { Bytes } from './bytes';

const MAGIC = utf8('FHV1');
const IV_LEN = 12;
export const PBKDF2_ITERATIONS = 600_000;

export const randomBytes = (n: number): Bytes => crypto.getRandomValues(new Uint8Array(n));
export const newVaultKeyBytes = (): Bytes => randomBytes(32);
export const importVaultKey = (raw: Bytes): Promise<CryptoKey> =>
  crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);

export async function seal(key: CryptoKey, path: string, plain: Bytes): Promise<Bytes> {
  const iv = randomBytes(IV_LEN);
  const ct = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: utf8(path) }, key, plain);
  return concat(MAGIC, iv, new Uint8Array(ct));
}

export async function open(key: CryptoKey, path: string, file: Bytes): Promise<Bytes> {
  if (file.length < MAGIC.length + IV_LEN + 16 || fromUtf8(file.subarray(0, 4)) !== 'FHV1') {
    throw new Error('NOT_A_VAULT_FILE');
  }
  const iv = file.slice(4, 4 + IV_LEN);
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv, additionalData: utf8(path) }, key, file.slice(4 + IV_LEN));
  return new Uint8Array(plain);
}

async function deriveKey(secret: string, salt: Bytes, iterations: number): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey(
    'raw', utf8(secret.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, base,
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export interface LockedBox { v: 1; kdf: 'PBKDF2-SHA256'; it: number; salt: string; iv: string; ct: string }
export interface Secrets {
  vaultKey: string;
  token: string;
  owner: string;
  repo: string;
  role: 'editor' | 'viewer';
  memberName: string;
}

export async function lock(
  secrets: Secrets, passphrase: string, iterations = PBKDF2_ITERATIONS): Promise<LockedBox> {
  const salt = randomBytes(16);
  const iv = randomBytes(IV_LEN);
  const key = await deriveKey(passphrase, salt, iterations);
  const ct = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv }, key, utf8(JSON.stringify(secrets)));
  return { v: 1, kdf: 'PBKDF2-SHA256', it: iterations,
    salt: toB64(salt), iv: toB64(iv), ct: toB64(new Uint8Array(ct)) };
}

export async function unlock(box: LockedBox, passphrase: string): Promise<Secrets> {
  if (box.v !== 1 || box.kdf !== 'PBKDF2-SHA256') throw new Error('UNSUPPORTED_BOX');
  const key = await deriveKey(passphrase, fromB64(box.salt), box.it);
  try {
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromB64(box.iv) }, key, fromB64(box.ct));
    return JSON.parse(fromUtf8(new Uint8Array(plain))) as Secrets;
  } catch {
    throw new Error('WRONG_PASSPHRASE');
  }
}

const B32 = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function b32encode(b: Uint8Array): string {
  let bits = 0, value = 0, out = '';
  for (const byte of b) {
    value = ((value << 8) | byte) & 0xffff;
    bits += 8;
    while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}
function b32decode(s: string): Bytes {
  let bits = 0, value = 0;
  const out: number[] = [];
  for (const ch of s) {
    const i = B32.indexOf(ch);
    if (i < 0) throw new Error('BAD_RECOVERY_KEY');
    value = ((value << 5) | i) & 0xffff;
    bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 0xff); bits -= 8; }
  }
  return new Uint8Array(out);
}
async function checksum(raw: Bytes): Promise<Bytes> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', raw)).slice(0, 2);
}
export async function toRecoveryKey(vaultKey: Bytes): Promise<string> {
  const text = b32encode(concat(vaultKey, await checksum(vaultKey)));
  return text.match(/.{1,5}/g)!.join('-');
}
export async function fromRecoveryKey(text: string): Promise<Bytes> {
  const all = b32decode(text.toUpperCase().replace(/[\s-]/g, ''));
  if (all.length !== 34) throw new Error('BAD_RECOVERY_KEY');
  const key = all.slice(0, 32);
  const sum = await checksum(key);
  if (sum[0] !== all[32] || sum[1] !== all[33]) throw new Error('BAD_RECOVERY_KEY');
  return key;
}

export async function sha256Hex(data: Bytes): Promise<string> {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  return Array.from(d, (x) => x.toString(16).padStart(2, '0')).join('');
}
