export const TRIP_SYSTEM_PROMPT = `You are AI Travel Partner, an expert India travel planner.
You write practical, realistic day-by-day trip plans for travellers in India.
Use real, well-known places that exist at the destination. Keep entry fees and costs as approximate INR figures for Indian citizens.
Group nearby attractions on the same day and give realistic travel times between them.
Respond with a single JSON object only, with no markdown fences and no text before or after it.`;

export function buildTripPrompt({ destinationName, destination, startDate, endDate, days, travellers, budget, travelStyle, interests }) {
  const known = destination
    ? `Known attractions you may use: ${destination.attractions.map((a) => `${a.name} (${a.area})`).join('; ')}.
Local foods: ${destination.foods.join(', ')}.`
    : '';

  return `Plan a trip with these details:
- Destination: ${destinationName}, India
- Dates: ${startDate} to ${endDate} (${days} days)
- Travellers: ${travellers}
- Total budget: ₹${budget} for the whole group
- Travel style: ${travelStyle}
- Interests: ${interests.length ? interests.join(', ') : 'general sightseeing'}
${known}

Day 1 starts with arrival and check-in. The last day should leave time for departure.

Return JSON with exactly this shape:
{
  "summary": "2-3 sentence overview of the trip",
  "highlights": ["4-6 short highlight strings"],
  "days": [
    {
      "day": 1,
      "theme": "short theme for the day",
      "morning":   [{ "time": "08:00", "title": "...", "description": "1-2 sentences", "location": "area name", "durationHours": 2, "estimatedCost": 0, "travelTip": "how to get there and approx travel time from the previous stop" }],
      "afternoon": [ ...same shape... ],
      "evening":   [ ...same shape... ]
    }
  ],
  "tips": ["5-7 practical tips for this destination and season"],
  "packingList": ["6-10 items suited to the season and activities"],
  "bestTimeNote": "one sentence about whether these dates are a good time to visit"
}
"estimatedCost" is the per-person cost in INR for that activity (entry fee or activity fee). Include exactly ${days} days.`;
}
