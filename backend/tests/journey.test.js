// Booking counter: fare maths, plans and the two API routes. No outside service or database is used.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';

const jp = await import('../services/journeyPlanner.js');
const { createApp } = await import('../app.js');

let server, base;
before(async () => {
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => server?.close());

const post = async (path, body) => {
  const res = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return { status: res.status, data: await res.json() };
};

test('rail basic fares match the published table at slab ends and interpolate between them', () => {
  const sl = jp.TRAIN_CLASSES.find((c) => c.code === 'SL');
  assert.equal(jp.railBasicFare(sl.col, 500), 271);
  assert.equal(jp.railBasicFare(sl.col, 1000), 459);
  assert.equal(jp.railBasicFare(sl.col, 750), 378);
  const between = jp.railBasicFare(sl.col, 875);
  assert.ok(between > 378 && between < 459);
});

test('train fares add the 2025 increases, reservation, superfast and GST on AC', () => {
  const sl = jp.TRAIN_CLASSES.find((c) => c.code === 'SL');
  const a3 = jp.TRAIN_CLASSES.find((c) => c.code === '3A');
  // 500 km sleeper: 271 + 500*0.03 = 286, +20 reservation = 306 -> 310; +30 superfast = 336 -> 340.
  assert.deepEqual(jp.trainFare(sl, 500), { low: 310, high: 340 });
  // 500 km AC 3-tier: (708 + 20 + 40) * 1.05 = 806.4 -> 810; with superfast (813) * 1.05 = 853.65 -> 855.
  assert.deepEqual(jp.trainFare(a3, 500), { low: 810, high: 855 });
  // Short trips are charged the class's minimum distance.
  assert.deepEqual(jp.trainFare(a3, 120), jp.trainFare(a3, 300));
});

test('city rides use the notified base fares and allow for peak pricing up to 2x', () => {
  const auto = jp.CITY_RIDES.find((r) => r.code === 'auto');
  assert.deepEqual(jp.cityRideFare(auto, 2), { low: 36, high: 72 });
  assert.deepEqual(jp.cityRideFare(auto, 6), { low: 108, high: 216 });
  const bike = jp.CITY_RIDES.find((r) => r.code === 'bike');
  assert.equal(jp.cityRideFare(bike, 1.5).low, 15);
});

test('a long trip gets trains, buses and outstation cabs, with three plans', () => {
  const r = jp.planJourney({ from: 'guntur', to: 'hyderabad', travellers: 2 });
  assert.ok(r.distance.roadKm > 250 && r.distance.roadKm < 320, `road ${r.distance.roadKm}`);
  assert.ok(r.trains && r.buses && r.outstation);
  assert.equal(r.cityRides, null);
  assert.ok(r.trains.classes.some((c) => c.code === 'SL'));
  assert.ok(r.plans.length >= 2);
  assert.equal(r.plans[0].key, 'saver');
  // Options are sorted cheapest first.
  const mids = r.options.map((o) => o.total.low + o.total.high);
  assert.deepEqual(mids, [...mids].sort((x, y) => x - y));
  assert.ok(r.sources.some((s) => s.url.includes('indianrailways.gov.in')));
});

test('a short hop gets bike, auto and cab rides and no train', () => {
  const r = jp.planJourney({ from: 'guntur', to: 'tenali', travellers: 1 });
  assert.equal(r.trains, null);
  assert.deepEqual(r.cityRides.rides.map((x) => x.code), ['bike', 'auto', 'cab']);
});

test('return trips double the tickets, and a budget is compared', () => {
  const one = jp.planJourney({ from: 'delhi', to: 'jaipur', travellers: 2 });
  const two = jp.planJourney({ from: 'delhi', to: 'jaipur', travellers: 2, returnTrip: true, budget: 100000, days: 3 });
  const sl1 = one.trains.classes.find((c) => c.code === 'SL').total;
  const sl2 = two.trains.classes.find((c) => c.code === 'SL').total;
  assert.equal(sl2.low, sl1.low * 2);
  assert.ok(two.stay && two.stay.days === 3);
  assert.ok(two.plans.every((p) => ['within', 'tight', 'over'].includes(p.status)));
});

test('islands are explained instead of priced', () => {
  const r = jp.planJourney({ from: 'chennai', to: 'andaman', travellers: 1 });
  assert.equal(r.island, true);
  assert.equal(r.options.length, 0);
  assert.match(r.tips[0], /flight or ship/);
});

test('GET /journey/places lists guide destinations and towns', async () => {
  const res = await fetch(`${base}/journey/places`);
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.ok(data.places.find((p) => p.id === 'guntur'));
  assert.ok(data.places.find((p) => p.id === 'goa' && p.guide));
});

test('POST /journey/estimate answers and validates', async () => {
  const ok = await post('/journey/estimate', { from: 'guntur', to: 'tirupati', travellers: 3, returnTrip: true, budget: 20000, days: 2 });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.from.name, 'Guntur');
  assert.ok(ok.data.plans.length > 0);

  const same = await post('/journey/estimate', { from: 'guntur', to: 'guntur', travellers: 1 });
  assert.equal(same.status, 400);
  const unknown = await post('/journey/estimate', { from: 'guntur', to: 'atlantis', travellers: 1 });
  assert.equal(unknown.status, 400);
  const bad = await post('/journey/estimate', { from: 'guntur', to: 'tirupati', travellers: 0 });
  assert.equal(bad.status, 400);
});

test('a car is never slower than a bus over the same road, short or long', () => {
  for (const km of [10, 27, 45, 60, 61, 120, 300, 900]) {
    assert.ok(jp.hoursFor('city', km) <= jp.hoursFor('bus', km), `city ride slower than bus at ${km} km`);
    assert.ok(jp.hoursFor('cab', km) <= jp.hoursFor('bus', km), `cab slower than bus at ${km} km`);
  }
  const r = jp.planJourney({ from: 'guntur', to: 'tenali', travellers: 2 });
  assert.ok(r.cityRides.hours <= r.buses.hours);
});
