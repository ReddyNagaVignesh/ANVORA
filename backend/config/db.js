import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { env } from './env.js';

const { Pool, types } = pg;
const here = path.dirname(fileURLToPath(import.meta.url));

// Return DATE columns as 'YYYY-MM-DD' strings (no timezone shifts) and NUMERIC/BIGINT as numbers.
types.setTypeParser(1082, (v) => v);
types.setTypeParser(1700, (v) => (v === null ? null : Number.parseFloat(v)));
types.setTypeParser(20, (v) => (v === null ? null : Number.parseInt(v, 10)));

export const MISSING_URL_HELP = `DATABASE_URL is not set.
  1. Open your project at https://console.neon.tech
  2. Click Connect and copy the connection string (it starts with postgresql://).
  3. Paste it into backend/.env as DATABASE_URL=...`;

let pool = null;

/** Fully qualified, quoted table name in the configured schema, e.g. "public"."trips". */
export const tbl = (name) => `"${env.dbSchema}"."${name}"`;

export function query(text, params) {
  if (!pool) throw new Error('Database is not connected.');
  return pool.query(text, params);
}

/** Creates the schema and tables if they don't exist. Safe to run on every start. */
export async function migrate() {
  const sql = fs.readFileSync(path.join(here, '..', 'db', 'schema.sql'), 'utf8').replaceAll('{{schema}}', env.dbSchema);
  await query(sql);
}

/**
 * Neon's string uses sslmode=require. pg currently treats that as full certificate verification but
 * will weaken it in v9, so ask for verify-full explicitly. Neon's certificates are valid, so this is safe.
 */
const withVerifiedSsl = (url) => url.replace(/([?&]sslmode=)(require|prefer|verify-ca)\b/, '$1verify-full');

/**
 * Hosts like Supabase sign their certificates with their own CA, which Node does not trust by default.
 * Set DATABASE_SSL_CA to that CA certificate (the PEM text, or a path to the .crt file) and the
 * connection is encrypted and fully verified against it.
 */
function readCa(value) {
  if (!value) return '';
  if (value.includes('BEGIN CERTIFICATE')) return value.replaceAll('\\n', '\n');
  // A relative path is read from the backend folder, so it works whatever the working directory is.
  const file = path.isAbsolute(value) ? value : path.join(here, '..', value);
  const text = fs.readFileSync(file, 'utf8');
  return text.replaceAll('\\n', '\n');
}

function poolSettings(url) {
  const ca = readCa(env.databaseSslCa);
  if (!ca) return { connectionString: withVerifiedSsl(url) };
  // pg lets sslmode in the URL override the ssl option, so drop it and verify with the given CA.
  const u = new URL(url);
  u.searchParams.delete('sslmode');
  return { connectionString: u.toString(), ssl: { ca, rejectUnauthorized: true } };
}

export async function connectDB(url = env.databaseUrl) {
  if (!url) throw new Error(MISSING_URL_HELP);
  pool = new Pool({
    ...poolSettings(url),
    max: env.dbPoolMax,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 15_000,
  });
  pool.on('error', (err) => console.error('[db] idle client error:', err.message));

  const { rows } = await pool.query('SELECT current_database() AS db, version() AS version');
  await migrate();
  const host = new URL(url).hostname;
  console.log(`PostgreSQL connected: ${host} / ${rows[0].db} (schema "${env.dbSchema}")`);
}

export async function disconnectDB() {
  if (pool) await pool.end();
  pool = null;
}
