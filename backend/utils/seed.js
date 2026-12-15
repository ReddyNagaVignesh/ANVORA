import { destinationModel } from '../models/destinationModel.js';
import { destinations } from '../data/destinations.js';

/** Inserts or updates the curated destinations so the table stays in sync with data/destinations.js. */
export async function seedDestinations({ quiet = false } = {}) {
  const { inserted, updated } = await destinationModel.upsertMany(destinations);
  if (!quiet) console.log(`Destinations seeded: ${inserted} new, ${updated} updated.`);
}
