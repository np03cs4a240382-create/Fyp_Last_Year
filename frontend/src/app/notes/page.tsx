'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';

interface NoteSummary {
  noteId: string;
  title: string;
  moduleCode: string;
  currentVersion: number;
  authorHandle: string;
  content: string;
  openCorrectionCount: number;
  reviewCount: number;
  isReviewed: boolean;
  isFlagged: boolean;
}

interface NoteVersion {
  versionId: string;
  versionNumber: number;
  content: string;
  createdAt: string;
}

interface NoteCorrection {
  correctionId: string;
  versionNumber: number;
  anchorText: string;
  suggestion: string;
  reason: string;
  status: 'open' | 'accepted' | 'rejected';
  authorHandle: string;
}

interface NoteDetail extends NoteSummary {
  versions: NoteVersion[];
  corrections: NoteCorrection[];
}

export default function NotesPage() {
  const [notes, setNotes] = useState<NoteSummary[]>([]);
  const [selected, setSelected] = useState<NoteDetail | null>(null);
  const [title, setTitle] = useState('');
  const [moduleCode, setModuleCode] = useState('6CS007');
  const [content, setContent] = useState('');
  const [anchorText, setAnchorText] = useState('');
  const [suggestion, setSuggestion] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  async function loadNotes() {
    try {
      const data = await apiFetch('/api/notes');
      setNotes(data);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function openNote(noteId: string) {
    setError('');
    try {
      const data = await apiFetch(`/api/notes/${noteId}`);
      setSelected(data);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    loadNotes();
  }, []);

  async function handleCreateNote(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/api/notes', {
        method: 'POST',
        body: JSON.stringify({ title, moduleCode, content }),
      });
      setTitle('');
      setContent('');
      await loadNotes();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleAddCorrection(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setError('');
    const currentContent = selected.versions[0]?.content ?? '';
    const startOffset = currentContent.indexOf(anchorText);
    if (startOffset === -1) {
      setError('Anchor text not found in current version');
      return;
    }
    try {
      await apiFetch(`/api/notes/${selected.noteId}/corrections`, {
        method: 'POST',
        body: JSON.stringify({
          anchorText,
          startOffset,
          endOffset: startOffset + anchorText.length,
          suggestion,
          reason,
        }),
      });
      setAnchorText('');
      setSuggestion('');
      setReason('');
      await openNote(selected.noteId);
      await loadNotes();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleResolve(correctionId: 'accepted' | 'rejected', id: string) {
    if (!selected) return;
    setError('');
    try {
      await apiFetch(`/api/notes/${selected.noteId}/corrections/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ decision: correctionId }),
      });
      await openNote(selected.noteId);
      await loadNotes();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleReview(noteId: string) {
    setError('');
    try {
      await apiFetch(`/api/notes/${noteId}/review`, { method: 'POST' });
      await openNote(noteId);
      await loadNotes();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem', maxWidth: '820px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Peer-Reviewed Notes</h1>
        <Link href="/">Home</Link>
      </div>

      {error && <p style={{ color: 'crimson' }}>{error}</p>}

      <form onSubmit={handleCreateNote} style={{ display: 'grid', gap: '0.75rem', marginBottom: '2rem' }}>
        <input placeholder="Note title" value={title} onChange={(e) => setTitle(e.target.value)} required />
        <input placeholder="Module code (e.g. 6CS007)" value={moduleCode} onChange={(e) => setModuleCode(e.target.value)} required />
        <textarea placeholder="Paste or write markdown notes..." rows={4} value={content} onChange={(e) => setContent(e.target.value)} required />
        <button type="submit">Upload Note</button>
      </form>

      <div style={{ display: 'grid', gap: '1rem' }}>
        {notes.map((n) => (
          <article key={n.noteId} style={{ border: '1px solid #ddd', padding: '1rem', borderRadius: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#666' }}>
              <span>{n.moduleCode} · {n.authorHandle} · v{n.currentVersion}</span>
              <span>
                {n.isReviewed ? 'Reviewed' : `${n.reviewCount}/3 reviews`} · {n.openCorrectionCount} open corrections
              </span>
            </div>
            <h3 style={{ margin: '0.5rem 0' }}>{n.title}</h3>
            <button type="button" onClick={() => openNote(n.noteId)}>Open Note &amp; Corrections</button>
          </article>
        ))}
      </div>

      {selected && (
        <section style={{ marginTop: '2rem', padding: '1rem', border: '1px solid #ccc', borderRadius: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2>{selected.title} (v{selected.currentVersion})</h2>
            <button type="button" onClick={() => handleReview(selected.noteId)}>Mark Reviewed ({selected.reviewCount}/3)</button>
          </div>

          <pre style={{ background: '#f7f7f7', padding: '1rem', whiteSpace: 'pre-wrap' }}>
            {selected.versions[0]?.content}
          </pre>

          <h3>Suggest Inline Correction</h3>
          <form onSubmit={handleAddCorrection} style={{ display: 'grid', gap: '0.5rem', marginBottom: '1.5rem' }}>
            <input placeholder="Exact text to replace" value={anchorText} onChange={(e) => setAnchorText(e.target.value)} required />
            <input placeholder="Suggested replacement" value={suggestion} onChange={(e) => setSuggestion(e.target.value)} required />
            <input placeholder="Reason for correction" value={reason} onChange={(e) => setReason(e.target.value)} required />
            <button type="submit">Submit Correction</button>
          </form>

          <h3>Corrections ({selected.corrections.length})</h3>
          {selected.corrections.map((c) => (
            <div key={c.correctionId} style={{ borderTop: '1px solid #eee', padding: '0.5rem 0' }}>
              <div>
                <strong>{c.authorHandle}</strong> ({c.status}) — replace &quot;{c.anchorText}&quot; with &quot;{c.suggestion}&quot;
              </div>
              <small>{c.reason}</small>
              {c.status === 'open' && (
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem' }}>
                  <button type="button" onClick={() => handleResolve('accepted', c.correctionId)}>Accept (New Version)</button>
                  <button type="button" onClick={() => handleResolve('rejected', c.correctionId)}>Reject</button>
                </div>
              )}
            </div>
          ))}

          <h3>Version History ({selected.versions.length})</h3>
          {selected.versions.map((v) => (
            <details key={v.versionId} style={{ marginBottom: '0.5rem' }}>
              <summary>Version {v.versionNumber} ({v.createdAt})</summary>
              <pre style={{ background: '#fafafa', padding: '0.5rem', whiteSpace: 'pre-wrap' }}>{v.content}</pre>
            </details>
          ))}
        </section>
      )}
    </main>
  );
}
