// Booking counter: places to choose from, and fare estimates with a budget and journey plan.
import { PLACES, planJourney } from '../services/journeyPlanner.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';

/** GET /api/journey/places — the towns and destinations the counter knows. */
export const getJourneyPlaces = (req, res) => {
  res.set('Cache-Control', 'public, max-age=3600, s-maxage=86400');
  res.json({
    success: true,
    // Compact rows keep this list of every town small: [id, name, state, latitude, longitude, size rank, guide].
    fields: ['id', 'name', 'state', 'lat', 'lng', 'rank', 'guide'],
    places: PLACES.map((p) => [p.id, p.name, p.state, Math.round(p.lat * 100) / 100, Math.round(p.lng * 100) / 100, p.guide ? 3 : p.pop >= 100_000 || p.pop === 0 ? 2 : p.pop >= 20_000 ? 1 : 0, p.guide ? 1 : 0]),
  });
};

/** POST /api/journey/estimate — train, bus and ride fares between two places, with plans. */
export const estimateJourney = asyncHandler(async (req, res) => {
  const { from, to, travellers, returnTrip, budget, days } = req.body;
  const result = planJourney({ from, to, travellers, returnTrip: Boolean(returnTrip), budget, days: days || 0 });
  if (result.error) throw ApiError.badRequest(result.error);
  res.json({ success: true, ...result });
});
