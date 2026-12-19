// Booking counter: fare estimates for trains, buses and rides between two places, plus a budget and a
// step-by-step journey plan. IRCTC, the bus operators and the ride apps publish no free fare feed (and
// IRCTC does not allow automated look-ups), so every fare here is worked out from published fare tables
// and government-notified rates, and labelled as an estimate with its source. Booking happens on the
// official sites, which the page links to.
import { destinations } from '../data/destinations.js';
import { TOWNS, NO_RAIL, ISLANDS } from '../data/journeyPlaces.js';
import { AIRPORTS } from '../data/airports.js';
import { INDIA_TOWNS } from '../data/indiaTowns.js';
import { estimateTripCost } from './budgetEstimator.js';

// ---------- Sources ----------

export const SOURCES = {
  railTable: {
    label: 'Indian Railways fare table, Trains at a Glance 2025 (Mail/Express basic fares, reservation and superfast charges)',
    url: 'https://indianrailways.gov.in/railwayboard/uploads/directorate/coaching/TAG_2025/Fares.pdf',
  },
  railJuly2025: {
    label: 'Ministry of Railways, fare revision from 1 July 2025 (+1 paisa/km non-AC, +2 paise/km AC, Mail/Express)',
    url: 'https://pib.gov.in/PressReleasePage.aspx?PRID=2140857',
  },
  railDec2025: {
    label: 'Ministry of Railways, fare revision from 26 December 2025 (+2 paise/km, Mail/Express)',
    url: 'https://pib.gov.in/PressReleasePage.aspx?PRID=2208532',
  },
  busState: {
    label: 'MSRTC fares from 25 January 2025: ordinary ₹11 and Shivneri AC ₹24 per 6 km stage (Free Press Journal), raised 13.56% from 18 July 2026',
    url: 'https://www.freepressjournal.in/mumbai/maharashtra-msrtc-bus-fares-hiked-by-1495-from-january-25-sta-approves-eco-friendly-bs-6-buses-and-e-bus-color-schemes',
  },
  busRoute: {
    label: 'Sample route check, Hyderabad–Vijayawada (about 275 km by road): APSRTC from ₹393, private non-AC ₹489–699, AC sleeper up to ₹1,280 (ixigo, December 2026)',
    url: 'https://www.ixigo.com/buses/hyderabad-vijayawada-sts',
  },
  bike: {
    label: 'Maharashtra State Transport Authority bike-taxi fare: ₹15 for the first 1.5 km, then ₹10.27 per km (September 2025)',
    url: 'https://www.lokmattimes.com/maharashtra/maharashtra-bike-taxi-fares-fixed-rs-15-for-15-km-ola-uber-rapido-get-provisional-licences-a525',
  },
  auto: {
    label: 'Bengaluru auto fare set by the transport authority: ₹36 for the first 2 km, then ₹18 per km (July 2025)',
    url: 'https://www.oneindia.com/bengaluru/auto-fare-hike-in-bengaluru-bike-taxi-crackdown-leaves-commuters-with-fewer-options-8179823.html',
  },
  cab: {
    label: 'Pune RTO fares for Ola, Uber and Rapido cabs: ₹21 per km non-AC, ₹25 per km AC (May 2025)',
    url: 'https://www.freepressjournal.in/pune/attention-punekars-check-out-ola-uber-rapido-cab-fares-per-kilometer-for-ac-and-non-ac-in-pune',
  },
  surge: {
    label: 'Motor Vehicle Aggregator Guidelines 2025: app fares may go up to 2 times the base fare at peak times',
    url: 'https://www.outlookbusiness.com/explainers/surge-pricing-explained-why-your-ola-uber-or-rapido-ride-might-cost-twice-as-much',
  },
  airTariff: {
    label: 'Air India domestic fare tariff, 14 December 2026 (base fares by route, before taxes and fees)',
    url: 'https://www.airindia.com/content/dam/air-india/pdfs/tariff/TARIFF-SHEET-AS-ON-14Dec26.pdf',
  },
  airFares: {
    label: 'Cheapest one-way fares seen on 17 domestic routes in 2025–26, for example Hyderabad–Vijayawada ₹2,351–3,009 and Hyderabad–Delhi ₹4,043–6,959 (The South First, December 2026)',
    url: 'https://thesouthfirst.com/beyond-south/this-is-awful-airfares-on-major-domestic-routes-jump-up-to-281-in-2026/',
  },
  outstation: {
    label: 'Outstation cab rates 2026: hatchback ₹9–12, sedan ₹10–17, Innova ₹18–22 per km; driver ₹300–400 a day; tolls and state tax extra (CabBazar, July 2026)',
    url: 'https://cabbazar.com/blog/how-much-does-an-outstation-cab-cost-in-india/',
  },
};

// ---------- Places ----------

/** Straight-line distance in km between two points (haversine). */
export function distanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const h = Math.sin(toRad(lat2 - lat1) / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(toRad(lng2 - lng1) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

const destinationPlaces = destinations.map((d) => ({
  id: d.slug,
  name: d.name,
  state: d.state,
  lat: d.coordinates.lat,
  lng: d.coordinates.lng,
  guide: true,
  noRail: NO_RAIL.has(d.slug),
  island: ISLANDS.has(d.slug),
}));
const townPlaces = TOWNS.map(([id, name, state, lat, lng]) => ({ id, name, state, lat, lng, guide: false, noRail: false, island: false, pop: 0 }));
// Every other town in India with about 1,000 people or more (GeoNames). Whether each has a railway station isn't known.
const geoTowns = INDIA_TOWNS.map(([id, name, state, lat, lng, pop]) => ({
  id, name, state, lat, lng, pop, guide: false, noRail: false, railUnknown: true, island: ['Andaman & Nicobar', 'Lakshadweep'].includes(state),
}));

export const PLACES = [...destinationPlaces, ...townPlaces, ...geoTowns].sort((a, b) => a.name.localeCompare(b.name));
const BY_ID = new Map(PLACES.map((p) => [p.id, p]));
export const findPlace = (id) => BY_ID.get(id) || null;

/** Straight-line distances are stretched to allow for the bends in real roads and railway lines. */
export const ROAD_FACTOR = 1.2;
export const RAIL_FACTOR = 1.22;

// ---------- Trains ----------

// Mail/Express basic fares (₹) at the end of each distance slab, from the Trains at a Glance 2025 table.
// Columns: second sitting (2S), sleeper (SL), AC chair car (CC), AC 3-tier (3A), AC 2-tier (2A), AC first (1A).
// AC 2-tier and AC first use the peak-season column.
const RAIL_TABLE = [
  [50, 30, 56, 211, 440, 625, 1059],
  [100, 49, 79, 211, 440, 625, 1059],
  [150, 64, 101, 211, 440, 625, 1059],
  [200, 76, 124, 286, 440, 625, 1059],
  [250, 93, 161, 337, 440, 625, 1059],
  [300, 107, 183, 382, 440, 625, 1059],
  [400, 134, 225, 474, 596, 852, 1447],
  [500, 160, 271, 565, 708, 1016, 1731],
  [600, 185, 319, 669, 842, 1205, 2037],
  [750, 221, 378, 790, 990, 1421, 2408],
  [1000, 273, 459, 956, 1196, 1723, 2935],
  [1250, 316, 528, 1098, 1363, 1975, 3369],
  [1500, 360, 596, 1236, 1532, 2225, 3803],
  [1750, 405, 664, 1375, 1700, 2474, 4237],
  [2000, 450, 732, 1513, 1868, 2724, 4672],
  [2500, 508, 824, 1694, 2075, 3045, 5233],
  [3000, 568, 915, 1871, 2282, 3367, 5793],
];

export const TRAIN_CLASSES = [
  { code: '2S', name: 'Second sitting', col: 1, minKm: 50, reservation: 15, superfast: 15, ac: false, note: 'Reserved bench seats. Cheapest; fine for day journeys.' },
  { code: 'SL', name: 'Sleeper', col: 2, minKm: 200, reservation: 20, superfast: 30, ac: false, note: 'Berths with fans. Best value for overnight trips.' },
  { code: 'CC', name: 'AC chair car', col: 3, minKm: 150, reservation: 40, superfast: 45, ac: true, note: 'AC seats on day trains such as Shatabdi and intercity expresses.' },
  { code: '3A', name: 'AC 3-tier', col: 4, minKm: 300, reservation: 40, superfast: 45, ac: true, note: 'AC berths, bedding included. The most popular AC class.' },
  { code: '2A', name: 'AC 2-tier', col: 5, minKm: 300, reservation: 50, superfast: 45, ac: true, note: 'Fewer berths per bay, with curtains. More space and quiet.' },
  { code: '1A', name: 'AC first class', col: 6, minKm: 300, reservation: 60, superfast: 75, ac: true, note: 'Lockable cabins. Only some trains have it.' },
];

// Increases since that table: +1 paisa/km non-AC and +2 paise/km AC (1 July 2025), then +2 paise/km on
// all Mail/Express classes (26 December 2025).
const NON_AC_INCREASE_PER_KM = 0.03;
const AC_INCREASE_PER_KM = 0.04;
const GST_AC = 0.05;

/** Basic fare for one class at a distance, interpolated between the table's slab ends. */
export function railBasicFare(col, km) {
  const t = RAIL_TABLE;
  if (km <= t[0][0]) return t[0][col];
  for (let i = 1; i < t.length; i += 1) {
    if (km <= t[i][0]) {
      const [d0, d1] = [t[i - 1][0], t[i][0]];
      const [f0, f1] = [t[i - 1][col], t[i][col]];
      return f0 + ((km - d0) / (d1 - d0)) * (f1 - f0);
    }
  }
  const [a, b] = [t.at(-2), t.at(-1)];
  return b[col] + ((km - b[0]) / (b[0] - a[0])) * (b[col] - a[col]);
}

const ceil5 = (n) => Math.ceil(n / 5) * 5;

/** One ticket's fare in a class: ordinary express (low) and superfast (high), with GST on AC classes. */
export function trainFare(cls, railKm) {
  const km = Math.max(railKm, cls.minKm);
  const basic = railBasicFare(cls.col, km) + km * (cls.ac ? AC_INCREASE_PER_KM : NON_AC_INCREASE_PER_KM);
  const gst = cls.ac ? 1 + GST_AC : 1;
  const low = ceil5((basic + cls.reservation) * gst);
  const high = ceil5((basic + cls.reservation + cls.superfast) * gst);
  return { low, high };
}

// ---------- Buses ----------

// ₹ per km per seat. Checked against the MSRTC per-stage fares and a live sample route (see SOURCES).
export const BUS_TYPES = [
  { code: 'govt', name: 'Government bus, ordinary or express', operators: 'APSRTC, TGSRTC, KSRTC, MSRTC and other state buses', perKm: [1.3, 2.1], minFare: 15 },
  { code: 'govt-ac', name: 'Government AC bus', operators: 'For example Indra, Garuda, Airavat, Shivneri', perKm: [2.0, 4.0], minFare: 35 },
  { code: 'private', name: 'Private bus, non-AC seater or sleeper', operators: 'Booked on redBus, AbhiBus and similar', perKm: [1.6, 2.6], minFare: 100 },
  { code: 'private-ac', name: 'Private AC sleeper', operators: 'Booked on redBus, AbhiBus and similar', perKm: [2.2, 4.6], minFare: 250 },
];

const round10 = (n) => Math.round(n / 10) * 10;

export function busFare(type, roadKm) {
  return {
    low: Math.max(type.minFare, round10(type.perKm[0] * roadKm)),
    high: Math.max(type.minFare, round10(type.perKm[1] * roadKm)),
  };
}

// ---------- Rides (Rapido, Uber, Ola) and outstation cabs ----------

export const CITY_RIDE_MAX_KM = 60;

export const CITY_RIDES = [
  { code: 'bike', name: 'Bike taxi', apps: 'Rapido, Uber Moto, Ola Bike', seats: 1, maxKm: 30, base: 15, baseKm: 1.5, perKm: 10.27, source: 'bike' },
  { code: 'auto', name: 'Auto', apps: 'Rapido, Uber, Ola, Namma Yatri', seats: 3, maxKm: 40, base: 36, baseKm: 2, perKm: 18, source: 'auto' },
  { code: 'cab', name: 'Cab (mini or sedan, AC)', apps: 'Uber, Ola, Rapido Cab', seats: 4, maxKm: CITY_RIDE_MAX_KM, base: 0, baseKm: 0, perKm: 25, source: 'cab' },
];

/** One vehicle's fare for a city ride: normal, and the most it may be at peak times (2x). */
export function cityRideFare(ride, km) {
  const normal = Math.round(ride.base + Math.max(0, km - ride.baseKm) * ride.perKm);
  return { low: normal, high: normal * 2 };
}

export const OUTSTATION_CABS = [
  { code: 'hatchback', name: 'Hatchback', seats: 4, perKm: [9, 12] },
  { code: 'sedan', name: 'Sedan', seats: 4, perKm: [10, 17] },
  { code: 'suv', name: 'SUV (Innova or similar)', seats: 6, perKm: [18, 22] },
];
const DRIVER_PER_DAY = [300, 400];
// Our own rough allowance for highway tolls, since they depend on the road taken.
const TOLL_PER_KM = [1, 2];
const MIN_BILLED_KM_PER_DAY = 250;

/** Whole-cab fare for an outstation trip, one way or return, with driver allowance and tolls. */
export function outstationFare(cab, roadKm, { returnTrip = false } = {}) {
  const drivenKm = roadKm * (returnTrip ? 2 : 1);
  const hours = drivenKm / 50;
  const days = Math.max(1, Math.ceil(hours / 10));
  // Round trips are billed with a daily minimum distance; one-way drops are billed on the distance itself.
  const billedKm = returnTrip ? Math.max(drivenKm, MIN_BILLED_KM_PER_DAY * days) : drivenKm;
  const driverDays = hours > 6 ? days : 0;
  const part = (i) => billedKm * cab.perKm[i] + driverDays * DRIVER_PER_DAY[i] + drivenKm * TOLL_PER_KM[i];
  return { low: round10(part(0)), high: round10(part(1)), billedKm: Math.round(billedKm), days };
}

// ---------- Flights ----------

// Economy one-way fare per person, all taxes in. Low: the cheapest fares when booked a few weeks ahead.
// High: the cheapest fare on busy dates or closer to the day. Fitted to the route fares in SOURCES.airFares;
// last-minute and festival fares can be far higher (Air India's own tariff allows much more).
export const AIR_FARE = { low: [2000, 2.0], high: [3000, 4.5] };
const round100 = (n) => Math.round(n / 100) * 100;
export function flightFare(airKm) {
  return {
    low: round100(AIR_FARE.low[0] + AIR_FARE.low[1] * airKm),
    high: round100(AIR_FARE.high[0] + AIR_FARE.high[1] * airKm),
  };
}
export const MIN_FLIGHT_KM = 200;
const AIRPORT_CHECK_IN_HOURS = 2; // reach 1.5 h early, and time to collect bags at the other end
const AIR_SPEED = 700;

export function nearestAirport(place) {
  let best = null;
  for (const ap of AIRPORTS) {
    const km = distanceKm(place.lat, place.lng, ap.lat, ap.lng);
    if (!best || km < best.km) best = { ...ap, km };
  }
  return { code: best.code, name: best.name, hub: best.hub, lat: best.lat, lng: best.lng, roadKm: Math.max(1, Math.round(best.km * ROAD_FACTOR)) };
}

/** Cab fare for one car between a place and its airport: city rates near town, outstation rates further out. */
function airportCab(roadKm) {
  if (roadKm <= CITY_RIDE_MAX_KM) return cityRideFare(CITY_RIDES.find((r) => r.code === 'cab'), roadKm);
  const f = outstationFare(OUTSTATION_CABS.find((c) => c.code === 'sedan'), roadKm);
  return { low: f.low, high: f.high };
}

// ---------- Times ----------

// Average speeds in km/h, stops included. Short trips between nearby towns run through town traffic,
// so road vehicles are slower there; a bus is always a little slower than a car over the same road.
const SPEED = {
  train: 55,
  bus: (km) => (km <= CITY_RIDE_MAX_KM ? 30 : 45),
  cab: (km) => (km <= CITY_RIDE_MAX_KM ? 36 : 55),
};
SPEED.city = SPEED.cab;
const speedFor = (mode, km) => (typeof SPEED[mode] === 'function' ? SPEED[mode](km) : SPEED[mode]);
export const hoursFor = (mode, km) =>
  Math.max(0.25, km / speedFor(mode, km) + (mode === 'cab' && km > 250 ? Math.floor(km / 250) * 0.5 : 0));

// ---------- The whole estimate ----------

// Home to the station or bus stand, and from it to the stay. Shorter for short hops between nearby towns.
const localLegKm = (roadKm) => (roadKm <= CITY_RIDE_MAX_KM ? 3 : 6);

function vehiclesFor(seats, travellers) {
  return Math.ceil(travellers / seats);
}

function range(perPersonOrVehicle, count) {
  return { low: perPersonOrVehicle.low * count, high: perPersonOrVehicle.high * count };
}

const mid = (r) => (r.low + r.high) / 2;

/**
 * @param {object} p
 * @param {string} p.from   place id
 * @param {string} p.to     place id
 * @param {number} p.travellers
 * @param {boolean} [p.returnTrip]
 * @param {number} [p.budget]   whole group, whole trip
 * @param {number} [p.days]     days at the destination, for the stay-and-food part of the budget
 */
export function planJourney({ from, to, travellers = 1, returnTrip = false, budget, days = 0 }) {
  const a = findPlace(from);
  const b = findPlace(to);
  if (!a || !b) return { error: 'Choose both places from the list.' };
  if (a.id === b.id) return { error: 'Choose two different places.' };

  const straightKm = distanceKm(a.lat, a.lng, b.lat, b.lng);
  const roadKm = Math.max(1, Math.round(straightKm * ROAD_FACTOR));
  const railKm = Math.max(1, Math.round(straightKm * RAIL_FACTOR));
  const legs = returnTrip ? 2 : 1;
  const island = a.island || b.island;

  const result = {
    from: brief(a),
    to: brief(b),
    travellers,
    returnTrip,
    distance: { straightKm: Math.round(straightKm), roadKm, railKm },
    island,
    trains: null,
    buses: null,
    cityRides: null,
    outstation: null,
    flights: null,
    options: [],
    plans: [],
    journeySteps: [],
    tips: [],
    sources: [],
  };

  // Flights, between each place's nearest airport.
  const apA = nearestAirport(a);
  const apB = nearestAirport(b);
  const airKm = Math.round(distanceKm(apA.lat, apA.lng, apB.lat, apB.lng));
  if (apA.code !== apB.code && airKm >= MIN_FLIGHT_KM) {
    const each = flightFare(airKm);
    const flyHours = airKm / AIR_SPEED + 0.4;
    const cars = vehiclesFor(4, travellers);
    const toAirport = airportCab(apA.roadKm);
    const fromAirport = airportCab(apB.roadKm);
    const transfers = { low: (toAirport.low + fromAirport.low) * cars * legs, high: (toAirport.high + fromAirport.high) * cars * legs };
    const hours = hoursFor('cab', apA.roadKm) + AIRPORT_CHECK_IN_HOURS + flyHours + hoursFor('cab', apB.roadKm);
    result.flights = {
      km: airKm,
      from: apA,
      to: apB,
      flyHours,
      hours,
      direct: apA.hub || apB.hub,
      perPerson: each,
      tickets: range(each, travellers * legs),
      transfers,
      cars,
      total: { low: each.low * travellers * legs + transfers.low, high: each.high * travellers * legs + transfers.high },
      airlines: [
        ['IndiGo', 'https://www.goindigo.in/'],
        ['Air India', 'https://www.airindia.com/'],
        ['Air India Express', 'https://www.airindiaexpress.com/'],
        ['Akasa Air', 'https://www.akasaair.com/'],
        ['SpiceJet', 'https://www.spicejet.com/'],
      ],
    };
    result.sources.push(SOURCES.airTariff, SOURCES.airFares);
  }

  if (island) {
    const which = a.island ? a : b;
    result.tips.push(`${which.name} has no road or rail link to the mainland. You reach it by flight${result.flights ? '' : ' or ship'}; ships are not priced here.`);
    if (result.flights) {
      const f = result.flights;
      result.options = [{ mode: 'flight', key: 'flight', label: `Flight, ${f.from.name} to ${f.to.name}`, hours: f.hours, travel: f.tickets, local: f.transfers, total: f.total, perPerson: { low: Math.round(f.total.low / travellers), high: Math.round(f.total.high / travellers) }, comfort: 5, doorToDoor: true }];
      result.plans = buildPlans(result.options, { travellers, budget, stay: stayFor(b, days, travellers) });
      if (days > 0) result.stay = { days, byStyle: stayFor(b, days, travellers), guideDestination: Boolean(destinations.find((d) => d.slug === b.id)) };
      result.journeySteps = buildSteps(result, result.options);
    }
    return result;
  }

  // Trains
  if (railKm >= 40) {
    const railNote = [a, b].filter((p) => p.noRail).map((p) => p.name);
    result.trains = {
      km: railKm,
      hours: hoursFor('train', railKm),
      lastStretchByRoad: railNote,
      classes: TRAIN_CLASSES.filter((c) => !(c.code === 'CC' && railKm > 800)).map((c) => {
        const each = trainFare(c, railKm);
        return { code: c.code, name: c.name, note: c.note, perPerson: each, total: range(each, travellers * legs) };
      }),
      bookUrl: 'https://www.irctc.co.in/nget/train-search',
    };
    result.sources.push(SOURCES.railTable, SOURCES.railJuly2025, SOURCES.railDec2025);
  }

  // Buses
  if (roadKm >= 15) {
    result.buses = {
      km: roadKm,
      hours: hoursFor('bus', roadKm),
      // Sleeper buses only run on longer routes.
      types: BUS_TYPES.filter((t) => !(t.code === 'govt' && roadKm > 900) && !(t.code === 'private-ac' && roadKm < 150)).map((t) => {
        const each = busFare(t, roadKm);
        return { code: t.code, name: t.name, operators: t.operators, perPerson: each, total: range(each, travellers * legs) };
      }),
      bookUrl: 'https://www.redbus.in/',
    };
    result.sources.push(SOURCES.busState, SOURCES.busRoute);
  }

  // City rides for short trips, outstation cabs for longer ones
  if (roadKm <= CITY_RIDE_MAX_KM) {
    result.cityRides = {
      km: roadKm,
      hours: hoursFor('city', roadKm),
      rides: CITY_RIDES.filter((r) => roadKm <= r.maxKm).map((r) => {
        const vehicles = vehiclesFor(r.seats, travellers);
        const each = cityRideFare(r, roadKm);
        return { code: r.code, name: r.name, apps: r.apps, vehicles, perVehicle: each, total: range(each, vehicles * legs) };
      }),
    };
    result.sources.push(SOURCES.bike, SOURCES.auto, SOURCES.cab, SOURCES.surge);
  }
  if (roadKm >= 40) {
    result.outstation = {
      km: roadKm,
      hours: hoursFor('cab', roadKm),
      cabs: OUTSTATION_CABS.map((c) => {
        const vehicles = vehiclesFor(c.seats, travellers);
        const each = outstationFare(c, roadKm, { returnTrip });
        return { code: c.code, name: c.name, seats: c.seats, vehicles, perVehicle: each, total: range(each, vehicles), billedKm: each.billedKm };
      }),
    };
    result.sources.push(SOURCES.outstation);
  }

  // Getting to the station or bus stand and from it, by auto, at both ends and on both legs.
  const autoRide = CITY_RIDES.find((r) => r.code === 'auto');
  const localEach = cityRideFare(autoRide, localLegKm(roadKm));
  const autos = vehiclesFor(autoRide.seats, travellers);
  const localTotal = { low: localEach.low * autos * 2 * legs, high: Math.round(localEach.low * 1.5) * autos * 2 * legs };
  if (!result.sources.includes(SOURCES.auto)) result.sources.push(SOURCES.auto);

  // Every way to go, comparable by total cost for the group.
  const opts = [];
  for (const c of result.trains?.classes || []) {
    opts.push({ mode: 'train', key: `train-${c.code}`, label: `Train, ${c.name}`, hours: result.trains.hours, travel: c.total, local: localTotal, comfort: { '2S': 1, SL: 2, CC: 3, '3A': 4, '2A': 5, '1A': 6 }[c.code] });
  }
  for (const t of result.buses?.types || []) {
    opts.push({ mode: 'bus', key: `bus-${t.code}`, label: t.name, hours: result.buses.hours, travel: t.total, local: localTotal, comfort: { govt: 1, private: 2, 'govt-ac': 3, 'private-ac': 4 }[t.code] });
  }
  for (const r of result.cityRides?.rides || []) {
    opts.push({ mode: 'ride', key: `ride-${r.code}`, label: `${r.name} (${r.apps})`, hours: result.cityRides.hours, travel: r.total, local: { low: 0, high: 0 }, comfort: { bike: 1, auto: 2, cab: 4 }[r.code], doorToDoor: true });
  }
  for (const c of result.outstation?.cabs || []) {
    opts.push({ mode: 'cab', key: `cab-${c.code}`, label: `Outstation cab, ${c.name}`, hours: result.outstation.hours, travel: c.total, local: { low: 0, high: 0 }, comfort: { hatchback: 3, sedan: 4, suv: 5 }[c.code], doorToDoor: true });
  }
  if (result.flights) {
    const f = result.flights;
    opts.push({ mode: 'flight', key: 'flight', label: `Flight, ${f.from.name} to ${f.to.name}`, hours: f.hours, travel: f.tickets, local: f.transfers, comfort: 5, doorToDoor: true });
  }
  for (const o of opts) {
    o.total = { low: o.travel.low + o.local.low, high: o.travel.high + o.local.high };
    o.perPerson = { low: Math.round(o.total.low / travellers), high: Math.round(o.total.high / travellers) };
  }
  opts.sort((x, y) => mid(x.total) - mid(y.total));
  result.options = opts;

  // Stay and food at the destination, from the site's budget estimator, when days are given.
  const stay = stayFor(b, days, travellers);
  if (stay) result.stay = { days, byStyle: stay, guideDestination: Boolean(destinations.find((d) => d.slug === b.id)) };

  result.plans = buildPlans(opts, { travellers, budget, stay });
  result.journeySteps = buildSteps(result, opts);
  result.tips = buildTips(result, { travellers });
  return result;
}

/** Stay, food and sightseeing at the destination for each travel style, from the site's budget estimator. */
function stayFor(place, days, travellers) {
  if (!(days > 0)) return null;
  const dest = destinations.find((d) => d.slug === place.id);
  const stay = {};
  for (const style of ['budget', 'standard', 'luxury']) {
    const br = estimateTripCost({ destination: dest, days, travellers, travelStyle: style }).breakdown;
    stay[style] = br.accommodation + br.food + br.sightseeing;
  }
  return stay;
}

const brief = (p) => ({ id: p.id, name: p.name, state: p.state, guide: p.guide, noRail: p.noRail, railUnknown: Boolean(p.railUnknown) });

/** Three friendly plans: the cheapest, the best value (comfortable enough, still cheap) and the most comfortable. */
function buildPlans(opts, { travellers, budget, stay }) {
  if (!opts.length) return [];
  const saver = opts[0];
  // Best value: the cheapest option a step more comfortable than the saver, if the route has one.
  const valuePick = opts.find((o) => o.comfort > saver.comfort && o.comfort <= 4) || saver;
  const comfortPick = [...opts].sort((x, y) => y.comfort - x.comfort || mid(x.total) - mid(y.total))[0];
  const fastest = [...opts].sort((x, y) => x.hours - y.hours || mid(x.total) - mid(y.total))[0];

  const picks = [
    ['saver', 'Saver', 'The lowest cost for your group.', saver, 'budget'],
    ['value', 'Best value', 'A step more comfortable for a little more.', valuePick, 'standard'],
    ['comfort', 'Comfort', 'The most comfortable way on this route.', comfortPick, 'luxury'],
    ['fastest', 'Fastest', 'The quickest way, door to door.', fastest, 'standard'],
  ];
  const seen = new Set();
  return picks
    .filter(([, , , o]) => {
      if (seen.has(o.key)) return false;
      seen.add(o.key);
      return true;
    })
    .map(([key, title, blurb, o, style]) => {
      const stayCost = stay ? stay[style] : 0;
      const total = { low: o.total.low + stayCost, high: o.total.high + stayCost };
      let status = 'unknown';
      if (budget) {
        if (total.high <= budget * 0.9) status = 'within';
        else if (total.low <= budget) status = 'tight';
        else status = 'over';
      }
      return {
        key,
        title,
        blurb,
        option: o.key,
        label: o.label,
        hours: o.hours,
        travel: o.total,
        stayStyle: stay ? style : null,
        stay: stayCost,
        total,
        perPerson: { low: Math.round(total.low / travellers), high: Math.round(total.high / travellers) },
        status,
        left: budget ? { low: budget - total.high, high: budget - total.low } : null,
      };
    });
}

function buildSteps(r, opts) {
  const best = opts.find((o) => o.mode === 'train') || opts.find((o) => o.mode === 'bus') || opts[0];
  if (!best) return [];
  const steps = [];
  const fmtH = (h) => formatHours(h);
  if (best.mode === 'flight') {
    const f = r.flights;
    steps.push({ title: `Leave ${r.from.name}`, detail: `A cab to ${f.from.name} airport (${f.from.code}), about ${f.from.roadKm} km. Reach 1 hour 30 minutes before the flight.` });
    steps.push({ title: 'Fly', detail: `About ${fmtH(f.flyHours)} in the air for roughly ${f.km} km.${f.direct ? '' : ' Between two smaller airports you may need to change flights at a big city.'}` });
    steps.push({
      title: `Arrive in ${r.to.name}`,
      detail: r.island ? `From ${f.to.name} airport (${f.to.code}), go on by cab or ferry to where you stay.` : `A cab from ${f.to.name} airport (${f.to.code}) to your stay, about ${f.to.roadKm} km.`,
    });
  } else if (best.mode === 'train' || best.mode === 'bus') {
    const hub = best.mode === 'train' ? 'railway station' : 'bus stand';
    steps.push({ title: `Leave ${r.from.name}`, detail: `Take an auto or bike taxi to the ${r.from.name} ${hub} (about ${localLegKm(r.distance.roadKm)} km). Reach 30 minutes before departure.` });
    if (best.mode === 'train' && r.trains.lastStretchByRoad.length) {
      steps.push({ title: 'Train to the nearest big station', detail: `${r.trains.lastStretchByRoad.join(' and ')} ${r.trains.lastStretchByRoad.length > 1 ? 'have' : 'has'} no railway station of its own, so book to the nearest large station and do the last stretch by bus or cab.` });
    }
    steps.push({ title: best.mode === 'train' ? 'On the train' : 'On the bus', detail: `About ${fmtH(best.hours)} for roughly ${best.mode === 'train' ? r.distance.railKm : r.distance.roadKm} km.${best.hours >= 8 ? ' An overnight departure saves a night’s stay.' : ''}` });
    steps.push({ title: `Arrive in ${r.to.name}`, detail: `An auto, bike taxi or cab from the ${hub} to your stay.` });
  } else {
    steps.push({ title: `Leave ${r.from.name}`, detail: `${best.label}, door to door, about ${fmtH(best.hours)} for roughly ${r.distance.roadKm} km.` });
    steps.push({ title: `Arrive in ${r.to.name}`, detail: 'Drivers can take you straight to your stay.' });
  }
  if (r.returnTrip) steps.push({ title: 'Coming back', detail: 'The same way in reverse. Book the return when you book the outward trip, as trains fill up early.' });
  return steps;
}

function buildTips(r, { travellers }) {
  const tips = [];
  if (r.trains && (r.from.railUnknown || r.to.railUnknown)) {
    const towns = [r.from, r.to].filter((p) => p.railUnknown).map((p) => p.name).join(' and ');
    tips.push(`Not every town has a railway station. If ${towns} has none, book the train to the nearest big station and take a bus or auto for the last stretch.`);
  }
  if (r.trains) {
    tips.push('Train tickets open for booking 60 days ahead. Tatkal tickets open the day before travel, at 10 AM for AC classes and 11 AM for sleeper, and need an Aadhaar-verified IRCTC account.');
    tips.push('Rajdhani, Shatabdi, Vande Bharat and similar premium trains cost more than these Mail/Express fares, and usually include meals.');
  }
  if (r.buses) tips.push('Bus fares go up on weekends and festival days. Government buses often give discounts to senior citizens and children.');
  if (r.cityRides) tips.push('Ride apps can charge up to twice their usual fare at busy times. Compare two apps before you book.');
  if (r.flights) tips.push('Flight prices change by the hour. Booking 3 to 6 weeks ahead and avoiding festival dates usually gets the lower fares; checked-in bags can cost extra on the cheapest tickets.');
  if (r.outstation && travellers >= 3) tips.push(`With ${travellers} people, an outstation cab can cost about the same per person as AC train or bus seats, and it goes door to door.`);
  return tips;
}

export function formatHours(h) {
  const total = Math.round(h * 4) / 4; // to the quarter hour
  const hrs = Math.floor(total);
  const mins = Math.round((total - hrs) * 60);
  if (!hrs) return `${mins} min`;
  return mins ? `${hrs} h ${mins} min` : `${hrs} h`;
}
