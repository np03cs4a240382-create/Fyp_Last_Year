import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { resetDb } from '../store/memory.js';

describe('Notes module: upload, inline corrections, versioning, and reviews', () => {
  const app = createApp();

  beforeEach(() => {
    resetDb();
  });

  async function registerAndLogin(email: string) {
    const reg = await request(app).post('/api/auth/register').send({ email, password: 'Password123!' });
    await request(app).post('/api/auth/verify-otp').send({ email, code: reg.body.devOtpCode });
    const login = await request(app).post('/api/auth/login').send({ email, password: 'Password123!' });
    return login.body.token as string;
  }

  it('creates a note, accepts an inline correction into version 2, and tracks 3-reviewer threshold', async () => {
    const authorToken = await registerAndLogin('author@heraldcollege.edu.np');
    const r1 = await registerAndLogin('r1@heraldcollege.edu.np');
    const r2 = await registerAndLogin('r2@heraldcollege.edu.np');
    const r3 = await registerAndLogin('r3@heraldcollege.edu.np');

    const content = 'HMAC uses a secret key and MD5 is recommended.';
    const createRes = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${authorToken}`)
      .send({
        title: 'Week 4 Cryptography Notes',
        moduleCode: '6CS007',
        content,
      });
    expect(createRes.status).toBe(201);
    const noteId = createRes.body.noteId;

    const startOffset = content.indexOf('MD5');
    const corrRes = await request(app)
      .post(`/api/notes/${noteId}/corrections`)
      .set('Authorization', `Bearer ${r1}`)
      .send({
        anchorText: 'MD5',
        startOffset,
        endOffset: startOffset + 'MD5'.length,
        suggestion: 'SHA-256',
        reason: 'MD5 is broken; use SHA-256',
      });
    expect(corrRes.status).toBe(201);

    const acceptRes = await request(app)
      .patch(`/api/notes/${noteId}/corrections/${corrRes.body.correctionId}`)
      .set('Authorization', `Bearer ${authorToken}`)
      .send({ decision: 'accepted' });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.currentVersion).toBe(2);
    expect(acceptRes.body.newVersion.content).toContain('SHA-256');

    const detail = await request(app)
      .get(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${r1}`);
    expect(detail.body.versions.length).toBe(2);

    const replyRes = await request(app)
      .post(`/api/notes/${noteId}/corrections/${corrRes.body.correctionId}/replies`)
      .set('Authorization', `Bearer ${r2}`)
      .send({ content: 'Good catch, SHA-256 is much safer.' });
    expect(replyRes.status).toBe(201);

    const flagRes = await request(app)
      .post(`/api/notes/${noteId}/flag`)
      .set('Authorization', `Bearer ${r2}`);
    expect(flagRes.status).toBe(200);
    expect(flagRes.body.flagged).toBe(true);

    await request(app).post(`/api/notes/${noteId}/review`).set('Authorization', `Bearer ${r1}`);
    await request(app).post(`/api/notes/${noteId}/review`).set('Authorization', `Bearer ${r2}`);
    const third = await request(app).post(`/api/notes/${noteId}/review`).set('Authorization', `Bearer ${r3}`);
    expect(third.body.reviewCount).toBe(3);
    expect(third.body.isReviewed).toBe(true);
  });
});
