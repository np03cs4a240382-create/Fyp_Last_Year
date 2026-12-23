'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';

interface Report {
  reportId: string;
  title: string;
  description: string;
  category: string;
  status: string;
  authorHandle: string;
  replyCount: number;
  createdAt: string;
}

interface Reply {
  replyId: string;
  content: string;
  authorHandle: string;
  createdAt: string;
}

export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('facilities');
  const [openThreadId, setOpenThreadId] = useState<string | null>(null);
  const [replies, setReplies] = useState<Record<string, Reply[]>>({});
  const [replyText, setReplyText] = useState('');
  const [flagReason, setFlagReason] = useState('');
  const [flagTargetId, setFlagTargetId] = useState<string | null>(null);
  const [error, setError] = useState('');

  async function loadReports() {
    try {
      const data = await apiFetch('/api/reports');
      setReports(data);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/api/reports', {
        method: 'POST',
        body: JSON.stringify({ title, description, category }),
      });
      setTitle('');
      setDescription('');
      await loadReports();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function toggleThread(reportId: string) {
    if (openThreadId === reportId) {
      setOpenThreadId(null);
      return;
    }
    setOpenThreadId(reportId);
    try {
      const data = await apiFetch(`/api/reports/${reportId}/replies`);
      setReplies((prev) => ({ ...prev, [reportId]: data }));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function submitReply(reportId: string) {
    if (!replyText.trim()) return;
    setError('');
    try {
      await apiFetch(`/api/reports/${reportId}/replies`, {
        method: 'POST',
        body: JSON.stringify({ content: replyText }),
      });
      setReplyText('');
      const data = await apiFetch(`/api/reports/${reportId}/replies`);
      setReplies((prev) => ({ ...prev, [reportId]: data }));
      await loadReports();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function submitFlag(reportId: string) {
    if (!flagReason.trim()) return;
    setError('');
    try {
      await apiFetch(`/api/reports/${reportId}/flag`, {
        method: 'POST',
        body: JSON.stringify({ reason: flagReason }),
      });
      setFlagReason('');
      setFlagTargetId(null);
      await loadReports();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem', maxWidth: '720px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Pseudonymous Reports</h1>
        <Link href="/">Home</Link>
      </div>

      {error && <p style={{ color: 'crimson' }}>{error}</p>}

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.75rem', marginBottom: '2rem' }}>
        <input placeholder="Report title" value={title} onChange={(e) => setTitle(e.target.value)} required />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="facilities">Facilities</option>
          <option value="assessment">Assessment</option>
          <option value="harassment">Harassment</option>
          <option value="teacher_feedback">Teacher Feedback</option>
          <option value="other">Other</option>
        </select>
        <textarea placeholder="Describe the issue..." rows={3} value={description} onChange={(e) => setDescription(e.target.value)} required />
        <button type="submit">Submit Pseudonymous Report</button>
      </form>

      <div style={{ display: 'grid', gap: '1rem' }}>
        {reports.map((r) => (
          <article key={r.reportId} style={{ border: '1px solid #ddd', padding: '1rem', borderRadius: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#666' }}>
              <span>{r.authorHandle} · {r.category}</span>
              <span>Status: <strong>{r.status}</strong></span>
            </div>
            <h3 style={{ margin: '0.5rem 0' }}>{r.title}</h3>
            <p style={{ margin: '0 0 0.75rem 0' }}>{r.description}</p>
            <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.85rem' }}>
              <button type="button" onClick={() => toggleThread(r.reportId)}>
                {openThreadId === r.reportId ? 'Hide Replies' : `Replies (${r.replyCount})`}
              </button>
              <button type="button" onClick={() => setFlagTargetId(flagTargetId === r.reportId ? null : r.reportId)}>
                Flag Abuse
              </button>
            </div>

            {flagTargetId === r.reportId && (
              <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem' }}>
                <input
                  placeholder="Reason for flagging..."
                  value={flagReason}
                  onChange={(e) => setFlagReason(e.target.value)}
                  style={{ flex: 1 }}
                />
                <button type="button" onClick={() => submitFlag(r.reportId)}>Submit Flag</button>
              </div>
            )}

            {openThreadId === r.reportId && (
              <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid #eee' }}>
                {(replies[r.reportId] ?? []).map((rep) => (
                  <div key={rep.replyId} style={{ marginBottom: '0.5rem', fontSize: '0.9rem' }}>
                    <strong>{rep.authorHandle}:</strong> {rep.content}
                  </div>
                ))}
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                  <input
                    placeholder="Write a pseudonymous reply..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    style={{ flex: 1 }}
                  />
                  <button type="button" onClick={() => submitReply(r.reportId)}>Reply</button>
                </div>
              </div>
            )}
          </article>
        ))}
      </div>
    </main>
  );
}
