import { createCipheriv, createDecipheriv, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'crypto';

const DEFAULT_IDENTITY_KEY = process.env.HMAC_SECRET_KEY || 'dev-identity-key-change-in-prod-32b';
const DEFAULT_REVEAL_KEY = process.env.REVEAL_SECRET_KEY || 'dev-reveal-key-change-in-prod-32bytes!';

function deriveAesKey(secret: string): Buffer {
  return createHmac('sha256', 'chupchap-aes-key-derive').update(secret).digest();
}

export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isAllowedCollegeEmail(email: string, domain = 'heraldcollege.edu.np'): boolean {
  const norm = normaliseEmail(email);
  return norm.endsWith(`@${domain}`) && norm.indexOf('@') > 0;
}

/**
 * Keyed HMAC-SHA256 for persistent pseudonym identity_hash (CHUP id 8, 22).
 */
export function computeIdentityHash(email: string, identityKey = DEFAULT_IDENTITY_KEY): string {
  return createHmac('sha256', identityKey).update(normaliseEmail(email)).digest('hex');
}

/**
 * AES-256-GCM encryption for sealed_user_ref (CHUP id 8).
 * Uses reveal_key, separate from identity_key.
 */
export function sealUserRef(userId: string, revealKey = DEFAULT_REVEAL_KEY): string {
  const key = deriveAesKey(revealKey);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(userId, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function unsealUserRef(sealed: string, revealKey = DEFAULT_REVEAL_KEY): string {
  const [ivHex, tagHex, dataHex] = sealed.split(':');
  if (!ivHex || !tagHex || !dataHex) {
    throw new Error('Invalid sealed_user_ref format');
  }
  const key = deriveAesKey(revealKey);
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

export function generatePseudonymHandle(type: 'throwaway' | 'persistent'): string {
  const suffix = randomBytes(3).toString('hex').toUpperCase();
  return type === 'throwaway' ? `Anon-${suffix}` : `Herald-${suffix}`;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hashHex] = stored.split(':');
  if (!salt || !hashHex) return false;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(hashHex, 'hex');
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}
