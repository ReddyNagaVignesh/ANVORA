// Module 1 (AI Smart Trip Generator) + foundation API tests.
// Run with: npm test
// Uses a separate "atp_test" schema in your DATABASE_URL database, created fresh and dropped afterwards,
// so your real data (schema "public") is never touched.
import 'dotenv/config';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.AI_PROVIDER = 'demo';
process.env.DB_SCHEMA = 'atp_test';
const skip = process.env.DATABASE_URL ? false : 'DATABASE_URL not set in backend/.env';
const t = (name, fn) => test(name, { skip }, fn);
let db;

let server, base;

const api = async (path, { method = 'GET', body, token } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
};

const isoDate = (offsetDays) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
};

before(async () => {
  if (skip) return;
  db = await import('../config/db.js');
  await db.connectDB();
  await db.query('DROP SCHEMA IF EXISTS "atp_test" CASCADE'); // start from a clean slate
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
  await db.query('DROP SCHEMA IF EXISTS "atp_test" CASCADE');
  await db.disconnectDB();
});

t('health reports demo AI mode', async () => {
  const { status, data } = await api('/health');
  assert.equal(status, 200);
  assert.equal(data.ai.mode, 'demo');
});

t('destinations list, search and filter', async () => {
  const all = await api('/destinations');
  assert.equal(all.status, 200);
  assert.equal(all.data.count, 129);

  const search = await api('/destinations?q=taj');
  assert.ok(search.data.destinations.some((d) => d.slug === 'agra'));

  const beaches = await api('/destinations?category=beach');
  assert.ok(beaches.data.destinations.every((d) => d.categories.includes('beach')));

  const bad = await api('/destinations?category=moon');
  assert.equal(bad.status, 400);
});

t('destinations filter by who they suit: children, adults or both', async () => {
  const kids = await api('/destinations?audience=children');
  const adults = await api('/destinations?audience=adults');
  const both = await api('/destinations?audience=both');
  assert.equal(kids.status, 200);
  assert.ok(kids.data.destinations.every((d) => d.audience === 'children'));
  assert.ok(kids.data.destinations.some((d) => d.slug === 'ooty'));
  assert.ok(adults.data.destinations.every((d) => d.audience === 'adults'));
  assert.ok(adults.data.destinations.some((d) => d.slug === 'leh-ladakh'));
  assert.ok(both.data.destinations.some((d) => d.slug === 'agra'));
  assert.equal(kids.data.count + adults.data.count + both.data.count, 129);

  const mixed = await api('/destinations?audience=both&category=beach&q=goa');
  assert.ok(mixed.data.destinations.some((d) => d.slug === 'goa'));
  assert.ok(mixed.data.destinations.every((d) => d.audience === 'both' && d.categories.includes('beach')));
  const none = await api('/destinations?audience=adults&category=beach');
  assert.equal(none.data.count, 0);

  const bad = await api('/destinations?audience=pets');
  assert.equal(bad.status, 400);
});

let token;

t('register validates input and returns a token', async () => {
  const weak = await api('/auth/register', { method: 'POST', body: { name: 'A', email: 'nope', password: 'short' } });
  assert.equal(weak.status, 400);

  const ok = await api('/auth/register', {
    method: 'POST',
    body: { name: 'Test Traveller', email: 'test@example.com', password: 'travel123' },
  });
  assert.equal(ok.status, 201);
  assert.ok(ok.data.token);
  assert.equal(ok.data.user.password, undefined, 'password hash must never be returned');

  const dup = await api('/auth/register', {
    method: 'POST',
    body: { name: 'Test Traveller', email: 'test@example.com', password: 'travel123' },
  });
  assert.equal(dup.status, 409);
});

t('login rejects a wrong password and accepts the right one', async () => {
  const wrong = await api('/auth/login', { method: 'POST', body: { email: 'test@example.com', password: 'wrongpass1' } });
  assert.equal(wrong.status, 401);
  const right = await api('/auth/login', { method: 'POST', body: { email: 'test@example.com', password: 'travel123' } });
  assert.equal(right.status, 200);
  token = right.data.token;
  const me = await api('/auth/me', { token });
  assert.equal(me.data.user.email, 'test@example.com');
});

t('profile keeps an optional phone number that only its owner sees', async () => {
  const bad = await api('/auth/me', { method: 'PATCH', token, body: { phone: 'call me' } });
  assert.equal(bad.status, 400);
  const set = await api('/auth/me', { method: 'PATCH', token, body: { phone: '+91 98765 43210', homeCity: 'Tuni' } });
  assert.equal(set.status, 200);
  assert.equal(set.data.user.phone, '+91 98765 43210');
  const kept = await api('/auth/me', { method: 'PATCH', token, body: { homeCity: 'Guntur' } });
  assert.equal(kept.data.user.phone, '+91 98765 43210');
  const cleared = await api('/auth/me', { method: 'PATCH', token, body: { phone: '' } });
  assert.equal(cleared.data.user.phone, '');
  const anon = await api('/auth/me');
  assert.equal(anon.status, 401);
});

t('password change checks the current password and signs out older sessions', async () => {
  const oldToken = token;
  const wrong = await api('/auth/me/password', { method: 'POST', token, body: { currentPassword: 'nope1234', newPassword: 'journey2027' } });
  assert.equal(wrong.status, 400);
  assert.equal(wrong.data.details[0].field, 'currentPassword');
  const weak = await api('/auth/me/password', { method: 'POST', token, body: { currentPassword: 'travel123', newPassword: 'short' } });
  assert.equal(weak.status, 400);
  const same = await api('/auth/me/password', { method: 'POST', token, body: { currentPassword: 'travel123', newPassword: 'travel123' } });
  assert.equal(same.status, 400);
  const anon = await api('/auth/me/password', { method: 'POST', body: { currentPassword: 'travel123', newPassword: 'journey2027' } });
  assert.equal(anon.status, 401);

  await new Promise((r) => setTimeout(r, 1100)); // the old token must come from an earlier second
  const ok = await api('/auth/me/password', { method: 'POST', token, body: { currentPassword: 'travel123', newPassword: 'journey2027' } });
  assert.equal(ok.status, 200);
  assert.ok(ok.data.token);
  token = ok.data.token;
  assert.equal((await api('/auth/me', { token })).status, 200);
  assert.equal((await api('/auth/me', { token: oldToken })).status, 401);

  const oldLogin = await api('/auth/login', { method: 'POST', body: { email: 'test@example.com', password: 'travel123' } });
  assert.equal(oldLogin.status, 401);
  const newLogin = await api('/auth/login', { method: 'POST', body: { email: 'test@example.com', password: 'journey2027' } });
  assert.equal(newLogin.status, 200);
  assert.equal((await api('/auth/me', { token: newLogin.data.token })).data.user.hasPassword, true);
});

t('trip generator validates its form', async () => {
  const past = await api('/trips/generate', {
    method: 'POST',
    body: { destination: 'Goa', startDate: '2020-01-01', endDate: '2020-01-03', travellers: 2, budget: 30000 },
  });
  assert.equal(past.status, 400);
  assert.match(past.data.message, /past/);

  const reversed = await api('/trips/generate', {
    method: 'POST',
    body: { destination: 'Goa', startDate: isoDate(10), endDate: isoDate(8), travellers: 2, budget: 30000 },
  });
  assert.equal(reversed.status, 400);

  const tooLong = await api('/trips/generate', {
    method: 'POST',
    body: { destination: 'Goa', startDate: isoDate(5), endDate: isoDate(30), travellers: 2, budget: 30000 },
  });
  assert.equal(tooLong.status, 400);

  const unknown = await api('/trips/generate', {
    method: 'POST',
    body: { destination: 'Atlantis', startDate: isoDate(5), endDate: isoDate(7), travellers: 2, budget: 30000 },
  });
  assert.equal(unknown.status, 400, 'demo mode cannot plan unknown destinations');
});

let generated;

t('trip generator builds a complete, labelled demo plan', async () => {
  const { status, data } = await api('/trips/generate', {
    method: 'POST',
    body: {
      destination: 'jaipur',
      startDate: isoDate(20),
      endDate: isoDate(23),
      travellers: 2,
      budget: 40000,
      interests: ['heritage', 'food'],
    },
  });
  assert.equal(status, 200);
  generated = data.trip;
  assert.equal(generated.source, 'demo');
  assert.ok(generated.notice);
  assert.equal(generated.plan.days.length, 4);
  for (const day of generated.plan.days) {
    assert.ok(day.morning.length + day.afternoon.length + day.evening.length > 0, `day ${day.day} has activities`);
  }
  const titles = generated.plan.days.flatMap((d) => [...d.morning, ...d.afternoon, ...d.evening].map((a) => a.title));
  assert.equal(new Set(titles).size, titles.length, 'no attraction is repeated');

  const b = generated.plan.budgetBreakdown;
  const sum = b.transport + b.accommodation + b.food + b.sightseeing + b.shopping + b.miscellaneous;
  assert.equal(b.total, sum);
  assert.ok(['within', 'tight', 'over'].includes(generated.plan.budgetStatus));
  assert.ok(['budget', 'standard', 'luxury'].includes(generated.travelStyle));
});

t('saving a trip requires login, then appears in My Trips', async () => {
  const anon = await api('/trips', { method: 'POST', body: generated });
  assert.equal(anon.status, 401);

  // Extra junk in the plan must not be stored.
  const body = { ...generated, plan: { ...generated.plan, hacked: '<script>', days: generated.plan.days } };
  const saved = await api('/trips', { method: 'POST', body, token });
  assert.equal(saved.status, 201);
  const trip = saved.data.trip;
  const id = trip.id;
  assert.match(id, /^[0-9a-f-]{36}$/);
  assert.equal(trip.plan.hacked, undefined, 'unknown plan fields are stripped');
  assert.equal(trip.startDate, generated.startDate, 'dates round-trip as YYYY-MM-DD');
  assert.equal(trip.budget, 40000);
  assert.equal(trip.destination.slug, 'jaipur', 'trip is linked to its destination');
  assert.ok(trip.destination.image);

  const list = await api('/trips', { token });
  assert.equal(list.data.count, 1);
  assert.equal(list.data.trips[0].plan.days, undefined, 'list omits the day-by-day plan');
  assert.ok(list.data.trips[0].plan.budgetBreakdown.total > 0, 'list keeps the budget');

  const one = await api(`/trips/${id}`, { token });
  assert.equal(one.data.trip.plan.days.length, 4);

  const badId = await api('/trips/not-a-uuid', { token });
  assert.equal(badId.status, 400);

  // Another user cannot see, change or delete this trip.
  const other = await api('/auth/register', {
    method: 'POST',
    body: { name: 'Other Person', email: 'other@example.com', password: 'travel456' },
  });
  const otherToken = other.data.token;
  assert.equal((await api(`/trips/${id}`, { token: otherToken })).status, 404);
  assert.equal((await api(`/trips/${id}`, { method: 'DELETE', token: otherToken })).status, 404);
  assert.equal((await api('/trips', { token: otherToken })).data.count, 0);

  const patched = await api(`/trips/${id}`, { method: 'PATCH', token, body: { title: 'Pink City weekend', status: 'completed' } });
  assert.equal(patched.status, 200);
  assert.equal(patched.data.trip.title, 'Pink City weekend');
  assert.equal(patched.data.trip.status, 'completed');
  assert.equal(patched.data.trip.plan.days.length, 4, 'patching the title keeps the plan');

  const badStatus = await api(`/trips/${id}`, { method: 'PATCH', token, body: { status: 'teleported' } });
  assert.equal(badStatus.status, 400);

  const del = await api(`/trips/${id}`, { method: 'DELETE', token });
  assert.equal(del.status, 200);
  const after = await api('/trips', { token });
  assert.equal(after.data.count, 0);
});
