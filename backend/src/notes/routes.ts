import { Router } from 'express';
import { randomUUID } from 'crypto';
import { requireAuth, type AuthenticatedRequest } from '../auth/middleware.js';
import { emitNoteCorrection } from '../realtime/socket.js';
import { db } from '../store/memory.js';

export const notesRouter = Router();

const REVIEW_THRESHOLD = 3;

// List all notes with version info and peer-review signals
notesRouter.get('/', requireAuth, (_req, res) => {
  const list = Array.from(db.notes.values())
    .filter((n) => !n.isHidden)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((n) => {
      const latestVersion = db.noteVersions.find(
        (v) => v.noteId === n.noteId && v.versionNumber === n.currentVersion
      );
      const openCorrectionCount = Array.from(db.noteCorrections.values()).filter(
        (c) => c.noteId === n.noteId && c.status === 'open'
      ).length;
      const reviewCount = db.noteReviews.filter((r) => r.noteId === n.noteId).length;

      return {
        ...n,
        authorHandle: db.pseudonyms.get(n.pseudonymId)?.handle ?? 'Anonymous',
        content: latestVersion?.content ?? '',
        openCorrectionCount,
        reviewCount,
        isReviewed: reviewCount >= REVIEW_THRESHOLD,
      };
    });

  res.json(list);
});

// Upload a new note (creates version 1)
notesRouter.post('/', requireAuth, (req: AuthenticatedRequest, res) => {
  const { title, moduleCode, content } = req.body as {
    title?: string;
    moduleCode?: string;
    content?: string;
  };

  if (!title?.trim() || !moduleCode?.trim() || !content?.trim()) {
    res.status(400).json({ error: 'Title, moduleCode, and content are required' });
    return;
  }

  const now = new Date().toISOString();
  const noteId = randomUUID();
  const note = {
    noteId,
    title: title.trim(),
    moduleCode: moduleCode.trim().toUpperCase(),
    currentVersion: 1,
    pseudonymId: req.session!.pseudonymId,
    isFlagged: false,
    createdAt: now,
    updatedAt: now,
  };
  db.notes.set(noteId, note);

  db.noteVersions.push({
    versionId: randomUUID(),
    noteId,
    versionNumber: 1,
    content: content.trim(),
    createdByPseudonymId: req.session!.pseudonymId,
    createdAt: now,
  });

  res.status(201).json(note);
});

// Get a single note with full version history and inline corrections
notesRouter.get('/:id', requireAuth, (req, res) => {
  const noteId = String(req.params.id);
  const note = db.notes.get(noteId);
  if (!note || note.isHidden) {
    res.status(404).json({ error: 'Note not found' });
    return;
  }

  const versions = db.noteVersions
    .filter((v) => v.noteId === noteId)
    .sort((a, b) => b.versionNumber - a.versionNumber);

  const corrections = Array.from(db.noteCorrections.values())
    .filter((c) => c.noteId === noteId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((c) => ({
      ...c,
      authorHandle: db.pseudonyms.get(c.pseudonymId)?.handle ?? 'Anonymous',
      replies: db.noteCorrectionReplies
        .filter((r) => r.correctionId === c.correctionId)
        .map((r) => ({
          ...r,
          authorHandle: db.pseudonyms.get(r.pseudonymId)?.handle ?? 'Anonymous',
        })),
    }));

  const reviewCount = db.noteReviews.filter((r) => r.noteId === noteId).length;

  res.json({
    ...note,
    authorHandle: db.pseudonyms.get(note.pseudonymId)?.handle ?? 'Anonymous',
    versions,
    corrections,
    reviewCount,
    isReviewed: reviewCount >= REVIEW_THRESHOLD,
  });
});

// Submit an inline correction anchored to text offsets
notesRouter.post('/:id/corrections', requireAuth, (req: AuthenticatedRequest, res) => {
  const noteId = String(req.params.id);
  const note = db.notes.get(noteId);
  if (!note) {
    res.status(404).json({ error: 'Note not found' });
    return;
  }

  const { anchorText, startOffset, endOffset, suggestion, reason } = req.body as {
    anchorText?: string;
    startOffset?: number;
    endOffset?: number;
    suggestion?: string;
    reason?: string;
  };

  if (
    !anchorText?.trim() ||
    typeof startOffset !== 'number' ||
    typeof endOffset !== 'number' ||
    startOffset < 0 ||
    endOffset <= startOffset ||
    !suggestion?.trim() ||
    !reason?.trim()
  ) {
    res.status(400).json({ error: 'Valid anchorText, offsets, suggestion, and reason are required' });
    return;
  }

  const currentVer = db.noteVersions.find(
    (v) => v.noteId === noteId && v.versionNumber === note.currentVersion
  );
  const currentContent = currentVer?.content ?? '';
  if (
    endOffset > currentContent.length ||
    currentContent.slice(startOffset, endOffset) !== anchorText
  ) {
    res.status(400).json({ error: 'Anchor offsets do not match text in current note version' });
    return;
  }

  const correctionId = randomUUID();
  const correction = {
    correctionId,
    noteId,
    versionNumber: note.currentVersion,
    anchorText: anchorText.trim(),
    startOffset,
    endOffset,
    suggestion: suggestion.trim(),
    reason: reason.trim(),
    status: 'open' as const,
    pseudonymId: req.session!.pseudonymId,
    createdAt: new Date().toISOString(),
  };

  db.noteCorrections.set(correctionId, correction);
  emitNoteCorrection(noteId, correction);
  res.status(201).json(correction);
});

// Reply inside a correction thread
notesRouter.post('/:id/corrections/:correctionId/replies', requireAuth, (req: AuthenticatedRequest, res) => {
  const noteId = String(req.params.id);
  const correctionId = String(req.params.correctionId);
  const correction = db.noteCorrections.get(correctionId);

  if (!correction || correction.noteId !== noteId) {
    res.status(404).json({ error: 'Correction not found' });
    return;
  }

  const { content } = req.body as { content?: string };
  if (!content?.trim()) {
    res.status(400).json({ error: 'Reply content is required' });
    return;
  }

  const reply = {
    replyId: randomUUID(),
    correctionId,
    content: content.trim(),
    pseudonymId: req.session!.pseudonymId,
    createdAt: new Date().toISOString(),
  };
  db.noteCorrectionReplies.push(reply);
  res.status(201).json(reply);
});

// Accept or reject a correction; accepting creates a new note version
notesRouter.patch('/:id/corrections/:correctionId', requireAuth, (req: AuthenticatedRequest, res) => {
  const noteId = String(req.params.id);
  const correctionId = String(req.params.correctionId);
  const note = db.notes.get(noteId);
  const correction = db.noteCorrections.get(correctionId);

  if (!note || !correction || correction.noteId !== noteId) {
    res.status(404).json({ error: 'Note or correction not found' });
    return;
  }

  const isAuthor = note.pseudonymId === req.session!.pseudonymId;
  const isMod = req.session!.role === 'moderator' || req.session!.role === 'admin';
  if (!isAuthor && !isMod) {
    res.status(403).json({ error: 'Only the note author or a moderator can resolve corrections' });
    return;
  }

  const { decision } = req.body as { decision?: 'accepted' | 'rejected' };
  if (decision !== 'accepted' && decision !== 'rejected') {
    res.status(400).json({ error: 'Decision must be accepted or rejected' });
    return;
  }

  const now = new Date().toISOString();
  if (correction.status !== 'open') {
    res.status(409).json({ error: 'Correction has already been resolved' });
    return;
  }

  let newVersion = null;
  if (decision === 'accepted') {
    const currentVer = db.noteVersions.find(
      (v) => v.noteId === noteId && v.versionNumber === note.currentVersion
    );
    const oldContent = currentVer?.content ?? '';
    if (
      correction.versionNumber !== note.currentVersion ||
      oldContent.slice(correction.startOffset, correction.endOffset) !== correction.anchorText
    ) {
      res.status(409).json({ error: 'Note has changed since this correction was submitted; anchor no longer matches' });
      return;
    }

    const updatedContent =
      oldContent.slice(0, correction.startOffset) +
      correction.suggestion +
      oldContent.slice(correction.endOffset);

    const nextNumber = note.currentVersion + 1;
    note.currentVersion = nextNumber;
    note.updatedAt = now;

    newVersion = {
      versionId: randomUUID(),
      noteId,
      versionNumber: nextNumber,
      content: updatedContent,
      createdByPseudonymId: req.session!.pseudonymId,
      createdAt: now,
    };
    db.noteVersions.push(newVersion);
  }

  correction.status = decision;
  correction.resolvedByPseudonymId = req.session!.pseudonymId;
  correction.resolvedAt = now;

  res.json({ correction, newVersion, currentVersion: note.currentVersion });
});

// Record a peer review on a note
notesRouter.post('/:id/review', requireAuth, (req: AuthenticatedRequest, res) => {
  const noteId = String(req.params.id);
  if (!db.notes.has(noteId)) {
    res.status(404).json({ error: 'Note not found' });
    return;
  }

  const exists = db.noteReviews.some(
    (r) => r.noteId === noteId && r.pseudonymId === req.session!.pseudonymId
  );
  if (!exists) {
    db.noteReviews.push({
      reviewId: randomUUID(),
      noteId,
      pseudonymId: req.session!.pseudonymId,
      createdAt: new Date().toISOString(),
    });
  }

  const reviewCount = db.noteReviews.filter((r) => r.noteId === noteId).length;
  res.json({ reviewCount, isReviewed: reviewCount >= REVIEW_THRESHOLD });
});

// Flag outdated or wrong note content
notesRouter.post('/:id/flag', requireAuth, (_req, res) => {
  const noteId = String(_req.params.id);
  const note = db.notes.get(noteId);
  if (!note) {
    res.status(404).json({ error: 'Note not found' });
    return;
  }
  note.isFlagged = true;
  note.updatedAt = new Date().toISOString();
  res.json({ flagged: true });
});
