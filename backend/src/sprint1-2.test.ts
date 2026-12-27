import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';
import { db, resetDb } from './store/memory.js';

describe('Identity, reporting, and moderation flows', () => {
  const app = createApp();

  beforeEach(() => {
    resetDb();
  });

  async function registerAndLogin(email: string, role: 'student' | 'moderator' | 'admin' = 'student', pseudonymType: 'persistent' | 'throwaway' = 'persistent') {
    const reg = await request(app).post('/api/auth/register').send({ email, password: 'Password123!' });
    expect(reg.status).toBe(201);
    const otp = reg.body.devOtpCode;

    // Assign elevated roles in the store directly (public registration only creates students)
    if (role !== 'student') {
      const user = Array.from(db.users.values()).find((u) => u.email === email.toLowerCase());
      if (user) user.role = role;
    }

    const ver = await request(app).post('/api/auth/verify-otp').send({ email, code: otp });
    expect(ver.status).toBe(200);

    const login = await request(app).post('/api/auth/login').send({ email, password: 'Password123!', pseudonymType });
    expect(login.status).toBe(200);
    expect(login.body.refreshToken).toBeTruthy();
    return login.body as {
      token: string;
      refreshToken: string;
      pseudonym: { pseudonymId: string; handle: string; type: string; role: string };
    };
  }

  it('prevents self-registering as admin and rejects throwaway token after logout', async () => {
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ email: 'sneaky@heraldcollege.edu.np', password: 'Password123!', role: 'admin' });
    expect(reg.status).toBe(201);
    const user = Array.from(db.users.values()).find((u) => u.email === 'sneaky@heraldcollege.edu.np')!;
    expect(user.role).toBe('student');

    await request(app).post('/api/auth/verify-otp').send({ email: 'sneaky@heraldcollege.edu.np', code: reg.body.devOtpCode });
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'sneaky@heraldcollege.edu.np', password: 'Password123!', pseudonymType: 'throwaway' });
    const { token, refreshToken, pseudonym } = login.body;

    const out = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`)
      .send({ refreshToken });
    expect(out.status).toBe(200);
    expect(db.pseudonyms.get(pseudonym.pseudonymId)?.isActive).toBe(false);

    const afterLogout = await request(app).get('/api/reports').set('Authorization', `Bearer ${token}`);
    expect(afterLogout.status).toBe(401);
  });

  it('refreshes short-lived JWT access tokens and rejects invalid refresh tokens', async () => {
    const s = await registerAndLogin('np03cs4a240010@heraldcollege.edu.np');
    const refreshed = await request(app).post('/api/auth/refresh').send({ refreshToken: s.refreshToken });
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.token).toBeTruthy();

    const bad = await request(app).post('/api/auth/refresh').send({ refreshToken: s.token });
    expect(bad.status).toBe(401);
  });

  it('enforces DB-only identity decoupling and supports throwaway + persistent pseudonyms', async () => {
    const s1 = await registerAndLogin('np03cs4a240001@heraldcollege.edu.np', 'student', 'persistent');
    const s2 = await registerAndLogin('np03cs4a240002@heraldcollege.edu.np', 'student', 'throwaway');

    const reportRes = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${s1.token}`)
      .send({ title: 'Broken projector', description: 'LT-02 projector flickers', category: 'facilities' });
    expect(reportRes.status).toBe(201);

    // DB-only inspection of reports and pseudonyms must not expose userId or email
    const storedReport = db.reports.get(reportRes.body.reportId)!;
    expect(JSON.stringify(storedReport)).not.toContain('np03cs4a240001');
    const storedPseudo = db.pseudonyms.get(s2.pseudonym.pseudonymId)!;
    expect(storedPseudo.identityHash).toBeNull();
    expect(storedPseudo.sealedUserRef).toContain(':');
  });

  it('supports threaded replies, flagging, moderation logging, and two-person reveal', async () => {
    const student = await registerAndLogin('np03cs4a240003@heraldcollege.edu.np', 'student');
    const mod = await registerAndLogin('mod@heraldcollege.edu.np', 'moderator');
    const admin = await registerAndLogin('admin@heraldcollege.edu.np', 'admin');

    const rep = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${student.token}`)
      .send({ title: 'Unfair rubric', description: 'Marking criteria unclear', category: 'assessment' });
    const reportId = rep.body.reportId;

    const reply = await request(app)
      .post(`/api/reports/${reportId}/replies`)
      .set('Authorization', `Bearer ${student.token}`)
      .send({ content: 'I experienced the same issue.' });
    expect(reply.status).toBe(201);

    const flag = await request(app)
      .post(`/api/reports/${reportId}/flag`)
      .set('Authorization', `Bearer ${student.token}`)
      .send({ reason: 'Needs review' });
    expect(flag.status).toBe(201);

    // Student cannot access moderation
    const forbidden = await request(app)
      .get('/api/moderation/flagged')
      .set('Authorization', `Bearer ${student.token}`);
    expect(forbidden.status).toBe(403);

    // Moderator updates status -> creates MODERATION_LOG
    const modAction = await request(app)
      .patch(`/api/moderation/reports/${reportId}`)
      .set('Authorization', `Bearer ${mod.token}`)
      .send({ action: 'status_change', status: 'in_review', reason: 'Forwarded to academic team' });
    expect(modAction.status).toBe(200);
    expect(db.moderationLogs.length).toBe(1);

    // Two-person reveal requires distinct approver
    const reveal = await request(app)
      .post('/api/moderation/reveal')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        pseudonymId: student.pseudonym.pseudonymId,
        approverPseudonymId: mod.pseudonym.pseudonymId,
        reason: 'Serious safety escalation',
      });
    expect(reveal.status).toBe(200);
    expect(reveal.body.email).toBe('np03cs4a240003@heraldcollege.edu.np');
    expect(db.moderationLogs.length).toBe(2);
  });
});
