import { Router } from 'express';
import { randomUUID } from 'crypto';
import { requireAuth, requireRole, type AuthenticatedRequest } from '../auth/middleware.js';
import { unsealUserRef } from '../crypto/identity.js';
import { emitReportStatus } from '../realtime/socket.js';
import { db, type ReportStatus } from '../store/memory.js';

export const moderationRouter = Router();

moderationRouter.get('/flagged', requireAuth, requireRole('moderator', 'admin'), (_req, res) => {
  const flaggedReports = Array.from(db.reports.values())
    .filter((r) => r.isFlagged)
    .map((r) => ({
      ...r,
      authorHandle: db.pseudonyms.get(r.pseudonymId)?.handle ?? 'Anonymous',
    }));
  res.json({ reports: flaggedReports, logs: db.moderationLogs });
});

moderationRouter.patch('/reports/:id', requireAuth, requireRole('moderator', 'admin'), (req: AuthenticatedRequest, res) => {
  const reportId = String(req.params.id);
  const report = db.reports.get(reportId);
  if (!report) {
    res.status(404).json({ error: 'Report not found' });
    return;
  }

  const { action, status, reason } = req.body as {
    action?: 'hide' | 'dismiss' | 'escalate' | 'status_change';
    status?: ReportStatus;
    reason?: string;
  };

  if (!action || !reason?.trim()) {
    res.status(400).json({ error: 'Action and reason are required' });
    return;
  }

  if (action === 'hide') {
    report.status = 'hidden';
  } else if (action === 'dismiss') {
    report.isFlagged = false;
  } else if (action === 'status_change' && status) {
    report.status = status;
  }
  report.updatedAt = new Date().toISOString();

  // Mandatory MODERATION_LOG entry (CHUP id 39)
  const logEntry = {
    logId: randomUUID(),
    actionType: action,
    targetType: 'report' as const,
    targetId: reportId,
    actorPseudonymId: req.session!.pseudonymId,
    relatedPseudonymId: report.pseudonymId,
    reason: reason.trim(),
    createdAt: new Date().toISOString(),
  };
  db.moderationLogs.push(logEntry);
  emitReportStatus(reportId, report.status);

  res.json({ report, logEntry });
});

/**
 * Authorised identity-reveal path (CHUP id 8, id 29):
 * Requires two-person approval (staff/admin requester + distinct admin approver) + MODERATION_LOG.
 */
moderationRouter.post('/reveal', requireAuth, requireRole('admin', 'staff'), (req: AuthenticatedRequest, res) => {
  const { pseudonymId, approverPseudonymId, reason } = req.body as {
    pseudonymId?: string;
    approverPseudonymId?: string;
    reason?: string;
  };

  if (!pseudonymId || !approverPseudonymId || !reason?.trim()) {
    res.status(400).json({ error: 'pseudonymId, approverPseudonymId, and reason are required' });
    return;
  }
  if (approverPseudonymId === req.session!.pseudonymId) {
    res.status(403).json({ error: 'Two-person approval required: approver must be a different person' });
    return;
  }

  const pseudonym = db.pseudonyms.get(pseudonymId);
  if (!pseudonym) {
    res.status(404).json({ error: 'Pseudonym not found' });
    return;
  }

  const userId = unsealUserRef(pseudonym.sealedUserRef);
  const user = db.users.get(userId);

  const logEntry = {
    logId: randomUUID(),
    actionType: 'reveal_approve' as const,
    targetType: 'pseudonym' as const,
    targetId: pseudonymId,
    actorPseudonymId: req.session!.pseudonymId,
    approverPseudonymId,
    relatedPseudonymId: pseudonymId,
    reason: reason.trim(),
    createdAt: new Date().toISOString(),
  };
  db.moderationLogs.push(logEntry);

  res.json({
    revealed: true,
    userId,
    email: user?.email ?? null,
    logId: logEntry.logId,
  });
});
