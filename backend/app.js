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
import journeyRoutes from './routes/journeyRoutes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

/**
 * The destination and map data is the same for everyone, so let the host's CDN keep a copy near the
 * visitor for 10 minutes (and serve the old copy while it refreshes). Sent without cookies or the
 * visitor's token, and open to any origin, so a cached copy never carries someone else's details.
 * A new deploy clears the CDN, so changed data shows straight away.
 */
const PUBLIC_GET = /^\/api\/(destinations(\/[a-z0-9-]+)?|map\/(config|places))\/?$/;
const isPublicGet = (req) =>
  (req.method === 'GET' || req.method === 'HEAD') && PUBLIC_GET.test(req.path) && !req.headers.authorization;

export function createApp() {
  const app = express();

  // Behind a host's proxy (Render and the like), use the visitor's real IP for rate limits.
  if (env.isProd) app.set('trust proxy', 1);

  app.use(helmet());
  const corsForApp = cors({ origin: env.clientUrl.split(',').map((s) => s.trim()) });
  app.use((req, res, next) => {
    if (!isPublicGet(req)) return corsForApp(req, res, next);
    res.set('Cache-Control', 'public, max-age=0, s-maxage=600, stale-while-revalidate=86400');
    res.set('Access-Control-Allow-Origin', '*');
    next();
  });
  app.use(express.json({ limit: '1mb' }));
  if (env.nodeEnv !== 'test') app.use(morgan('dev'));

  app.get('/api/health', (req, res) => res.json({ success: true, status: 'ok', ai: aiStatus() }));

  app.use('/api/auth', authRoutes);
  app.use('/api/destinations', destinationRoutes);
  app.use('/api/trips', tripRoutes);
  app.use('/api/map', mapRoutes);
  app.use('/api/journey', journeyRoutes);
  app.use('/api', guideRoutes);

  app.use('/api', notFound);
  app.use(errorHandler);
  return app;
}
