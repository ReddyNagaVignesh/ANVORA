import { destinationModel } from '../models/destinationModel.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';

export const listDestinations = asyncHandler(async (req, res) => {
  const { q, category, region, month, audience } = req.query;
  const destinations = await destinationModel.list({ q, category, region, month, audience });
  res.json({ success: true, count: destinations.length, destinations });
});

export const getDestination = asyncHandler(async (req, res) => {
  const destination = await destinationModel.findBySlug(req.params.slug);
  if (!destination) throw ApiError.notFound('Destination not found.');
  res.json({ success: true, destination });
});
