// Destination guides built from real sources: OpenStreetMap places, Open-Meteo weather,
// the curated destination dataset, and official helpline numbers.
import { destinationModel } from '../models/destinationModel.js';
import { nearbyPlaces } from '../services/external/osm.js';
import { forecast, lastYearByMonth } from '../services/external/weather.js';
import { estimateTripCost, suggestStyle, nightlyRoomEstimates, averageEntryFee } from '../services/budgetEstimator.js';
import { HELPLINES, GENERAL_TIPS, DESTINATION_SAFETY } from '../data/safety.js';
import { LANGUAGES, PHRASE_KEYS, CATEGORIES, DESTINATION_LANGUAGES, DESTINATION_LANGUAGE_NOTES } from '../data/phrases.js';
import { translate, translatorAvailable } from '../services/translator.js';
import { speak, transcribe, speechAvailable } from '../services/speech.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';

const OSM_ATTRIBUTION = 'Place data © OpenStreetMap contributors (ODbL)';

async function loadDestination(slug) {
  const d = await destinationModel.findBySlug(slug);
  if (!d) throw ApiError.notFound('Destination not found.');
  return d;
}

const brief = (d) => ({
  slug: d.slug,
  name: d.name,
  state: d.state,
  coordinates: d.coordinates,
  image: d.image,
  bestMonths: d.bestMonths,
  bestTimeText: d.bestTimeText,
});

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** GET /api/guide/:slug/places/:kind — hotels, food, gems or safety places near a destination. */
export const getPlaces = asyncHandler(async (req, res) => {
  const destination = await loadDestination(req.params.slug);
  const { kind } = req.params;
  const result = await nearbyPlaces(destination, kind);
  let places = result.places;
  const extra = {};

  if (kind === 'gems') {
    // "Hidden" = mapped on OpenStreetMap but without a Wikipedia/Wikidata entry, and not one of the
    // headline attractions we already list for this destination.
    const known = destination.attractions.map((a) => norm(a.name));
    places = places.filter((p) => !p.famous && !known.some((k) => k.includes(norm(p.name)) || norm(p.name).includes(k)));
    extra.method =
      'Places within 30 km that are mapped on OpenStreetMap but have no Wikipedia or Wikidata entry, excluding the well-known sights.';
  }
  if (kind === 'hotels') {
    extra.nightlyEstimate = nightlyRoomEstimates(destination);
  }
  if (kind === 'food') {
    extra.signatureDishes = destination.foods;
  }

  res.json({
    success: true,
    destination: brief(destination),
    kind,
    radiusKm: result.radiusKm,
    count: places.length,
    places,
    fetchedAt: result.fetchedAt,
    stale: result.stale,
    attribution: OSM_ATTRIBUTION,
    ...extra,
  });
});

/** GET /api/guide/:slug/weather — live forecast, last year's monthly record and best months. */
export const getWeather = asyncHandler(async (req, res) => {
  const destination = await loadDestination(req.params.slug);
  const [live, record] = await Promise.all([forecast(destination), lastYearByMonth(destination)]);
  res.json({
    success: true,
    destination: brief(destination),
    current: live.current,
    daily: live.daily,
    elevation: live.elevation,
    fetchedAt: live.fetchedAt,
    stale: live.stale,
    lastYear: record,
    attribution: 'Weather data by Open-Meteo.com (CC BY 4.0)',
  });
});

/** GET /api/safety?destination=slug — helplines, tips and any place-specific caution. */
export const getSafety = asyncHandler(async (req, res) => {
  const slug = req.query.destination;
  const destination = slug ? await loadDestination(slug) : null;
  res.json({
    success: true,
    helplines: HELPLINES,
    tips: GENERAL_TIPS,
    destination: destination ? brief(destination) : null,
    localNote: destination ? DESTINATION_SAFETY[destination.slug] || null : null,
  });
});

/** GET /api/phrases?destination=slug — phrases, with the languages most useful at a destination first. */
export const getPhrases = asyncHandler(async (req, res) => {
  const slug = req.query.destination;
  if (slug) await loadDestination(slug);
  const preferred = (slug && DESTINATION_LANGUAGES[slug]) || [];
  const order = (l) => (preferred.includes(l.code) ? preferred.indexOf(l.code) : 100);
  res.json({
    success: true,
    phrases: PHRASE_KEYS,
    categories: CATEGORIES,
    languages: [...LANGUAGES].sort((a, b) => order(a) - order(b)),
    recommended: preferred,
    note: (slug && DESTINATION_LANGUAGE_NOTES[slug]) || null,
    translator: translatorAvailable(),
    speech: speechAvailable(),
  });
});

/** POST /api/phrases/translate — { text, from, to } language codes ('en' for English). AI translation with word meanings. */
export const translatePhrase = asyncHandler(async (req, res) => {
  const { text, from, to } = req.body;
  const result = await translate({ text: text.trim(), from, to });
  res.json({ success: true, from, to, ...result });
});

/** GET /api/phrases/speak?lang=te&text=… — WAV audio of the text read aloud. Same text, same audio, so the CDN keeps it. */
export const speakPhrase = asyncHandler(async (req, res) => {
  const wav = await speak({ text: req.query.text.trim(), lang: req.query.lang });
  res.set('Content-Type', 'audio/wav');
  res.set('Cross-Origin-Resource-Policy', 'cross-origin');
  res.set('Cache-Control', 'public, max-age=86400, s-maxage=2592000');
  res.send(wav);
});

/** POST /api/phrases/transcribe — { audio: base64 WAV, lang } → { text } written in that language's script. */
export const transcribeSpeech = asyncHandler(async (req, res) => {
  const text = await transcribe({ audio: req.body.audio, lang: req.body.lang });
  res.json({ success: true, text });
});

/** POST /api/budget/estimate — cost breakdown for all three travel styles. */
export const estimateBudget = asyncHandler(async (req, res) => {
  const { destination: slug, days, travellers, budget } = req.body;
  const destination = await loadDestination(slug);
  const sightseeingPerPerson = Math.round(averageEntryFee(destination) * 2 * days);
  const styles = Object.fromEntries(
    ['budget', 'standard', 'luxury'].map((style) => [
      style,
      estimateTripCost({ destination, days, travellers, travelStyle: style, sightseeingPerPerson, budget }),
    ])
  );
  res.json({
    success: true,
    destination: { ...brief(destination), costPerDay: destination.costPerDay, idealDays: destination.idealDays },
    input: { days, travellers, budget: budget || null },
    styles,
    suggestedStyle: budget ? suggestStyle({ destination, days, travellers, budget, sightseeingPerPerson }) : null,
    nightlyRoom: nightlyRoomEstimates(destination),
    entryFees: destination.attractions.map((a) => ({ name: a.name, fee: a.fee })),
  });
});
