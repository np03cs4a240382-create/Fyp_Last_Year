'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';

interface FlaggedReport {
  reportId: string;
  title: string;
  description: string;
  status: string;
  pseudonymId: string;
  authorHandle: string;
}

interface FlaggedReply {
  replyId: string;
  reportId: string;
  content: string;
  authorHandle: string;
}

interface FlaggedNote {
  noteId: string;
  title: string;
  moduleCode: string;
  authorHandle: string;
}

interface ModerationLog {
  logId: string;
  actionType: string;
  targetId: string;
  reason: string;
  createdAt: string;
}

export default function ModerationPage() {
  const [reports, setReports] = useState<FlaggedReport[]>([]);
  const [replies, setReplies] = useState<FlaggedReply[]>([]);
  const [notes, setNotes] = useState<FlaggedNote[]>([]);
  const [logs, setLogs] = useState<ModerationLog[]>([]);
  const [revealPseudonymId, setRevealPseudonymId] = useState('');
  const [approverId, setApproverId] = useState('');
  const [revealReason, setRevealReason] = useState('');
  const [revealResult, setRevealResult] = useState('');
  const [error, setError] = useState('');

  async function loadFlagged() {
    try {
      const data = await apiFetch('/api/moderation/flagged');
      setReports(data.reports ?? []);
      setReplies(data.replies ?? []);
      setNotes(data.notes ?? []);
      setLogs(data.logs ?? []);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    loadFlagged();
  }, []);

  async function takeAction(
    reportId: string,
    action: 'hide' | 'dismiss' | 'escalate' | 'status_change',
    status?: 'open' | 'in_review' | 'resolved'
  ) {
    setError('');
    try {
      await apiFetch(`/api/moderation/reports/${reportId}`, {
        method: 'PATCH',
        body: JSON.stringify({ action, status, reason: `Moderator ${action}${status ? ` (${status})` : ''}` }),
      });
      await loadFlagged();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function takeItemAction(
    kind: 'replies' | 'notes',
    id: string,
    action: 'hide' | 'dismiss' | 'escalate'
  ) {
    setError('');
    try {
      await apiFetch(`/api/moderation/${kind}/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ action, reason: `Moderator ${action} on ${kind}` }),
      });
      await loadFlagged();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleReveal(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setRevealResult('');
    try {
      const res = await apiFetch('/api/moderation/reveal', {
        method: 'POST',
        body: JSON.stringify({
          pseudonymId: revealPseudonymId,
          approverPseudonymId: approverId,
          reason: revealReason,
        }),
      });
      setRevealResult(`Revealed: ${res.email ?? res.userId} (Log ID: ${res.logId})`);
      await loadFlagged();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem', maxWidth: '720px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Moderation Dashboard</h1>
        <Link href="/">Home</Link>
      </div>
      {error && <p style={{ color: 'crimson' }}>{error}</p>}
      {reports.length === 0 && !error && <p>No flagged reports.</p>}
      <div style={{ display: 'grid', gap: '1rem' }}>
        {reports.map((r) => (
          <article key={r.reportId} style={{ border: '1px solid #ddd', padding: '1rem', borderRadius: '8px' }}>
            <small>{r.authorHandle} ({r.pseudonymId}) · Status: {r.status}</small>
            <h3>{r.title}</h3>
            <p>{r.description}</p>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button type="button" onClick={() => takeAction(r.reportId, 'status_change', 'in_review')}>Mark In Review</button>
              <button type="button" onClick={() => takeAction(r.reportId, 'status_change', 'resolved')}>Mark Resolved</button>
              <button type="button" onClick={() => takeAction(r.reportId, 'dismiss')}>Dismiss Flag</button>
              <button type="button" onClick={() => takeAction(r.reportId, 'hide')}>Hide Report</button>
              <button type="button" onClick={() => takeAction(r.reportId, 'escalate')}>Escalate</button>
            </div>
          </article>
        ))}
      </div>

      <section style={{ marginTop: '2rem', paddingTop: '1rem', borderTop: '1px solid #ddd' }}>
        <h2>Flagged Replies ({replies.length})</h2>
        {replies.map((rep) => (
          <article key={rep.replyId} style={{ border: '1px solid #ddd', padding: '0.75rem', borderRadius: '8px', marginBottom: '0.5rem' }}>
            <small>{rep.authorHandle} · Report {rep.reportId}</small>
            <p style={{ margin: '0.4rem 0' }}>{rep.content}</p>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" onClick={() => takeItemAction('replies', rep.replyId, 'dismiss')}>Dismiss</button>
              <button type="button" onClick={() => takeItemAction('replies', rep.replyId, 'hide')}>Hide</button>
              <button type="button" onClick={() => takeItemAction('replies', rep.replyId, 'escalate')}>Escalate</button>
            </div>
          </article>
        ))}
      </section>

      <section style={{ marginTop: '2rem', paddingTop: '1rem', borderTop: '1px solid #ddd' }}>
        <h2>Flagged Notes ({notes.length})</h2>
        {notes.map((n) => (
          <article key={n.noteId} style={{ border: '1px solid #ddd', padding: '0.75rem', borderRadius: '8px', marginBottom: '0.5rem' }}>
            <small>{n.moduleCode} · {n.authorHandle}</small>
            <h3 style={{ margin: '0.4rem 0' }}>{n.title}</h3>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" onClick={() => takeItemAction('notes', n.noteId, 'dismiss')}>Dismiss</button>
              <button type="button" onClick={() => takeItemAction('notes', n.noteId, 'hide')}>Hide</button>
              <button type="button" onClick={() => takeItemAction('notes', n.noteId, 'escalate')}>Escalate</button>
            </div>
          </article>
        ))}
      </section>

      <section style={{ marginTop: '2rem', paddingTop: '1rem', borderTop: '1px solid #ddd' }}>
        <h2>Authorised Identity Reveal (Admin / Staff)</h2>
        {revealResult && <p style={{ color: 'green' }}>{revealResult}</p>}
        <form onSubmit={handleReveal} style={{ display: 'grid', gap: '0.5rem', maxWidth: '420px' }}>
          <input placeholder="Target Pseudonym ID" value={revealPseudonymId} onChange={(e) => setRevealPseudonymId(e.target.value)} required />
          <input placeholder="Second Approver Pseudonym ID" value={approverId} onChange={(e) => setApproverId(e.target.value)} required />
          <input placeholder="Legal / Safety Escalation Reason" value={revealReason} onChange={(e) => setRevealReason(e.target.value)} required />
          <button type="submit">Execute Audited Reveal</button>
        </form>
      </section>

      <section style={{ marginTop: '2rem', paddingTop: '1rem', borderTop: '1px solid #ddd' }}>
        <h2>Moderation Audit Log ({logs.length})</h2>
        {logs.map((l) => (
          <div key={l.logId} style={{ fontSize: '0.85rem', marginBottom: '0.4rem' }}>
            <strong>{l.actionType}</strong> · {l.reason} · <small>{l.createdAt}</small>
          </div>
        ))}
      </section>
    </main>
  );
}
