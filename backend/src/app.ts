import express from 'express';
import cors from 'cors';
import { loadConfig } from './config.js';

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

  return app;
}
