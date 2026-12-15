// Real places near a destination from OpenStreetMap, via the Overpass API (free, no key).
// Data © OpenStreetMap contributors, ODbL. Results are cached for a week per destination and kind.
import { fetchJson, cached } from './cache.js';
import { ApiError } from '../../utils/ApiError.js';

// Public Overpass servers. They are asked at the same time and the first good answer wins, because any
// one of them can be busy, rate-limited or slow at a given moment.
const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];
// Must stay well under the hosting platform's time limit for one request.
const ENDPOINT_TIMEOUT_MS = 20_000;
const WEEK = 7 * 24 * 3600 * 1000;

/** What each kind looks for, and how far from the destination centre (metres). */
export const KINDS = {
  hotels: {
    radius: 6000,
    limit: 60,
    filters: ['["tourism"~"^(hotel|guest_house|hostel|motel|apartment|resort)$"]["name"]'],
  },
  food: {
    radius: 4000,
    limit: 80,
    filters: ['["amenity"~"^(restaurant|cafe|fast_food|food_court|ice_cream)$"]["name"]'],
  },
  gems: {
    // Kept to 20 km, without city parks or small memorials: a wider search is too slow for the public servers.
    radius: 20000,
    limit: 60,
    // This search covers a wide area, so servers need longer to answer it.
    timeoutMs: 42_000,
    filters: [
      '["tourism"~"^(viewpoint|attraction|picnic_site)$"]["name"]',
      '["natural"~"^(waterfall|peak|beach|cave_entrance|spring|hot_spring)$"]["name"]',
      '["historic"~"^(ruins|archaeological_site|fort|castle|monument|city_gate)$"]["name"]',
      '["leisure"~"^(nature_reserve|garden)$"]["name"]',
      '["water"="lake"]["name"]',
    ],
  },
  safety: {
    radius: 8000,
    limit: 60,
    filters: ['["amenity"~"^(hospital|clinic|police|pharmacy|fire_station)$"]["name"]'],
  },
};

const R = 6371;
export function distanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const a =
    Math.sin(toRad(lat2 - lat1) / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(toRad(lng2 - lng1) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export function buildQuery(kind, lat, lng) {
  const { radius, filters, timeoutMs = ENDPOINT_TIMEOUT_MS } = KINDS[kind];
  const parts = filters.map((f) => `nwr${f}(around:${radius},${lat},${lng});`).join('');
  return `[out:json][timeout:${Math.floor(timeoutMs / 1000)}];(${parts});out center tags 400;`;
}

const pick = (t, ...keys) => keys.map((k) => t[k]).find(Boolean) || null;

/** The single most useful label for a place, from its tags. */
function typeOf(t) {
  const raw = t.tourism || t.amenity || t.natural || t.historic || t.leisure || (t.water && 'lake') || 'place';
  return raw.replace(/_/g, ' ');
}

function address(t) {
  const street = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ');
  const parts = [t['addr:full'] || street, t['addr:suburb'] || t['addr:neighbourhood'], t['addr:city']].filter(Boolean);
  return parts.length ? [...new Set(parts)].join(', ') : null;
}

/** Turns raw Overpass elements into clean, de-duplicated places sorted by distance. */
export function normalizeElements(elements, { lat, lng, limit = 60 }) {
  const seen = new Set();
  const places = [];
  for (const el of elements || []) {
    const t = el.tags || {};
    const pLat = el.lat ?? el.center?.lat;
    const pLng = el.lon ?? el.center?.lon;
    if (!t.name || pLat == null || pLng == null) continue;
    const name = (t['name:en'] || t.name).trim();
    const dedupe = `${name.toLowerCase()}|${typeOf(t)}`;
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);

    places.push({
      id: `${el.type}/${el.id}`,
      name,
      localName: t['name:en'] && t.name !== t['name:en'] ? t.name : null,
      type: typeOf(t),
      lat: pLat,
      lng: pLng,
      distanceKm: Math.round(distanceKm(lat, lng, pLat, pLng) * 10) / 10,
      address: address(t),
      phone: pick(t, 'phone', 'contact:phone', 'contact:mobile'),
      website: pick(t, 'website', 'contact:website', 'url'),
      openingHours: t.opening_hours || null,
      cuisine: t.cuisine ? t.cuisine.split(';').map((c) => c.replace(/_/g, ' ').trim()) : [],
      diet: Object.keys(t)
        .filter((k) => k.startsWith('diet:') && ['yes', 'only'].includes(t[k]))
        .map((k) => k.slice(5)),
      stars: t.stars ? Number.parseFloat(t.stars) || null : null,
      rooms: t.rooms ? Number.parseInt(t.rooms, 10) || null : null,
      emergency: t.emergency === 'yes',
      wheelchair: t.wheelchair || null,
      description: t.description || null,
      famous: Boolean(t.wikipedia || t.wikidata),
      osmUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
    });
  }
  places.sort((a, b) => a.distanceKm - b.distanceKm);
  return places.slice(0, limit);
}

async function askOne(url, q, timeoutMs = ENDPOINT_TIMEOUT_MS) {
  const data = await fetchJson(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ data: q }).toString(),
    timeoutMs,
  });
  // Overpass reports a busy or timed-out query inside a 200 answer, in "remark".
  if (!Array.isArray(data?.elements)) throw new Error(`${new URL(url).hostname}: unexpected answer`);
  if (data.elements.length === 0 && /runtime error|timed out|rate_limited|out of memory/i.test(data.remark || '')) {
    throw new Error(`${new URL(url).hostname}: ${data.remark}`);
  }
  return data.elements;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Asks every server at once and keeps the first good answer. Public servers often turn a request away
 * for a few seconds when they are busy (429, 504, "try again"), so if every server says no quickly,
 * it waits a moment and asks again, until about 45 seconds have gone by.
 */
async function runOverpass(q, maxTimeoutMs = ENDPOINT_TIMEOUT_MS) {
  const deadline = Date.now() + 48_000;
  const reasons = [];
  for (let round = 0; ; round++) {
    const left = deadline - Date.now();
    if (left < 4_000) break;
    try {
      return await Promise.any(ENDPOINTS.map((url) => askOne(url, q, Math.min(maxTimeoutMs, left))));
    } catch (err) {
      reasons.push(...(err.errors || [err]).map((e) => e.message));
    }
    const wait = Math.min(2_000 * (round + 1), 6_000);
    if (Date.now() + wait + 4_000 > deadline) break;
    await sleep(wait);
  }
  throw new Error([...new Set(reasons)].join('; '));
}

/** Real places of one kind around a destination. Cached for a week. */
export async function nearbyPlaces(destination, kind) {
  if (!KINDS[kind]) throw ApiError.badRequest('Unknown place type.');
  const { lat, lng } = destination.coordinates;
  try {
    const result = await cached(`osm:${kind}:${destination.slug}`, WEEK, async () => {
      const elements = await runOverpass(buildQuery(kind, lat, lng), KINDS[kind].timeoutMs);
      return normalizeElements(elements, { lat, lng, limit: KINDS[kind].limit });
    });
    return { places: result.data, fetchedAt: result.fetchedAt, stale: result.stale, radiusKm: KINDS[kind].radius / 1000 };
  } catch (err) {
    console.warn(`[osm] ${kind} for ${destination.slug} failed:`, err.message);
    throw new ApiError(503, 'OpenStreetMap is not responding right now. Please try again in a minute.');
  }
}
