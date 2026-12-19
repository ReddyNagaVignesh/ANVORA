import {
  Sparkles, Wallet, MessageCircle, Map, Hotel, UtensilsCrossed,
  CalendarDays, Gem, CloudSun, Languages, ShieldAlert, Ticket,
} from 'lucide-react';

// The 11 product modules. `live: true` once a module is built and tested;
// unbuilt modules render a "coming soon" page so every link works.
export const MODULES = [
  { id: 1, slug: 'trip-generator', path: '/plan', name: 'AI Trip Generator', short: 'Plan a Trip', icon: Sparkles, live: true,
    blurb: 'Tell us where, when and your budget. Get a complete day-by-day plan in seconds.' },
  { id: 2, slug: 'budget', path: '/budget', name: 'Smart Budget Planner', short: 'Budget', icon: Wallet, live: true,
    blurb: 'Estimate transport, stays, food, sightseeing and shopping, then tune it to your budget.' },
  { id: 3, slug: 'assistant', path: '/assistant', name: 'AI Travel Assistant', short: 'Assistant', icon: MessageCircle, live: true,
    blurb: 'Ask about destinations, best times, food, costs and safety.' },
  { id: 4, slug: 'map', path: '/map', name: 'Interactive Travel Map', short: 'Map', icon: Map, live: true,
    blurb: 'Explore beaches, temples, mountains and heritage sites on a live map of India.' },
  { id: 5, slug: 'hotels', path: '/hotels', name: 'Hotels and Stays', short: 'Hotels', icon: Hotel, live: true,
    blurb: 'Real places to stay near the centre, with nightly cost estimates and links to live prices.' },
  { id: 6, slug: 'food', path: '/food', name: 'Food Explorer', short: 'Food', icon: UtensilsCrossed, live: true,
    blurb: 'Discover the regional dishes and restaurants each destination is famous for.' },
  { id: 7, slug: 'itineraries', path: '/itineraries', name: 'My Itineraries', short: 'Itineraries', icon: CalendarDays, live: true,
    blurb: 'Edit your saved day-by-day plans, reorder stops and print them as a PDF.' },
  { id: 8, slug: 'hidden-gems', path: '/hidden-gems', name: 'Hidden Gems', short: 'Hidden Gems', icon: Gem, live: true,
    blurb: 'Quieter viewpoints, waterfalls and ruins mapped by locals, away from the top-ten lists.' },
  { id: 9, slug: 'weather', path: '/weather', name: 'Weather and Best Time', short: 'Weather', icon: CloudSun, live: true,
    blurb: 'Live forecast, last year month by month, and the best months to go.' },
  { id: 10, slug: 'phrases', path: '/phrases', name: 'Language Assistant', short: 'Phrases', icon: Languages, live: true,
    blurb: 'Phrases in all 22 Indian languages with English meanings, plus a translator.' },
  { id: 11, slug: 'safety', path: '/safety', name: 'Travel Safety', short: 'Safety', icon: ShieldAlert, live: true,
    blurb: 'Emergency numbers, nearby hospitals and police, and practical safety advice.' },
  { id: 12, slug: 'booking', path: '/booking', name: 'Booking Counter', short: 'Booking', icon: Ticket, live: true,
    blurb: 'Train, bus, cab and bike taxi fares between two places, with a budget plan, a step-by-step journey and links to book.' },
];

export const INTERESTS = [
  { value: 'heritage', label: 'Heritage' },
  { value: 'culture', label: 'Culture' },
  { value: 'spiritual', label: 'Spiritual' },
  { value: 'nature', label: 'Nature' },
  { value: 'beaches', label: 'Beaches' },
  { value: 'adventure', label: 'Adventure' },
  { value: 'food', label: 'Food' },
  { value: 'shopping', label: 'Shopping' },
  { value: 'nightlife', label: 'Nightlife' },
  { value: 'wellness', label: 'Wellness' },
  { value: 'photography', label: 'Photography' },
];

export const CATEGORIES = [
  { value: 'heritage', label: 'Heritage', image: 'photo-1564507592333-c60657eea523' },
  { value: 'beach', label: 'Beaches', image: 'photo-1512343879784-a960bf40e7f2' },
  { value: 'mountain', label: 'Mountains', image: 'photo-1581793745862-99fde7fa73d2' },
  { value: 'spiritual', label: 'Spiritual', image: 'photo-1561359313-0639aad49ca6' },
  { value: 'nature', label: 'Nature', image: 'photo-1696027356970-b1527cc0d33c' },
  { value: 'adventure', label: 'Adventure', image: 'photo-1626621341517-bbf3d9990a23' },
  { value: 'city', label: 'Cities', image: 'photo-1570168007204-dfb528c6958f' },
  { value: 'food', label: 'Food Trails', image: 'photo-1588096344356-9b497caeeb64' },
];

export const unsplash = (id, w = 800) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=75`;

export const formatINR = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0);
