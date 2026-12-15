import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { seedDestinations } from './utils/seed.js';
import { aiStatus } from './services/ai/index.js';
import { createApp } from './app.js';

async function start() {
  await connectDB();
  await seedDestinations();

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`AI Travel Partner API running at http://localhost:${env.port}`);
    console.log(`AI: ${aiStatus().note}`);
  });

  const shutdown = async () => {
    server.close();
    await disconnectDB();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

/** Turns common setup mistakes into short, actionable messages instead of stack traces. */
function explainStartupError(err) {
  const msg = err?.message || String(err);
  const code = err?.code;
  if (msg.startsWith('DATABASE_URL is not set')) return msg;
  if (code === '28P01' || /password authentication failed/i.test(msg)) {
    return 'PostgreSQL rejected the username or password in DATABASE_URL.\n  Copy a fresh connection string from the Neon console (Connect button); if you reset the password, update .env.';
  }
  if (code === '3D000' || /database .* does not exist/i.test(msg)) {
    return `The database in DATABASE_URL does not exist (${msg}).\n  Check the database name at the end of the connection string (Neon's default is "neondb").`;
  }
  if (['ENOTFOUND', 'ECONNREFUSED', 'ETIMEDOUT', 'EAI_AGAIN'].includes(code) || /timeout|connect/i.test(msg)) {
    return `Could not reach PostgreSQL (${msg.split('\n')[0]}).\n  Check the host in DATABASE_URL and your internet connection. Neon may take a few seconds to wake an idle database; try again.`;
  }
  if (/Invalid URL|invalid connection|scheme/i.test(msg) || code === 'ERR_INVALID_URL') {
    return 'DATABASE_URL is not a valid connection string. It should start with postgresql://';
  }
  return null;
}

start().catch((err) => {
  const friendly = explainStartupError(err);
  if (friendly) console.error(`\n✖ Server not started. ${friendly}\n`);
  else console.error('Failed to start server:', err);
  process.exit(1);
});
