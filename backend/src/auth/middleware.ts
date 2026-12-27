import type { Request, Response, NextFunction } from 'express';
import { verifyJwt, type SessionPayload, type UserRole } from './jwt.js';
import { db } from '../store/memory.js';

export interface AuthenticatedRequest extends Request {
  session?: SessionPayload;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  if (db.revokedTokens.has(token)) {
    res.status(401).json({ error: 'Session has been logged out' });
    return;
  }
  const payload = verifyJwt(token);
  if (!payload || payload.tokenUse === 'refresh') {
    res.status(401).json({ error: 'Invalid or expired token' });
    return;
  }
  const pseudonym = db.pseudonyms.get(payload.pseudonymId);
  if (pseudonym && !pseudonym.isActive) {
    res.status(401).json({ error: 'Pseudonym session is no longer active' });
    return;
  }
  req.session = payload;
  next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.session) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (!allowedRoles.includes(req.session.role)) {
      res.status(403).json({ error: 'Forbidden: insufficient role' });
      return;
    }
    next();
  };
}
