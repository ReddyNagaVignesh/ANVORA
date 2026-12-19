// Entry point for hosting the API as a Vercel serverless function.
// Locally and on other hosts, server.js starts the API instead.
import { connectDB } from '../config/db.js';
import { seedDestinations } from '../utils/seed.js';
import { createApp } from '../app.js';

const app = createApp();
let ready = null;

/** Connects, creates tables and seeds destinations once per warm instance. */
function prepare() {
  ready ??= (async () => {
    await connectDB();
    await seedDestinations();
  })().catch((err) => {
    ready = null;
    throw err;
  });
  return ready;
}

// The booking counter's routes need no database, so they answer without waiting for it to connect.
const NEEDS_NO_DATABASE = /^\/api\/journey\//;

export default async function handler(req, res) {
  if (NEEDS_NO_DATABASE.test(req.url || '')) return app(req, res);
  try {
    await prepare();
  } catch (err) {
    console.error('[startup]', err.message);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'The database is not reachable right now. Please try again shortly.' }));
    return;
  }
  return app(req, res);
}
