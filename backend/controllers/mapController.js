import { env } from '../config/env.js';
import { destinationModel } from '../models/destinationModel.js';
import { asyncHandler } from '../utils/ApiError.js';

/** Tile server, attribution and the saved home point, so the frontend has no map settings of its own. */
export const getMapConfig = (req, res) => {
  const { tileUrl, attribution, maxZoom, home } = env.map;
  res.json({ success: true, map: { tileUrl, attribution, maxZoom, home } });
};

/** Destinations as a GeoJSON FeatureCollection (coordinates are [lng, lat], per the GeoJSON spec). */
export const getMapPlaces = asyncHandler(async (req, res) => {
  const { q, category, region, month } = req.query;
  const destinations = await destinationModel.list({ q, category, region, month });
  res.json({
    success: true,
    type: 'FeatureCollection',
    count: destinations.length,
    features: destinations.map((d) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [d.coordinates.lng, d.coordinates.lat] },
      properties: {
        slug: d.slug,
        name: d.name,
        state: d.state,
        region: d.region,
        categories: d.categories,
        tagline: d.tagline,
        rating: d.rating,
        idealDays: d.idealDays,
        image: d.image,
      },
    })),
  });
});
