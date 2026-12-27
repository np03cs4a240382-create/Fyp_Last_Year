import { Router } from 'express';
import { randomInt, randomUUID } from 'crypto';
import {
  computeIdentityHash,
  generatePseudonymHandle,
  hashPassword,
  isAllowedCollegeEmail,
  normaliseEmail,
  sealUserRef,
  verifyPassword,
} from '../crypto/identity.js';
import { signJwt, signRefreshJwt, verifyRefreshJwt } from './jwt.js';
import { requireAuth, type AuthenticatedRequest } from './middleware.js';
import { db } from '../store/memory.js';

export const authRouter = Router();

authRouter.post('/register', (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters' });
    return;
  }
  if (!isAllowedCollegeEmail(email)) {
    res.status(400).json({ error: 'Only @heraldcollege.edu.np emails are allowed' });
    return;
  }
  const norm = normaliseEmail(email);
  const existing = Array.from(db.users.values()).find((u) => u.email === norm);
  if (existing) {
    res.status(409).json({ error: 'Email already registered' });
    return;
  }

  // Public registration always creates a student account
  const userId = randomUUID();
  db.users.set(userId, {
    userId,
    email: norm,
    passwordHash: hashPassword(password),
    role: 'student',
    isVerified: false,
    createdAt: new Date().toISOString(),
  });

  const code = String(randomInt(100000, 999999));
  db.otpCodes.set(norm, { code, expiresAt: Date.now() + 10 * 60 * 1000, attempts: 0 });

  res.status(201).json({
    message: 'Registered. Verify your college email with the OTP code.',
    devOtpCode: process.env.NODE_ENV === 'production' ? undefined : code,
  });
});

authRouter.post('/verify-otp', (req, res) => {
  const { email, code } = req.body as { email?: string; code?: string };
  if (!email || !code) {
    res.status(400).json({ error: 'Email and code are required' });
    return;
  }
  const norm = normaliseEmail(email);
  const entry = db.otpCodes.get(norm);
  if (!entry) {
    res.status(400).json({ error: 'No verification pending for this email' });
    return;
  }
  if (entry.attempts >= 5) {
    res.status(429).json({ error: 'Too many attempts. Request a new code.' });
    return;
  }
  if (Date.now() > entry.expiresAt) {
    res.status(400).json({ error: 'OTP expired' });
    return;
  }
  entry.attempts += 1;
  if (entry.code !== code) {
    res.status(400).json({ error: 'Invalid OTP code' });
    return;
  }

  const user = Array.from(db.users.values()).find((u) => u.email === norm);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  user.isVerified = true;
  db.otpCodes.delete(norm);
  res.json({ verified: true });
});

authRouter.post('/login', (req, res) => {
  const { email, password, pseudonymType = 'persistent' } = req.body as {
    email?: string;
    password?: string;
    pseudonymType?: 'throwaway' | 'persistent';
  };

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }
  const norm = normaliseEmail(email);
  const user = Array.from(db.users.values()).find((u) => u.email === norm);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }
  if (!user.isVerified) {
    res.status(403).json({ error: 'College email not verified' });
    return;
  }

  let pseudonym;
  if (pseudonymType === 'persistent') {
    const idHash = computeIdentityHash(norm);
    pseudonym = Array.from(db.pseudonyms.values()).find(
      (p) => p.type === 'persistent' && p.identityHash === idHash && p.isActive
    );
    if (!pseudonym) {
      const pseudonymId = randomUUID();
      pseudonym = {
        pseudonymId,
        handle: generatePseudonymHandle('persistent'),
        identityHash: idHash,
        sealedUserRef: sealUserRef(user.userId),
        type: 'persistent' as const,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      db.pseudonyms.set(pseudonymId, pseudonym);
    }
  } else {
    const pseudonymId = randomUUID();
    pseudonym = {
      pseudonymId,
      handle: generatePseudonymHandle('throwaway'),
      identityHash: null,
      sealedUserRef: sealUserRef(user.userId),
      type: 'throwaway' as const,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    db.pseudonyms.set(pseudonymId, pseudonym);
  }

  const token = signJwt({
    pseudonymId: pseudonym.pseudonymId,
    role: user.role,
    type: pseudonym.type,
  });
  const refreshToken = signRefreshJwt({
    pseudonymId: pseudonym.pseudonymId,
    role: user.role,
    type: pseudonym.type,
  });

  res.json({
    token,
    refreshToken,
    pseudonym: {
      pseudonymId: pseudonym.pseudonymId,
      handle: pseudonym.handle,
      type: pseudonym.type,
      role: user.role,
    },
  });
});

authRouter.post('/refresh', (req, res) => {
  const { refreshToken } = req.body as { refreshToken?: string };
  if (!refreshToken) {
    res.status(400).json({ error: 'refreshToken is required' });
    return;
  }
  if (db.revokedTokens.has(refreshToken)) {
    res.status(401).json({ error: 'Refresh token has been revoked' });
    return;
  }
  const payload = verifyRefreshJwt(refreshToken);
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired refresh token' });
    return;
  }
  const pseudonym = db.pseudonyms.get(payload.pseudonymId);
  if (pseudonym && !pseudonym.isActive) {
    res.status(401).json({ error: 'Pseudonym session is no longer active' });
    return;
  }

  const token = signJwt({
    pseudonymId: payload.pseudonymId,
    role: payload.role,
    type: payload.type,
  });
  res.json({ token });
});

authRouter.post('/logout', requireAuth, (req: AuthenticatedRequest, res) => {
  const authHeader = req.headers.authorization;
  const accessToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
  const { refreshToken } = req.body as { refreshToken?: string };

  if (accessToken) db.revokedTokens.add(accessToken);
  if (refreshToken) db.revokedTokens.add(refreshToken);

  // Throwaway pseudonyms cannot be reused after logout
  const pseudonym = db.pseudonyms.get(req.session!.pseudonymId);
  if (pseudonym && pseudonym.type === 'throwaway') {
    pseudonym.isActive = false;
  }

  res.json({ loggedOut: true });
});
