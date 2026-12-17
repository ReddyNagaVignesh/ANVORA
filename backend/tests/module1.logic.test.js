// Module 1 logic tests: no database or network needed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { destinations } from '../data/destinations.js';
import { buildDemoTripPlan } from '../services/ai/demo/tripPlanner.js';
import { estimateTripCost, tripLength, suggestStyle } from '../services/budgetEstimator.js';
import { parseJsonObject, normalizePlan } from '../services/ai/index.js';

const bySlug = (s) => destinations.find((d) => d.slug === s);

test('dataset: 125 destinations, each with coordinates, attractions and foods', () => {
  assert.equal(destinations.length, 125);
  assert.equal(new Set(destinations.map((d) => d.slug)).size, 125);
  const regions = new Set(['North', 'South', 'East', 'West', 'Central', 'North-East', 'Islands']);
  for (const d of destinations) {
    assert.ok(d.coordinates.lat > 6 && d.coordinates.lat < 37, `${d.slug} latitude within India`);
    assert.ok(d.coordinates.lng > 68 && d.coordinates.lng < 98, `${d.slug} longitude within India`);
    assert.ok(regions.has(d.region), `${d.slug} has a known region`);
    // Small places such as wildlife parks have fewer sights; the first 18 each have at least six.
    assert.ok(d.attractions.length >= (d.rating == null ? 3 : 6), `${d.slug} has enough attractions`);
    assert.ok(d.foods.length >= 3, `${d.slug} has enough foods`);
    assert.ok(/^https:\/\//.test(d.image), `${d.slug} has a photo`);
  }
});

test('dataset: every destination says who it suits', () => {
  const allowed = new Set(['children', 'adults', 'both']);
  assert.ok(destinations.every((d) => allowed.has(d.audience)));
  for (const slug of ['leh-ladakh', 'spiti', 'tawang', 'lachung', 'kasol']) {
    assert.equal(destinations.find((d) => d.slug === slug).audience, 'adults', slug);
  }
  for (const slug of ['ooty', 'darjeeling', 'shimla', 'nainital', 'mysuru', 'hyderabad', 'kevadia']) {
    assert.equal(destinations.find((d) => d.slug === slug).audience, 'children', slug);
  }
});

test('tripLength counts days inclusively', () => {
  assert.deepEqual(tripLength('2027-01-10', '2027-01-10'), { days: 1, nights: 1 });
  assert.deepEqual(tripLength('2027-01-10', '2027-01-13'), { days: 4, nights: 3 });
});

test('demo planner fills every day, with arrival and departure, and never repeats a stop', () => {
  for (const d of destinations) {
    for (const days of [1, 3, 7, 14]) {
      const plan = buildDemoTripPlan({ destination: d, startDate: '2027-01-10', days, interests: ['heritage'] });
      assert.equal(plan.days.length, days);
      assert.match(plan.days[0].morning[0].title, /Arrive/);
      if (days > 1) assert.match(plan.days.at(-1).afternoon[0].title, /departure/i);
      plan.days.forEach((day) => {
        assert.ok(day.morning.length + day.afternoon.length + day.evening.length > 0, `${d.slug} day ${day.day}`);
      });
      const titles = plan.days.flatMap((x) => [...x.morning, ...x.afternoon, ...x.evening].map((a) => a.title));
      assert.equal(new Set(titles).size, titles.length, `${d.slug} ${days}d has duplicates`);
      assert.equal(plan.days[1]?.date ?? '2027-01-11', '2027-01-11');
    }
  }
});

test('demo planner puts interest-matching attractions first', () => {
  const plan = buildDemoTripPlan({ destination: bySlug('goa'), startDate: '2027-01-10', days: 4, interests: ['beaches'] });
  assert.match(plan.highlights[0], /beach/i);
});

test('demo planner flags off-season dates', () => {
  const plan = buildDemoTripPlan({ destination: bySlug('goa'), startDate: '2027-07-10', days: 3, interests: [] });
  assert.match(plan.bestTimeNote, /outside/);
});

test('budget estimator totals add up and status reflects the budget', () => {
  const args = { destination: bySlug('jaipur'), days: 4, travellers: 2, travelStyle: 'standard' };
  const rich = estimateTripCost({ ...args, budget: 500000 });
  const b = rich.breakdown;
  assert.equal(b.total, b.transport + b.accommodation + b.food + b.sightseeing + b.shopping + b.miscellaneous);
  assert.equal(rich.budgetStatus, 'within');
  assert.equal(estimateTripCost({ ...args, budget: 5000 }).budgetStatus, 'over');
  assert.ok(
    estimateTripCost({ ...args, travelStyle: 'luxury' }).breakdown.total >
      estimateTripCost({ ...args, travelStyle: 'budget' }).breakdown.total
  );
});

test('suggestStyle picks the best style the budget allows', () => {
  const args = { destination: bySlug('goa'), days: 4, travellers: 2 };
  assert.equal(suggestStyle({ ...args, budget: 1_000_000 }), 'luxury');
  assert.equal(suggestStyle({ ...args, budget: 2000 }), 'budget');
});

test('parseJsonObject handles fenced and chatty model output', () => {
  assert.deepEqual(parseJsonObject('```json\n{"a":1}\n```'), { a: 1 });
  assert.deepEqual(parseJsonObject('Here you go: {"a":{"b":2}} enjoy!'), { a: { b: 2 } });
  assert.throws(() => parseJsonObject('no json here'));
});

test('normalizePlan cleans AI output and enforces the day count', () => {
  const raw = {
    summary: 'Nice trip',
    highlights: ['A', 42, ''],
    days: [
      { theme: 'Day one', morning: [{ title: 'Fort', estimatedCost: '100' }, { notATitle: true }], afternoon: 'oops' },
      { theme: 'Day two', evening: [{ title: 'Aarti', estimatedCost: -5 }] },
      { theme: 'Extra day the model invented', morning: [{ title: 'X' }] },
    ],
  };
  const plan = normalizePlan(raw, { days: 2, startDate: '2027-01-10' });
  assert.equal(plan.days.length, 2);
  assert.equal(plan.days[0].morning.length, 1);
  assert.equal(plan.days[0].morning[0].estimatedCost, 100);
  assert.deepEqual(plan.days[0].afternoon, []);
  assert.equal(plan.days[1].evening[0].estimatedCost, 0);
  assert.equal(plan.days[1].date, '2027-01-11');
  assert.deepEqual(plan.highlights, ['A']);
  assert.throws(() => normalizePlan({ days: [] }, { days: 2, startDate: '2027-01-10' }));
});

test('unconfirmed entry fees are never shown as free', async () => {
  const { averageEntryFee, UNCONFIRMED_FEE_ALLOWANCE } = await import('../services/budgetEstimator.js');
  const place = { attractions: [{ fee: null }, { fee: 0 }, { fee: 100 }] };
  assert.equal(averageEntryFee(place), (UNCONFIRMED_FEE_ALLOWANCE + 0 + 100) / 3);

  const shimla = bySlug('shimla');
  const plan = buildDemoTripPlan({ destination: shimla, startDate: '2027-01-10', days: 3, interests: ['heritage'] });
  const stops = plan.days.flatMap((d) => [...d.morning, ...d.afternoon, ...d.evening]);
  const byTitle = Object.fromEntries(shimla.attractions.map((a) => [a.name, a]));
  for (const s of stops.filter((x) => byTitle[x.title])) {
    assert.equal(Boolean(s.feeUnconfirmed), byTitle[s.title].fee == null, `${s.title} fee flag`);
  }
});
