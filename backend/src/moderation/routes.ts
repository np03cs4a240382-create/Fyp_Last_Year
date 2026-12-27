import { Router } from 'express';
import { randomUUID } from 'crypto';
import { requireAuth, requireRole, type AuthenticatedRequest } from '../auth/middleware.js';
import { unsealUserRef } from '../crypto/identity.js';
import { emitReportStatus } from '../realtime/socket.js';
import { db, type ReportStatus } from '../store/memory.js';

export const moderationRouter = Router();

const VALID_ACTIONS = ['hide', 'dismiss', 'escalate', 'status_change'] as const;
const VALID_STATUSES: ReportStatus[] = ['open', 'in_review', 'resolved', 'hidden'];

moderationRouter.get('/flagged', requireAuth, requireRole('moderator', 'admin'), (_req, res) => {
  const flaggedReports = Array.from(db.reports.values())
    .filter((r) => r.isFlagged)
    .map((r) => ({
      ...r,
      authorHandle: db.pseudonyms.get(r.pseudonymId)?.handle ?? 'Anonymous',
    }));

  const flaggedReplies = Array.from(db.replies.values())
    .filter((r) => r.isFlagged)
    .map((r) => ({
      ...r,
      authorHandle: db.pseudonyms.get(r.pseudonymId)?.handle ?? 'Anonymous',
    }));

  const flaggedNotes = Array.from(db.notes.values())
    .filter((n) => n.isFlagged)
    .map((n) => ({
      ...n,
      authorHandle: db.pseudonyms.get(n.pseudonymId)?.handle ?? 'Anonymous',
    }));

  res.json({
    reports: flaggedReports,
    replies: flaggedReplies,
    notes: flaggedNotes,
    logs: db.moderationLogs,
  });
});

moderationRouter.patch('/reports/:id', requireAuth, requireRole('moderator', 'admin'), (req: AuthenticatedRequest, res) => {
  const reportId = String(req.params.id);
  const report = db.reports.get(reportId);
  if (!report) {
    res.status(404).json({ error: 'Report not found' });
    return;
  }

  const { action, status, reason } = req.body as {
    action?: (typeof VALID_ACTIONS)[number];
    status?: ReportStatus;
    reason?: string;
  };

  if (!action || !VALID_ACTIONS.includes(action) || !reason?.trim()) {
    res.status(400).json({ error: 'Valid action and reason are required' });
    return;
  }

  if (action === 'status_change') {
    if (!status || !VALID_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Valid status is required for status_change' });
      return;
    }
    report.status = status;
  } else if (action === 'hide') {
    report.status = 'hidden';
  } else if (action === 'dismiss') {
    report.isFlagged = false;
  }
  report.updatedAt = new Date().toISOString();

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

moderationRouter.patch('/replies/:id', requireAuth, requireRole('moderator', 'admin'), (req: AuthenticatedRequest, res) => {
  const replyId = String(req.params.id);
  const reply = db.replies.get(replyId);
  if (!reply) {
    res.status(404).json({ error: 'Reply not found' });
    return;
  }

  const { action, reason } = req.body as {
    action?: 'hide' | 'dismiss' | 'escalate';
    reason?: string;
  };
  if (!action || !['hide', 'dismiss', 'escalate'].includes(action) || !reason?.trim()) {
    res.status(400).json({ error: 'Valid action and reason are required' });
    return;
  }

  if (action === 'hide') {
    reply.isHidden = true;
  } else if (action === 'dismiss') {
    reply.isFlagged = false;
  }

  const logEntry = {
    logId: randomUUID(),
    actionType: action,
    targetType: 'report_reply' as const,
    targetId: replyId,
    actorPseudonymId: req.session!.pseudonymId,
    relatedPseudonymId: reply.pseudonymId,
    reason: reason.trim(),
    createdAt: new Date().toISOString(),
  };
  db.moderationLogs.push(logEntry);

  res.json({ reply, logEntry });
});

moderationRouter.patch('/notes/:id', requireAuth, requireRole('moderator', 'admin'), (req: AuthenticatedRequest, res) => {
  const noteId = String(req.params.id);
  const note = db.notes.get(noteId);
  if (!note) {
    res.status(404).json({ error: 'Note not found' });
    return;
  }

  const { action, reason } = req.body as {
    action?: 'hide' | 'dismiss' | 'escalate';
    reason?: string;
  };
  if (!action || !['hide', 'dismiss', 'escalate'].includes(action) || !reason?.trim()) {
    res.status(400).json({ error: 'Valid action and reason are required' });
    return;
  }

  if (action === 'hide') {
    note.isHidden = true;
  } else if (action === 'dismiss') {
    note.isFlagged = false;
  }
  note.updatedAt = new Date().toISOString();

  const logEntry = {
    logId: randomUUID(),
    actionType: action,
    targetType: 'note' as const,
    targetId: noteId,
    actorPseudonymId: req.session!.pseudonymId,
    relatedPseudonymId: note.pseudonymId,
    reason: reason.trim(),
    createdAt: new Date().toISOString(),
  };
  db.moderationLogs.push(logEntry);

  res.json({ note, logEntry });
});

// Authorised identity reveal: requires a distinct second approver and writes an audit log entry.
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

  const approver = db.pseudonyms.get(approverPseudonymId);
  if (!approver || !approver.isActive) {
    res.status(400).json({ error: 'Approver pseudonym not found or inactive' });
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
