import { query, tbl } from '../../config/db.js';

// Generic user agent: public APIs ask clients to identify themselves, but never with personal details.
export const USER_AGENT = 'ANVORA/1.0 (travel planning app)';

/** fetch() with a timeout and the app's user agent. Throws on non-2xx. */
export async function fetchJson(url, { timeoutMs = 30_000, ...opts } = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json', ...(opts.headers || {}) },
    signal: AbortSignal.timeout(timeoutMs),
  });
  const host = new URL(url).hostname;
  if (!res.ok) throw new Error(`${host} answered ${res.status}`);
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    // Busy public servers often answer with an HTML or XML error page instead of JSON.
    throw new Error(`${host} sent a non-JSON answer (${text.slice(0, 80).replace(/\s+/g, ' ')})`);
  }
}

const inFlight = new Map();

/**
 * Returns cached data for `key` if younger than `maxAgeMs`, otherwise calls `load()` and stores the result.
 * If `load()` fails but an older copy exists, the older copy is returned (marked stale) instead of an error.
 * Concurrent requests for the same key share one load.
 */
export async function cached(key, maxAgeMs, load) {
  const { rows } = await query(`SELECT data, fetched_at FROM ${tbl('external_cache')} WHERE key = $1`, [key]);
  const hit = rows[0];
  if (hit && Date.now() - new Date(hit.fetched_at).getTime() < maxAgeMs) {
    return { data: hit.data, fetchedAt: hit.fetched_at, stale: false };
  }

  if (!inFlight.has(key)) {
    inFlight.set(
      key,
      (async () => {
        try {
          const data = await load();
          const { rows: saved } = await query(
            `INSERT INTO ${tbl('external_cache')} (key, data, fetched_at) VALUES ($1, $2, now())
             ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, fetched_at = now()
             RETURNING fetched_at`,
            [key, JSON.stringify(data)]
          );
          return { data, fetchedAt: saved[0].fetched_at, stale: false };
        } finally {
          inFlight.delete(key);
        }
      })()
    );
  }

  try {
    return await inFlight.get(key);
  } catch (err) {
    if (hit) return { data: hit.data, fetchedAt: hit.fetched_at, stale: true };
    throw err;
  }
}
