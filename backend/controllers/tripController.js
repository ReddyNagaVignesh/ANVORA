import { destinationModel } from '../models/destinationModel.js';
import { tripModel } from '../models/tripModel.js';
import { generateTripPlan, normalizePlan } from '../services/ai/index.js';
import { estimateTripCost, tripLength, suggestStyle } from '../services/budgetEstimator.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';

const findDestination = (name) => destinationModel.findByNameOrSlug(name);

const sightseeingPerPerson = (plan) =>
  plan.days.reduce(
    (sum, d) => sum + [...d.morning, ...d.afternoon, ...d.evening].reduce((s, a) => s + (a.estimatedCost || 0), 0),
    0
  );

/** POST /api/trips/generate — Module 1: builds a plan without saving it. */
export const generateTrip = asyncHandler(async (req, res) => {
  const { destination: destinationName, startDate, endDate, travellers, budget, interests = [] } = req.body;
  const { days } = tripLength(startDate, endDate);
  if (days > 14) throw ApiError.badRequest('Trips can be at most 14 days long.');

  const destination = await findDestination(destinationName);
  const travelStyle = req.body.travelStyle || suggestStyle({ destination, days, travellers, budget });

  const result = await generateTripPlan({
    destinationName: destination?.name || destinationName.trim(),
    destination,
    startDate,
    endDate,
    days,
    travellers,
    budget,
    travelStyle,
    interests,
  });

  const estimate = estimateTripCost({
    destination,
    days,
    travellers,
    travelStyle,
    budget,
    sightseeingPerPerson: sightseeingPerPerson(result.plan),
  });

  res.json({
    success: true,
    trip: {
      destinationName: destination?.name || destinationName.trim(),
      destinationSlug: destination?.slug,
      destinationImage: destination?.image,
      title: `${days}-day ${destination?.name || destinationName.trim()} trip`,
      startDate,
      endDate,
      days,
      travellers,
      budget,
      travelStyle,
      interests,
      plan: {
        ...result.plan,
        budgetBreakdown: estimate.breakdown,
        budgetStatus: estimate.budgetStatus,
      },
      estimate: { perPerson: estimate.perPerson, perDay: estimate.perDay, assumptions: estimate.assumptions },
      source: result.source,
      provider: result.provider,
      notice: result.notice,
    },
  });
});

/** POST /api/trips — save a generated trip to the user's account. */
export const saveTrip = asyncHandler(async (req, res) => {
  const { destinationName, title, startDate, endDate, travellers, budget, travelStyle, interests, plan, source, provider } =
    req.body;
  const destination = await findDestination(destinationName);
  const trip = await tripModel.create(req.user.id, {
    destinationId: destination?.id,
    destinationName: destination?.name || destinationName.trim(),
    title: title?.trim() || `${destinationName} trip`,
    startDate,
    endDate,
    travellers,
    budget,
    travelStyle,
    interests,
    plan: sanitizePlan(plan, startDate),
    source,
    provider,
  });
  res.status(201).json({ success: true, trip });
});

/** Keeps only known plan fields, so arbitrary client JSON is never stored. */
function sanitizePlan(plan, startDate) {
  let clean;
  try {
    clean = normalizePlan(plan, { days: plan.days.length, startDate });
  } catch {
    throw ApiError.badRequest('The trip plan is incomplete.');
  }
  const b = plan.budgetBreakdown || {};
  const n = (v) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.round(Number(v)) : 0);
  clean.budgetBreakdown = Object.fromEntries(
    ['transport', 'accommodation', 'food', 'sightseeing', 'shopping', 'miscellaneous', 'total'].map((k) => [k, n(b[k])])
  );
  clean.budgetStatus = ['within', 'tight', 'over'].includes(plan.budgetStatus) ? plan.budgetStatus : 'unknown';
  return clean;
}

export const listMyTrips = asyncHandler(async (req, res) => {
  const trips = await tripModel.listByUser(req.user.id);
  res.json({ success: true, count: trips.length, trips });
});

export const getTrip = asyncHandler(async (req, res) => {
  const trip = await tripModel.findOwned(req.params.id, req.user.id);
  if (!trip) throw ApiError.notFound('Trip not found.');
  res.json({ success: true, trip });
});

export const updateTrip = asyncHandler(async (req, res) => {
  const { title, status, plan } = req.body;
  let cleanPlan;
  if (plan !== undefined) {
    const existing = await tripModel.findOwned(req.params.id, req.user.id);
    if (!existing) throw ApiError.notFound('Trip not found.');
    cleanPlan = sanitizePlan(plan, existing.startDate);
  }
  const trip = await tripModel.update(req.params.id, req.user.id, { title: title?.trim(), status, plan: cleanPlan });
  if (!trip) throw ApiError.notFound('Trip not found.');
  res.json({ success: true, trip });
});

export const deleteTrip = asyncHandler(async (req, res) => {
  const removed = await tripModel.remove(req.params.id, req.user.id);
  if (!removed) throw ApiError.notFound('Trip not found.');
  res.json({ success: true, message: 'Trip deleted.' });
});
