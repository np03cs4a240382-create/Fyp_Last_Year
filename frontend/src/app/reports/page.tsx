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

export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('facilities');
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
            <p style={{ margin: 0 }}>{r.description}</p>
          </article>
        ))}
      </div>
    </main>
  );
}
