// Module 4 (Interactive Travel Map) API tests.
// Uses its own "atp_test_map" schema, created fresh and dropped afterwards, so it can run alongside the
// other test files without touching your real data.
import 'dotenv/config';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.AI_PROVIDER = 'demo';
process.env.DB_SCHEMA = 'atp_test_map';
for (const k of ['MAP_HOME_LAT', 'MAP_HOME_LNG', 'MAP_HOME_ZOOM', 'MAP_HOME_LABEL']) delete process.env[k];
const skip = process.env.DATABASE_URL ? false : 'DATABASE_URL not set in backend/.env';
const t = (name, fn) => test(name, { skip }, fn);

let db, server, base;
const get = async (path) => {
  const res = await fetch(base + path);
  return { status: res.status, data: await res.json() };
};

before(async () => {
  if (skip) return;
  db = await import('../config/db.js');
  await db.connectDB();
  await db.query('DROP SCHEMA IF EXISTS "atp_test_map" CASCADE');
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
  await db.query('DROP SCHEMA IF EXISTS "atp_test_map" CASCADE');
  await db.disconnectDB();
});

t('map config returns OSM tiles, attribution and the default home point', async () => {
  const { status, data } = await get('/map/config');
  assert.equal(status, 200);
  assert.match(data.map.tileUrl, /\{z\}.*\{x\}.*\{y\}/);
  assert.match(data.map.attribution, /OpenStreetMap/);
  assert.deepEqual(
    { lat: data.map.home.lat, lng: data.map.home.lng, zoom: data.map.home.zoom },
    { lat: 16.699798, lng: 81.056464, zoom: 17 }
  );
});

t('map places is valid GeoJSON with [lng, lat] points inside India', async () => {
  const { status, data } = await get('/map/places');
  assert.equal(status, 200);
  assert.equal(data.type, 'FeatureCollection');
  assert.equal(data.count, 129);
  for (const f of data.features) {
    const [lng, lat] = f.geometry.coordinates;
    assert.equal(f.geometry.type, 'Point');
    assert.ok(lat > 6 && lat < 37 && lng > 68 && lng < 98, `${f.properties.name} is outside India`);
    assert.ok(f.properties.slug && f.properties.name);
  }
  const agra = data.features.find((f) => f.properties.slug === 'agra');
  assert.deepEqual(agra.geometry.coordinates, [78.0081, 27.1767]);
});

t('map places filters by category and validates input', async () => {
  const beaches = await get('/map/places?category=beach');
  assert.equal(beaches.status, 200);
  assert.ok(beaches.data.count > 0 && beaches.data.count < 129);
  assert.ok(beaches.data.features.every((f) => f.properties.categories.includes('beach')));

  assert.equal((await get('/map/places?category=volcano')).status, 400);
  assert.equal((await get('/map/places?month=13')).status, 400);
});
