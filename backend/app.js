import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { aiStatus } from './services/ai/index.js';
import authRoutes from './routes/authRoutes.js';
import destinationRoutes from './routes/destinationRoutes.js';
import tripRoutes from './routes/tripRoutes.js';
import mapRoutes from './routes/mapRoutes.js';
import guideRoutes from './routes/guideRoutes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  // Behind a host's proxy (Render and the like), use the visitor's real IP for rate limits.
  if (env.isProd) app.set('trust proxy', 1);

  app.use(helmet());
  app.use(cors({ origin: env.clientUrl.split(',').map((s) => s.trim()) }));
  app.use(express.json({ limit: '1mb' }));
  if (env.nodeEnv !== 'test') app.use(morgan('dev'));

  app.get('/api/health', (req, res) => res.json({ success: true, status: 'ok', ai: aiStatus() }));

  app.use('/api/auth', authRoutes);
  app.use('/api/destinations', destinationRoutes);
  app.use('/api/trips', tripRoutes);
  app.use('/api/map', mapRoutes);
  app.use('/api', guideRoutes);

  app.use('/api', notFound);
  app.use(errorHandler);
  return app;
}
