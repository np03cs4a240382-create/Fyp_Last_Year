'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, setSession } from '@/lib/api';

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register' | 'verify'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [pseudonymType, setPseudonymType] = useState<'persistent' | 'throwaway'>('persistent');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setMessage(`Registered! Dev OTP: ${res.devOtpCode ?? 'check email'}`);
      setMode('verify');
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/api/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email, code: otp }),
      });
      setMessage('Email verified! You can now log in.');
      setMode('login');
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, pseudonymType }),
      });
      setSession(res.token, res.pseudonym);
      router.push('/reports');
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem', maxWidth: '460px', margin: '0 auto' }}>
      <h1>Chupchap — Identity &amp; Access</h1>
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
        <button type="button" onClick={() => setMode('login')}>Login</button>
        <button type="button" onClick={() => setMode('register')}>Register</button>
        <button type="button" onClick={() => setMode('verify')}>Verify OTP</button>
      </div>

      {error && <p style={{ color: 'crimson' }}>{error}</p>}
      {message && <p style={{ color: 'green' }}>{message}</p>}

      {mode === 'register' && (
        <form onSubmit={handleRegister} style={{ display: 'grid', gap: '0.75rem' }}>
          <input type="email" placeholder="student@heraldcollege.edu.np" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button type="submit">Register</button>
        </form>
      )}

      {mode === 'verify' && (
        <form onSubmit={handleVerify} style={{ display: 'grid', gap: '0.75rem' }}>
          <input type="email" placeholder="student@heraldcollege.edu.np" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input type="text" placeholder="6-digit OTP" value={otp} onChange={(e) => setOtp(e.target.value)} required />
          <button type="submit">Verify Email</button>
        </form>
      )}

      {mode === 'login' && (
        <form onSubmit={handleLogin} style={{ display: 'grid', gap: '0.75rem' }}>
          <input type="email" placeholder="student@heraldcollege.edu.np" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <label>
            Pseudonym Mode:{' '}
            <select value={pseudonymType} onChange={(e) => setPseudonymType(e.target.value as 'persistent' | 'throwaway')}>
              <option value="persistent">Persistent (same handle)</option>
              <option value="throwaway">Throwaway (session-bound)</option>
            </select>
          </label>
          <button type="submit">Sign In Pseudonymously</button>
        </form>
      )}
    </main>
  );
}
