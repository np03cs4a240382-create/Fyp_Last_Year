'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';

interface FlaggedReport {
  reportId: string;
  title: string;
  description: string;
  status: string;
  authorHandle: string;
}

export default function ModerationPage() {
  const [reports, setReports] = useState<FlaggedReport[]>([]);
  const [error, setError] = useState('');

  async function loadFlagged() {
    try {
      const data = await apiFetch('/api/moderation/flagged');
      setReports(data.reports ?? []);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    loadFlagged();
  }, []);

  async function takeAction(reportId: string, action: 'hide' | 'dismiss') {
    setError('');
    try {
      await apiFetch(`/api/moderation/reports/${reportId}`, {
        method: 'PATCH',
        body: JSON.stringify({ action, reason: `Moderator ${action} action` }),
      });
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
            <small>{r.authorHandle} · {r.status}</small>
            <h3>{r.title}</h3>
            <p>{r.description}</p>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" onClick={() => takeAction(r.reportId, 'dismiss')}>Dismiss Flag</button>
              <button type="button" onClick={() => takeAction(r.reportId, 'hide')}>Hide Report</button>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
