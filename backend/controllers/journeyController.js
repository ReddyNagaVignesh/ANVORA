// Booking counter: places to choose from, and fare estimates with a budget and journey plan.
import { PLACES, planJourney } from '../services/journeyPlanner.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';

/** GET /api/journey/places — the towns and destinations the counter knows. */
export const getJourneyPlaces = (req, res) => {
  res.set('Cache-Control', 'public, max-age=3600');
  res.json({
    success: true,
    places: PLACES.map(({ id, name, state, guide }) => ({ id, name, state, guide })),
  });
};

/** POST /api/journey/estimate — train, bus and ride fares between two places, with plans. */
export const estimateJourney = asyncHandler(async (req, res) => {
  const { from, to, travellers, returnTrip, budget, days } = req.body;
  const result = planJourney({ from, to, travellers, returnTrip: Boolean(returnTrip), budget, days: days || 0 });
  if (result.error) throw ApiError.badRequest(result.error);
  res.json({ success: true, ...result });
});
