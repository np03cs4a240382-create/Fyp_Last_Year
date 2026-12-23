import Link from 'next/link';

export default function HomePage() {
  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '3rem', maxWidth: '640px', margin: '0 auto' }}>
      <h1>Chupchap</h1>
      <p>
        Cryptographically decoupled pseudonymous campus reporting and peer-reviewed notes platform
        for Herald College Kathmandu.
      </p>
      <nav style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
        <Link href="/auth">Login / Register</Link>
        <Link href="/reports">Reports</Link>
        <Link href="/notes">Notes</Link>
        <Link href="/moderation">Moderation</Link>
      </nav>
    </main>
  );
}
