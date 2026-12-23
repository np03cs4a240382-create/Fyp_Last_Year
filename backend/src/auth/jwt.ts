import { createHmac, timingSafeEqual } from 'crypto';

export type UserRole = 'student' | 'moderator' | 'admin' | 'staff';

export interface SessionPayload {
  pseudonymId: string;
  role: UserRole;
  type: 'throwaway' | 'persistent';
  tokenUse?: 'access' | 'refresh';
  iat: number;
  exp: number;
}

const JWT_SECRET = process.env.JWT_SECRET || 'dev-jwt-secret-change-in-prod';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-change-in-prod';

function base64url(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}

export function signJwt(
  payload: Omit<SessionPayload, 'iat' | 'exp'>,
  ttlSeconds = 900, // 15 minutes short-lived token (CHUP id 24)
  secret = JWT_SECRET
): string {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: SessionPayload = {
    ...payload,
    tokenUse: payload.tokenUse ?? 'access',
    iat: now,
    exp: now + ttlSeconds,
  };
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64url(JSON.stringify(fullPayload));
  const sig = createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

export function signRefreshJwt(
  payload: Omit<SessionPayload, 'iat' | 'exp' | 'tokenUse'>,
  ttlSeconds = 60 * 60 * 24 * 7
): string {
  return signJwt({ ...payload, tokenUse: 'refresh' }, ttlSeconds, JWT_REFRESH_SECRET);
}

export function verifyRefreshJwt(token: string): SessionPayload | null {
  const payload = verifyJwt(token, JWT_REFRESH_SECRET);
  if (!payload || payload.tokenUse !== 'refresh') return null;
  return payload;
}

export function verifyJwt(token: string, secret = JWT_SECRET): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;

  try {
    const parsedHeader = JSON.parse(Buffer.from(header, 'base64url').toString('utf8'));
    if (parsedHeader.alg !== 'HS256') return null;

    const expectedSig = createHmac('sha256', secret).update(`${header}.${body}`).digest();
    const actualSig = Buffer.from(sig, 'base64url');
    if (expectedSig.length !== actualSig.length || !timingSafeEqual(expectedSig, actualSig)) {
      return null;
    }

    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload;
    if (!payload.pseudonymId || !payload.role) return null;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;

    return payload;
  } catch {
    return null;
  }
}
