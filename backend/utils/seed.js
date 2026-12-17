import crypto from 'node:crypto';
import { destinationModel } from '../models/destinationModel.js';
import { destinations } from '../data/destinations.js';
import { getMeta, setMeta } from '../config/db.js';

/**
 * Inserts or updates the curated destinations so the table stays in sync with data/destinations.js.
 * The data's fingerprint is kept in app_meta, so a cold start with unchanged data skips the upserts.
 */
export async function seedDestinations({ quiet = false, force = false } = {}) {
  const hash = crypto.createHash('sha256').update(JSON.stringify(destinations)).digest('hex');
  if (!force && (await getMeta('destinations_hash')) === hash) {
    if (!quiet) console.log('Destinations already up to date.');
    return;
  }
  const { inserted, updated } = await destinationModel.upsertMany(destinations);
  await setMeta('destinations_hash', hash);
  if (!quiet) console.log(`Destinations seeded: ${inserted} new, ${updated} updated.`);
}
