import express from 'express';
import cors from 'cors';
import { loadConfig } from './config.js';
import { authRouter } from './auth/routes.js';
import { reportsRouter } from './reports/routes.js';
import { moderationRouter } from './moderation/routes.js';
import { notesRouter } from './notes/routes.js';

export function createApp() {
  const config = loadConfig();
  const app = express();

  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'chupchap-backend',
      env: config.nodeEnv,
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/reports', reportsRouter);
  app.use('/api/moderation', moderationRouter);
  app.use('/api/notes', notesRouter);

  return app;
}
