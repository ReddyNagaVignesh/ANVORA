// What search engines and link previews see for each public page: the title in the browser tab,
// the short description under the link in Google, and the page's one official address (canonical).
// Used by the app (components/SeoTags.jsx) and at build time (scripts/prerender.mjs, scripts/build-seo.mjs),
// so keep this file plain JavaScript with no imports.

export const SITE_URL = 'https://anvora-web-beta.vercel.app';
export const SITE_NAME = 'ANVORA';
export const DEFAULT_TITLE = 'ANVORA: plan trips across India';
export const DEFAULT_DESCRIPTION =
  'Plan trips across India with day-by-day itineraries, budgets, weather, food, stays, phrases and safety advice for 129 destinations.';
export const SHARE_IMAGE = 'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1200&h=630&q=80';

// Public pages, in the order they appear in the sitemap. `title` matches what the page itself sets.
export const PAGES = [
  { path: '/', title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION, priority: '1.0' },
  { path: '/explore', title: 'Explore India', description: 'Search 129 places across India by state, attraction, kind of trip and the month you want to travel.', priority: '0.9' },
  { path: '/plan', title: 'AI Trip Generator', description: 'Tell ANVORA where, when and your budget, and get a day-by-day India trip plan with morning, afternoon and evening, and costs.', priority: '0.9' },
  { path: '/budget', title: 'Budget planner', description: 'Estimate what an India trip costs: transport, stays, food, sightseeing and shopping, compared across budget, standard and luxury.', priority: '0.8' },
  { path: '/booking', title: 'Booking counter', description: 'Train, bus, cab and bike taxi fares between two places in India side by side, with a budget plan, a step-by-step journey and links to book.', priority: '0.8' },
  { path: '/assistant', title: 'Travel assistant', description: 'Ask about Indian destinations, the best time to go, food, costs and safety, and get a straight answer.', priority: '0.7' },
  { path: '/map', title: 'Interactive Travel Map', description: 'A map of India’s beaches, temples, mountains and heritage sites, coloured by the kind of trip. Start a plan from any place.', priority: '0.7' },
  { path: '/weather', title: 'Weather and best time', description: 'Live 7-day forecast, last year month by month, and the best months to visit places across India.', priority: '0.7' },
  { path: '/food', title: 'Food explorer', description: 'The dishes each Indian destination is known for, and real restaurants and cafés near the centre.', priority: '0.7' },
  { path: '/hotels', title: 'Hotels and stays', description: 'Real places to stay across India, closest to the centre first, with nightly cost estimates and links to live prices.', priority: '0.7' },
  { path: '/hidden-gems', title: 'Hidden gems', description: 'Quieter viewpoints, waterfalls, ruins and gardens near Indian destinations, mapped by locals, away from the top-ten lists.', priority: '0.6' },
  { path: '/phrases', title: 'Language assistant', description: 'Travel phrases in all 22 of India’s scheduled languages, in their own scripts with easy pronunciation and English meanings, plus a translator.', priority: '0.7' },
  { path: '/safety', title: 'Travel safety', description: 'India’s emergency helplines, and real hospitals, police stations and pharmacies near where you’ll be.', priority: '0.6' },
  { path: '/walkthrough', title: 'Walkthrough video', description: 'A two-minute video tour of ANVORA and the six everyday travel problems it solves for people exploring India.', priority: '0.5' },
  { path: '/about', title: 'About', description: 'ANVORA is a trip planner for India: plans, costs and local know-how, with every number traceable to where it came from.', priority: '0.4' },
  { path: '/contact', title: 'Contact', description: 'Questions, corrections or ideas for new destinations? Write to the ANVORA team.', priority: '0.3' },
  { path: '/privacy', title: 'Privacy policy', description: 'What ANVORA collects, why, and who else sees it, in plain words.', priority: '0.3' },
];

// Pages that show one destination, chosen by ?destination=slug. Each destination gets its own address
// in the sitemap, with its own title and description.
export const DESTINATION_PAGES = {
  '/weather': {
    title: (d) => `Best time to visit ${d.name}: weather`,
    description: (d) => `When to visit ${d.name}, ${d.state}: the best months, last year month by month, and the live 7-day forecast. ${d.bestTimeText || ''}`.trim(),
  },
  '/food': {
    title: (d) => `What to eat in ${d.name}`,
    description: (d) => `${d.name}, ${d.state} is known for ${listOf(d.foods)}. See the local dishes and real restaurants and cafés near the centre.`,
  },
};

// Pages that need an account or are personal: search engines are asked not to list them.
export const PRIVATE_PATHS = ['/login', '/dashboard', '/trips', '/itineraries'];

export const isPrivatePath = (path) => PRIVATE_PATHS.some((p) => path === p || path.startsWith(`${p}/`));

export const fullTitle = (title) => (!title || title === DEFAULT_TITLE ? DEFAULT_TITLE : `${title} · ${SITE_NAME}`);

export function listOf(items = []) {
  const xs = items.slice(0, 3);
  if (xs.length <= 1) return xs[0] || 'its local food';
  return `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
}

/** Trims a description to about what Google shows (155 characters), at a word break. */
export function clip(text, max = 158) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}
