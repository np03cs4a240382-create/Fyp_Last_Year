import { describe, it, expect } from 'vitest';
import {
  computeIdentityHash,
  sealUserRef,
  unsealUserRef,
  isAllowedCollegeEmail,
  hashPassword,
  verifyPassword,
} from './identity.js';

describe('Identity decoupling crypto (CHUP id 22, id 30)', () => {
  it('accepts only Herald College email domain', () => {
    expect(isAllowedCollegeEmail('np03cs4a240382@heraldcollege.edu.np')).toBe(true);
    expect(isAllowedCollegeEmail('student@gmail.com')).toBe(false);
  });

  it('maps the same email to the same keyed HMAC identity_hash', () => {
    const h1 = computeIdentityHash('Student@HeraldCollege.edu.np', 'key-1');
    const h2 = computeIdentityHash('student@heraldcollege.edu.np', 'key-1');
    const h3 = computeIdentityHash('student@heraldcollege.edu.np', 'key-2');
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
  });

  it('seals and unseals user_id with AES-256-GCM using reveal_key', () => {
    const userId = 'user-1234-abcd';
    const sealed = sealUserRef(userId, 'reveal-key-secret');
    expect(sealed).not.toContain(userId);
    expect(unsealUserRef(sealed, 'reveal-key-secret')).toBe(userId);
    expect(() => unsealUserRef(sealed, 'wrong-key')).toThrow();
  });

  it('hashes and verifies passwords safely', () => {
    const stored = hashPassword('MyStrongPass123!');
    expect(verifyPassword('MyStrongPass123!', stored)).toBe(true);
    expect(verifyPassword('WrongPass', stored)).toBe(false);
  });
});
