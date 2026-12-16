// Builds a realistic, rule-based trip plan from the destination dataset.
// Used when no AI provider is configured or when the provider fails.

const EVENING_TYPES = new Set(['nightlife', 'culture', 'spiritual', 'food', 'shopping']);
const INTEREST_TYPE_MAP = {
  heritage: ['heritage'],
  history: ['heritage'],
  culture: ['culture', 'heritage'],
  spiritual: ['spiritual'],
  nature: ['nature', 'beach'],
  beaches: ['beach'],
  adventure: ['adventure'],
  food: ['food'],
  shopping: ['shopping'],
  nightlife: ['nightlife'],
  wellness: ['wellness', 'spiritual'],
  photography: ['nature', 'heritage'],
};

function score(attraction, interests) {
  let s = 1;
  for (const interest of interests) {
    if ((INTEREST_TYPE_MAP[interest] || []).includes(attraction.type)) s += 3;
  }
  if (/sunset|sunrise|aarti/i.test(attraction.name)) s += 1;
  return s;
}

function travelTip(prevArea, area) {
  if (!prevArea) return 'Take a cab or auto-rickshaw from your hotel.';
  if (prevArea === area) return `Walkable from the previous stop (about 5–15 min) in ${area}.`;
  if (/km/.test(area)) return `Day excursion: hire a cab for the round trip (${area}).`;
  return `About 20–40 min by cab or auto from ${prevArea}.`;
}

const toActivity = (a, time, prevArea) => ({
  time,
  title: a.name,
  description: describe(a),
  location: a.area,
  durationHours: a.hours,
  estimatedCost: a.fee ?? 0,
  // A blank fee means it has not been confirmed, so the plan says to check at the gate.
  ...(a.fee == null ? { feeUnconfirmed: true } : {}),
  travelTip: travelTip(prevArea, a.area),
});

function describe(a) {
  const byType = {
    heritage: 'Explore the architecture and history; hire a licensed guide at the gate for the stories.',
    spiritual: 'Dress modestly and remove footwear where required. Mornings are calmer.',
    nature: 'Carry water and a hat; the light is best early or late in the day.',
    beach: 'Relax on the sand; swim only in flagged areas and watch for lifeguard signals.',
    adventure: 'Book with a licensed operator and follow the safety briefing.',
    food: 'Try the local specialities from busy stalls, where turnover keeps food fresh.',
    shopping: 'Bargaining is normal in markets; compare a few shops before buying.',
    culture: 'A great way to experience local traditions up close.',
    wellness: 'A restorative break; wear comfortable clothing.',
    nightlife: 'Enjoy the evening atmosphere; arrange your ride back in advance.',
  };
  return byType[a.type] || 'A popular local experience.';
}

function formatDate(start, offset) {
  const d = new Date(start);
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

export function buildDemoTripPlan({ destination, startDate, days, interests }) {
  const ranked = [...destination.attractions].sort((a, b) => score(b, interests) - score(a, interests));
  const queue = [...ranked];
  const evenings = queue.filter((a) => EVENING_TYPES.has(a.type) || /sunset|aarti/i.test(a.name));
  const take = (pred) => {
    const i = queue.findIndex(pred);
    return i === -1 ? null : queue.splice(i, 1)[0];
  };

  const name = destination.name;
  const food = destination.foods;
  const filler = (time, title, description, durationHours, estimatedCost, travelTip) => ({
    time, title, description, location: name, durationHours, estimatedCost, travelTip,
  });
  const pools = {
    morning: [
      filler('08:30', `Neighbourhood walk and breakfast in ${name}`, 'Wander the lanes near your stay and breakfast where the locals do.', 2, 0, 'Start early to beat the heat and crowds.'),
      filler('08:00', 'Hands-on local cooking class', `Learn to cook ${food[0]} with a local family or chef.`, 3, 1500, 'Book a day ahead; most classes include lunch.'),
      filler('07:00', 'Sunrise photography walk', 'Capture the city in soft morning light, when streets are quiet.', 2, 0, 'Carry a light jacket for early mornings.'),
      filler('09:00', 'Slow morning and spa or wellness session', 'A rest morning so the rest of the trip stays enjoyable.', 2, 1200, 'Ask your hotel for a recommended local spa.'),
      filler('08:30', 'Local museum or heritage gallery', `Fill in the history and culture behind what you have seen in ${name}.`, 2, 100, 'Many museums close one day a week; check before you go.'),
    ],
    afternoon: [
      ...food.map((f) => filler('13:30', `Food trail: ${f}`, `Track down the best ${f} in town and taste it where it is made fresh.`, 2, 300, 'Busy stalls with high turnover are the safest bet.')),
      filler('14:00', 'Craft and souvenir shopping', 'Browse local handicrafts and textiles; bargaining is expected in markets.', 2, 0, 'Government emporiums have fixed, fair prices.'),
      filler('14:00', 'Free afternoon at leisure', 'Rest, swim or revisit a favourite spot at your own pace.', 3, 0, 'A good buffer for weather or travel delays.'),
    ],
    evening: [
      ...food.map((f) => filler('19:30', `Dinner: try ${f}`, `End the day at a well-reviewed local restaurant known for ${f}.`, 1.5, 0, 'Most restaurants are a short auto ride from the centre.')),
      filler('19:00', 'Rooftop dinner with a view', `Watch ${name} light up over a relaxed dinner.`, 2, 0, 'Reserve a table in peak season.'),
      filler('18:30', 'Evening market stroll', 'Street snacks, chai and people-watching as the city cools down.', 2, 0, 'Keep valuables in a front pocket in crowded markets.'),
    ],
  };
  const used = new Set();
  /** Next unused filler for a slot; once a pool runs out, items repeat with a "(day N)" suffix. */
  const nextFiller = (slot, dayNo) => {
    const fresh = pools[slot].find((f) => !used.has(f.title));
    const base = fresh || pools[slot][dayNo % pools[slot].length];
    const item = { ...base, title: fresh ? base.title : `${base.title} (day ${dayNo})` };
    used.add(item.title);
    return item;
  };

  const planDays = [];
  for (let i = 0; i < days; i++) {
    const isFirst = i === 0;
    const isLast = i === days - 1 && days > 1;
    const morning = [];
    const afternoon = [];
    const evening = [];
    let prevArea = null;

    if (isFirst) {
      morning.push({
        time: '09:00',
        title: `Arrive in ${destination.name} and check in`,
        description: 'Settle in, freshen up and have a relaxed local breakfast.',
        location: destination.name,
        durationHours: 2,
        estimatedCost: 0,
        travelTip: 'Pre-book an airport or station pickup, or use a prepaid taxi counter.',
      });
    } else {
      const big = take((a) => a.hours >= 4 && a.hours < 12);
      const m = big || take((a) => !evenings.includes(a)) || take(() => true);
      if (m) {
        morning.push(toActivity(m, '08:00', prevArea));
        prevArea = m.area;
      } else {
        morning.push(nextFiller('morning', i + 1));
      }
    }

    if (isLast) {
      afternoon.push({
        time: '13:00',
        title: 'Souvenir shopping and departure',
        description: `Pick up local specialities such as ${destination.foods[0]} and head out for your onward journey.`,
        location: destination.name,
        durationHours: 2,
        estimatedCost: 0,
        travelTip: 'Leave 2 hours before a flight or 1 hour before a train.',
      });
    } else {
      const a = take((x) => x.hours < 4 && !evenings.includes(x)) || take((x) => x.hours < 12);
      if (a) {
        afternoon.push(toActivity(a, '13:30', prevArea));
        prevArea = a.area;
      } else {
        afternoon.push(nextFiller('afternoon', i + 1));
      }
    }

    if (!isLast) {
      const e = take((x) => evenings.includes(x) && x.hours <= 3);
      if (e) {
        evening.push(toActivity(e, '18:00', prevArea));
      } else {
        evening.push(nextFiller('evening', i + 1));
      }
    }

    const titles = [...morning, ...afternoon].map((a) => a.title);
    planDays.push({
      day: i + 1,
      date: formatDate(startDate, i),
      theme: isFirst ? 'Arrival and first impressions' : isLast ? 'Final sights and departure' : titles[0] || 'Explore at your own pace',
      morning,
      afternoon,
      evening,
    });
  }

  const startMonth = new Date(startDate).getMonth() + 1;
  const inSeason = destination.bestMonths.includes(startMonth);

  return {
    summary: `A ${days}-day ${destination.name} trip built around ${interests.length ? interests.join(', ') : 'the top sights'}. ${destination.description}`,
    highlights: ranked.slice(0, 5).map((a) => a.name),
    days: planDays,
    tips: [
      'Carry a reusable water bottle and keep some cash for small vendors and autos.',
      'Book popular attractions online where possible to skip ticket queues.',
      'Use only registered taxis or app cabs, especially at night.',
      `Try the local food: ${destination.foods.join(', ')}.`,
      'Dress modestly when visiting temples and religious sites.',
      destination.bestTimeText,
    ],
    packingList: [
      'Comfortable walking shoes',
      'Sunscreen and sunglasses',
      'Light cotton clothing plus one layer for the evening',
      'Scarf or shawl for temple visits',
      'Power bank and charging cables',
      'Basic medicines and ORS sachets',
      'Copies of ID (Aadhaar / passport)',
    ],
    bestTimeNote: inSeason
      ? `Good timing: your dates fall in ${destination.name}'s recommended season.`
      : `Heads up: your dates fall outside the ideal season. ${destination.bestTimeText}`,
  };
}
