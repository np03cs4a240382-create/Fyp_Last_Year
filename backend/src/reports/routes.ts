import { Router } from 'express';
import { randomUUID } from 'crypto';
import { requireAuth, type AuthenticatedRequest } from '../auth/middleware.js';
import { emitReportReply } from '../realtime/socket.js';
import { db, type ReportCategory } from '../store/memory.js';

export const reportsRouter = Router();

const VALID_CATEGORIES: ReportCategory[] = [
  'facilities',
  'assessment',
  'harassment',
  'teacher_feedback',
  'other',
];

reportsRouter.get('/', requireAuth, (_req, res) => {
  const list = Array.from(db.reports.values())
    .filter((r) => r.status !== 'hidden')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => {
      const author = db.pseudonyms.get(r.pseudonymId);
      const replyCount = Array.from(db.replies.values()).filter(
        (rep) => rep.reportId === r.reportId && !rep.isHidden
      ).length;
      return {
        reportId: r.reportId,
        title: r.title,
        description: r.description,
        category: r.category,
        status: r.status,
        pseudonymId: r.pseudonymId,
        authorHandle: author?.handle ?? 'Anonymous',
        isFlagged: r.isFlagged,
        replyCount,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      };
    });
  res.json(list);
});

reportsRouter.get('/:id', requireAuth, (req, res) => {
  const reportId = String(req.params.id);
  const report = db.reports.get(reportId);
  if (!report || report.status === 'hidden') {
    res.status(404).json({ error: 'Report not found' });
    return;
  }
  const replies = Array.from(db.replies.values())
    .filter((r) => r.reportId === reportId && !r.isHidden)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((r) => ({
      ...r,
      authorHandle: db.pseudonyms.get(r.pseudonymId)?.handle ?? 'Anonymous',
    }));
  res.json({
    ...report,
    authorHandle: db.pseudonyms.get(report.pseudonymId)?.handle ?? 'Anonymous',
    replyCount: replies.length,
    replies,
  });
});

reportsRouter.post('/', requireAuth, (req: AuthenticatedRequest, res) => {
  const { title, description, category } = req.body as {
    title?: string;
    description?: string;
    category?: ReportCategory;
  };
  if (!title?.trim() || !description?.trim() || !category || !VALID_CATEGORIES.includes(category)) {
    res.status(400).json({ error: 'Valid title, description, and category are required' });
    return;
  }

  const now = new Date().toISOString();
  const reportId = randomUUID();
  const report = {
    reportId,
    title: title.trim(),
    description: description.trim(),
    category,
    status: 'open' as const,
    pseudonymId: req.session!.pseudonymId,
    isFlagged: false,
    createdAt: now,
    updatedAt: now,
  };
  db.reports.set(reportId, report);
  res.status(201).json(report);
});

reportsRouter.get('/:id/replies', requireAuth, (req, res) => {
  const reportId = String(req.params.id);
  const replies = Array.from(db.replies.values())
    .filter((r) => r.reportId === reportId && !r.isHidden)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((r) => ({
      ...r,
      authorHandle: db.pseudonyms.get(r.pseudonymId)?.handle ?? 'Anonymous',
    }));
  res.json(replies);
});

reportsRouter.post('/:id/replies', requireAuth, (req: AuthenticatedRequest, res) => {
  const reportId = String(req.params.id);
  if (!db.reports.has(reportId)) {
    res.status(404).json({ error: 'Report not found' });
    return;
  }
  const { content } = req.body as { content?: string };
  if (!content?.trim()) {
    res.status(400).json({ error: 'Reply content is required' });
    return;
  }

  const replyId = randomUUID();
  const reply = {
    replyId,
    reportId,
    content: content.trim(),
    pseudonymId: req.session!.pseudonymId,
    isFlagged: false,
    createdAt: new Date().toISOString(),
  };
  db.replies.set(replyId, reply);
  emitReportReply(reportId, {
    ...reply,
    authorHandle: db.pseudonyms.get(reply.pseudonymId)?.handle ?? 'Anonymous',
  });
  res.status(201).json(reply);
});

reportsRouter.post('/:id/flag', requireAuth, (req: AuthenticatedRequest, res) => {
  const reportId = String(req.params.id);
  const report = db.reports.get(reportId);
  if (!report) {
    res.status(404).json({ error: 'Report not found' });
    return;
  }
  const { reason } = req.body as { reason?: string };
  if (!reason?.trim()) {
    res.status(400).json({ error: 'Flag reason is required' });
    return;
  }

  const duplicate = db.flags.find(
    (f) =>
      f.targetType === 'report' &&
      f.targetId === reportId &&
      f.reporterPseudonymId === req.session!.pseudonymId
  );
  if (duplicate) {
    res.status(409).json({ error: 'Already flagged by you' });
    return;
  }

  db.flags.push({
    flagId: randomUUID(),
    targetType: 'report',
    targetId: reportId,
    reporterPseudonymId: req.session!.pseudonymId,
    reason: reason.trim(),
    createdAt: new Date().toISOString(),
  });
  report.isFlagged = true;
  report.updatedAt = new Date().toISOString();

  res.status(201).json({ flagged: true });
});

reportsRouter.post('/:id/replies/:replyId/flag', requireAuth, (req: AuthenticatedRequest, res) => {
  const reportId = String(req.params.id);
  const replyId = String(req.params.replyId);
  const reply = db.replies.get(replyId);
  if (!reply || reply.reportId !== reportId) {
    res.status(404).json({ error: 'Reply not found' });
    return;
  }
  const { reason } = req.body as { reason?: string };
  if (!reason?.trim()) {
    res.status(400).json({ error: 'Flag reason is required' });
    return;
  }

  const duplicate = db.flags.find(
    (f) =>
      f.targetType === 'report_reply' &&
      f.targetId === replyId &&
      f.reporterPseudonymId === req.session!.pseudonymId
  );
  if (duplicate) {
    res.status(409).json({ error: 'Already flagged by you' });
    return;
  }

  db.flags.push({
    flagId: randomUUID(),
    targetType: 'report_reply',
    targetId: replyId,
    reporterPseudonymId: req.session!.pseudonymId,
    reason: reason.trim(),
    createdAt: new Date().toISOString(),
  });
  reply.isFlagged = true;

  res.status(201).json({ flagged: true });
});
