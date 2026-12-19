// Tests for the guide sections: budget, assistant, hotels/food/gems/safety parsing, weather codes,
// phrases, safety, contact and itinerary editing. External services (OpenStreetMap, Open-Meteo) are
// not called here; their parsing is tested with sample responses instead.
import 'dotenv/config';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

// Must be set BEFORE any app module loads: config/env.js reads DB_SCHEMA once, at import time.
// So app modules are imported dynamically below, never with static imports in this file.
process.env.NODE_ENV = 'test';
process.env.AI_PROVIDER = 'demo';
process.env.DB_SCHEMA = 'atp_test_guides';

const { normalizeElements, buildQuery, distanceKm } = await import('../services/external/osm.js');
const { describeCode } = await import('../services/external/weather.js');
const { answerFromData, findDestination, findMonth } = await import('../services/assistant.js');
const { destinations } = await import('../data/destinations.js');
const { LANGUAGES, PHRASE_KEYS, CATEGORIES, STARTER_KEYS, DESTINATION_LANGUAGES } = await import('../data/phrases.js');
const { HELPLINES } = await import('../data/safety.js');
const { env: loadedEnv } = await import('../config/env.js');
if (loadedEnv.dbSchema !== 'atp_test_guides') throw new Error(`Refusing to run: tests would use schema "${loadedEnv.dbSchema}".`);
const skip = process.env.DATABASE_URL ? false : 'DATABASE_URL not set in backend/.env';
const t = (name, fn) => test(name, { skip }, fn);

let db, server, base;
const api = async (path, { method = 'GET', body, token } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
};

// Dataset shaped like the API's destination objects.
const DESTS = destinations.map((d) => ({ ...d }));

// ---------- Pure logic (no database) ----------

test('OSM parser keeps named places, de-duplicates, sorts by distance and reads useful tags', () => {
  const elements = [
    { type: 'node', id: 1, lat: 26.93, lon: 75.83, tags: { name: 'Far Hotel', tourism: 'hotel', stars: '3', phone: '+91 141 000' } },
    { type: 'way', id: 2, center: { lat: 26.921, lon: 75.831 }, tags: { name: 'Near Cafe', amenity: 'cafe', cuisine: 'indian;coffee_shop', 'diet:vegetarian': 'yes' } },
    { type: 'node', id: 3, lat: 26.92, lon: 75.83, tags: { amenity: 'cafe' } }, // no name: dropped
    { type: 'node', id: 4, lat: 26.95, lon: 75.85, tags: { name: 'Far Hotel', tourism: 'hotel' } }, // duplicate: dropped
    { type: 'node', id: 5, lat: 26.94, lon: 75.84, tags: { name: 'Old Fort', historic: 'fort', wikidata: 'Q1' } },
  ];
  const places = normalizeElements(elements, { lat: 26.92, lng: 75.83 });
  assert.deepEqual(places.map((p) => p.name), ['Near Cafe', 'Far Hotel', 'Old Fort']);
  assert.deepEqual(places[0].cuisine, ['indian', 'coffee shop']);
  assert.deepEqual(places[0].diet, ['vegetarian']);
  assert.equal(places[1].stars, 3);
  assert.equal(places[1].phone, '+91 141 000');
  assert.equal(places[2].famous, true);
  assert.equal(places[0].osmUrl, 'https://www.openstreetmap.org/way/2');
});

test('Overpass queries include every filter and the radius', () => {
  const q = buildQuery('gems', 15.33, 76.46);
  assert.match(q, /around:20000,15.33,76.46/);
  assert.match(q, /waterfall/);
  assert.match(q, /ruins/);
  assert.ok(Math.abs(distanceKm(28.61, 77.21, 27.18, 78.01) - 178) < 5, 'Delhi to Agra is about 178 km');
});

test('weather codes are described in words', () => {
  assert.equal(describeCode(0), 'Clear sky');
  assert.equal(describeCode(95), 'Thunderstorm');
  assert.equal(describeCode(1234), 'Unknown');
});

test('assistant finds destinations by name or alias, without false matches', () => {
  assert.equal(findDestination('Is Banaras crowded?', DESTS)?.slug, 'varanasi');
  assert.equal(findDestination('trip to pondicherry', DESTS)?.slug, 'puducherry');
  assert.equal(findDestination('my goal is to relax', DESTS), null);
  assert.equal(findMonth('going in march'), 3);
  assert.equal(findMonth('nothing here'), null);
});

test('assistant answers only from the guide data', () => {
  const food = answerFromData('What should I eat in Amritsar?', DESTS, null);
  const amritsar = DESTS.find((d) => d.slug === 'amritsar');
  assert.equal(food.destination, 'amritsar');
  for (const dish of amritsar.foods) assert.ok(food.reply.includes(dish), `mentions ${dish}`);

  const picks = answerFromData('Where should I go in July for mountains?', DESTS, null);
  const july = DESTS.filter((d) => d.bestMonths.includes(7) && d.categories.includes('mountain')).map((d) => d.name);
  assert.ok(july.length > 0);
  for (const name of july.slice(0, 5)) assert.ok(picks.reply.includes(name));

  const followUp = answerFromData('and the best time?', DESTS, DESTS.find((d) => d.slug === 'goa'));
  assert.match(followUp.reply, /Goa/);
});

test('phrase data is complete for every language and destination mapping is valid', () => {
  const codes = new Set(LANGUAGES.map((l) => l.code));
  const keys = new Set(PHRASE_KEYS.map((p) => p.key));
  const categories = new Set(CATEGORIES.map((c) => c.key));
  assert.equal(LANGUAGES.length, 22, 'all 22 scheduled languages');
  assert.equal(codes.size, 22, 'language codes are unique');
  for (const p of PHRASE_KEYS) assert.ok(categories.has(p.category), `${p.key} has a known category`);
  for (const lang of LANGUAGES) {
    assert.ok(lang.name && lang.native && lang.speech && lang.script && lang.spokenIn, `${lang.code} has its details`);
    const required = lang.level === 'full' ? [...keys] : STARTER_KEYS;
    for (const key of required) {
      const p = lang.phrases[key];
      assert.ok(Array.isArray(p) && p[0] && p[1], `${lang.name} is missing "${key}"`);
    }
    for (const [key, p] of Object.entries(lang.phrases)) {
      assert.ok(keys.has(key), `${lang.name} has an unknown phrase "${key}"`);
      assert.ok(p[0].trim() && p[1].trim() && !/[a-z]/i.test(p[0].replace(/…/g, '')) , `${lang.name} "${key}" script has no English letters`);
    }
  }
  for (const d of DESTS) {
    assert.ok(DESTINATION_LANGUAGES[d.slug]?.every((c) => codes.has(c)), `${d.slug} has valid languages`);
  }
  assert.equal(HELPLINES[0].number, '112');
});

// ---------- API (database) ----------

before(async () => {
  if (skip) return;
  db = await import('../config/db.js');
  await db.connectDB();
  await db.query('DROP SCHEMA IF EXISTS "atp_test_guides" CASCADE');
  await db.migrate();
  const { seedDestinations } = await import('../utils/seed.js');
  await seedDestinations({ quiet: true });
  const { createApp } = await import('../app.js');
  server = createApp().listen(0);
  base = `http://localhost:${server.address().port}/api`;
});

after(async () => {
  if (skip) return;
  server?.close();
  await db.query('DROP SCHEMA IF EXISTS "atp_test_guides" CASCADE');
  await db.disconnectDB();
});

t('budget estimate compares all three styles and suggests one that fits', async () => {
  const { status, data } = await api('/budget/estimate', { method: 'POST', body: { destination: 'goa', days: 4, travellers: 2, budget: 60000 } });
  assert.equal(status, 200);
  const { budget, standard, luxury } = data.styles;
  assert.ok(budget.breakdown.total < standard.breakdown.total && standard.breakdown.total < luxury.breakdown.total);
  for (const s of [budget, standard, luxury]) {
    const b = s.breakdown;
    assert.equal(b.transport + b.accommodation + b.food + b.sightseeing + b.shopping + b.miscellaneous, b.total);
  }
  assert.ok(data.styles[data.suggestedStyle].breakdown.total <= 60000);
  assert.ok(data.entryFees.length > 0);

  assert.equal((await api('/budget/estimate', { method: 'POST', body: { destination: 'goa', days: 0, travellers: 2 } })).status, 400);
  assert.equal((await api('/budget/estimate', { method: 'POST', body: { destination: 'atlantis', days: 3, travellers: 2 } })).status, 404);
});

t('assistant chat answers from guide data and validates input', async () => {
  const { status, data } = await api('/assistant/chat', { method: 'POST', body: { messages: [{ role: 'user', content: 'Best time to visit Hampi?' }] } });
  assert.equal(status, 200);
  assert.equal(data.source, 'guide');
  assert.equal(data.destination, 'hampi');
  assert.match(data.reply, /Hampi/);

  const bad = await api('/assistant/chat', { method: 'POST', body: { messages: [{ role: 'assistant', content: 'hi' }] } });
  assert.equal(bad.status, 400);
});

t('phrases put the local language first, and safety returns helplines and local cautions', async () => {
  const p = await api('/phrases?destination=hampi');
  assert.equal(p.status, 200);
  assert.equal(p.data.languages[0].code, 'kn');
  assert.equal(p.data.languages.length, 22);
  assert.equal(p.data.categories.length, 7);
  assert.equal(typeof p.data.translator, 'boolean');
  assert.equal((await api('/phrases?destination=puri')).data.languages[0].code, 'or');

  const t = await api('/phrases/translate', { method: 'POST', body: { text: 'Hello', from: 'en', to: 'en' } });
  assert.equal(t.status, 400);
  assert.equal((await api('/phrases/translate', { method: 'POST', body: { text: '', from: 'en', to: 'hi' } })).status, 400);
  assert.equal((await api('/phrases/translate', { method: 'POST', body: { text: 'Hello', from: 'en', to: 'xx' } })).status, 400);
  assert.equal((await api('/phrases/speak?lang=xx&text=hi')).status, 400);
  assert.equal((await api('/phrases/speak?lang=te')).status, 400);
  assert.equal((await api('/phrases/transcribe', { method: 'POST', body: { audio: 'not audio!', lang: 'te' } })).status, 400);
  assert.equal(typeof p.data.speech, 'boolean');

  const s = await api('/safety?destination=leh-ladakh');
  assert.equal(s.status, 200);
  assert.equal(s.data.helplines[0].number, '112');
  assert.match(s.data.localNote, /acclimatise/);
  assert.equal((await api('/safety?destination=atlantis')).status, 404);
});

t('place lookups reject unknown kinds and destinations before calling OpenStreetMap', async () => {
  assert.equal((await api('/guide/jaipur/places/casinos')).status, 400);
  assert.equal((await api('/guide/atlantis/places/hotels')).status, 404);
});

t('contact form stores valid messages and rejects bad ones', async () => {
  const ok = await api('/contact', { method: 'POST', body: { name: 'Test User', email: 'Test@Example.com', topic: 'feedback', message: 'The map page is lovely.' } });
  assert.equal(ok.status, 201);
  const { rows } = await db.query('SELECT email, topic FROM "atp_test_guides"."contact_messages"');
  assert.deepEqual(rows, [{ email: 'test@example.com', topic: 'feedback' }]);

  const bad = await api('/contact', { method: 'POST', body: { name: 'A', email: 'nope', message: 'short' } });
  assert.equal(bad.status, 400);
});

t('itinerary edits save, and malformed plans are rejected', async () => {
  const reg = await api('/auth/register', { method: 'POST', body: { name: 'Itinerary Tester', email: 'itin@example.com', password: 'Passw0rd!23' } });
  assert.equal(reg.status, 201, JSON.stringify(reg.data));
  const token = reg.data.token;

  const start = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
  const end = new Date(Date.now() + 8 * 86_400_000).toISOString().slice(0, 10);
  const gen = await api('/trips/generate', { method: 'POST', body: { destination: 'jaipur', startDate: start, endDate: end, travellers: 2, budget: 30000 } });
  assert.equal(gen.status, 200);
  const saved = await api('/trips', { method: 'POST', token, body: { ...gen.data.trip, destinationName: 'Jaipur' } });
  assert.equal(saved.status, 201, JSON.stringify(saved.data));

  const plan = structuredClone(saved.data.trip.plan);
  plan.days[0].morning = [{ time: '09:15', title: 'Breakfast at LMB', description: 'Kachori and lassi', location: 'Johari Bazaar' }];
  const edited = await api(`/trips/${saved.data.trip.id}`, { method: 'PATCH', token, body: { plan } });
  assert.equal(edited.status, 200);
  assert.equal(edited.data.trip.plan.days[0].morning[0].title, 'Breakfast at LMB');

  const broken = await api(`/trips/${saved.data.trip.id}`, { method: 'PATCH', token, body: { plan: { summary: 'no days' } } });
  assert.equal(broken.status, 400);
});
