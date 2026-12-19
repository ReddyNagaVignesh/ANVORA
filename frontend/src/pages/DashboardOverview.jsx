import { Link } from 'react-router-dom';
import {
  ArrowRight, CalendarDays, Users, MapPin, CloudSun, Languages, ShieldAlert, Hotel, Ticket, UtensilsCrossed,
  Pencil, LogOut, Sparkles, Compass, Check, Circle,
} from 'lucide-react';
import SmartImage from '../components/SmartImage.jsx';
import { INTERESTS, formatINR } from '../config/modules.js';

// Shared bits for the dashboard pages.

export const fmt = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const fmtShort = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY_MS = 86_400_000;

export const STYLES = [
  { value: 'budget', label: 'Budget', hint: 'Hostels, trains' },
  { value: 'standard', label: 'Standard', hint: '3★ hotels' },
  { value: 'luxury', label: 'Luxury', hint: 'Premium stays' },
];

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

/** A date-only value (YYYY-MM-DD or ISO) as local midnight, so "today" comparisons don't shift by time zone. */
const day = (d) => {
  const s = String(d).slice(0, 10);
  const [y, m, dd] = s.split('-').map(Number);
  return new Date(y, m - 1, dd);
};
export const tripDays = (t) => Math.round((day(t.endDate) - day(t.startDate)) / DAY_MS) + 1;

// Profile interests use the trip planner's words; guide places use their own categories.
const INTEREST_CATEGORIES = {
  heritage: ['heritage'],
  culture: ['heritage', 'city', 'food'],
  spiritual: ['spiritual'],
  nature: ['nature', 'mountain'],
  beaches: ['beach'],
  adventure: ['adventure', 'mountain'],
  food: ['food'],
  shopping: ['city'],
  nightlife: ['nightlife', 'city'],
  wellness: ['spiritual', 'nature'],
  photography: ['nature', 'mountain', 'heritage'],
};
const interestLabel = (v) => INTERESTS.find((i) => i.value === v)?.label || v;

/** Works out everything the overview shows from the saved trips and the guide's places. */
export function summarise(trips, destinations, user) {
  const today = new Date(new Date().toDateString());
  const bySlug = new Map(destinations.map((d) => [d.slug, d]));
  const placeOf = (t) => (t.destination?.slug && bySlug.get(t.destination.slug)) || null;

  const upcoming = trips.filter((t) => day(t.endDate) >= today).sort((a, b) => day(a.startDate) - day(b.startDate));
  const past = trips.filter((t) => day(t.endDate) < today).sort((a, b) => day(b.endDate) - day(a.endDate));
  const next = upcoming[0] || null;

  const travelDays = trips.reduce((s, t) => s + tripDays(t), 0);
  const spend = trips.reduce((s, t) => s + (t.plan?.budgetBreakdown?.total || 0), 0);
  const personDays = trips.reduce((s, t) => s + tripDays(t) * (t.travellers || 1), 0);

  const states = new Map();
  const regions = new Map();
  const planned = new Set();
  for (const t of trips) {
    const d = placeOf(t);
    if (!d) continue;
    planned.add(d.slug);
    states.set(d.state, (states.get(d.state) || 0) + 1);
    if (d.region) regions.set(d.region, (regions.get(d.region) || 0) + 1);
  }

  return {
    upcoming,
    past,
    next,
    nextPlace: next ? placeOf(next) : null,
    travelDays,
    spend,
    perPersonDay: personDays ? spend / personDays : 0,
    states,
    regions,
    plannedSlugs: planned,
    guideTotal: destinations.length,
    recent: [...trips].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 4),
    picks: pickPlaces(destinations, planned, user),
  };
}

/** Guide places that match the person's interests and are at their best this month, leaving out ones already planned. */
function pickPlaces(destinations, planned, user) {
  const month = new Date().getMonth() + 1;
  const interests = user.preferences?.interests || [];
  const home = (user.homeCity || '').trim().toLowerCase();
  const style = user.preferences?.travelStyle || 'standard';
  return destinations
    .filter((d) => !planned.has(d.slug) && d.name.toLowerCase() !== home)
    .map((d) => {
      const matched = interests.filter((i) => (INTEREST_CATEGORIES[i] || []).some((c) => d.categories.includes(c)));
      const inSeason = (d.bestMonths || []).includes(month);
      const score = matched.length * 2 + (inSeason ? 3 : 0) + Number(d.rating || 0) / 5;
      return { d, matched, inSeason, score, perDay: d.costPerDay?.[style] };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);
}

/** What makes a profile complete, in the order the checklist shows it. */
export function profileChecks(user, trips) {
  return [
    { done: Boolean(user.name?.trim()), label: 'Your name' },
    { done: Boolean(user.homeCity?.trim()), label: 'Your home city', tab: 'profile' },
    { done: (user.preferences?.interests || []).length > 0, label: 'What you like to do', tab: 'profile' },
    { done: trips.length > 0, label: 'Your first trip', to: '/plan' },
  ];
}

export function Avatar({ user, size = 'size-24 text-3xl' }) {
  return user.avatar ? (
    <img src={user.avatar} alt="" referrerPolicy="no-referrer" className={`${size} rounded-full object-cover`} />
  ) : (
    <span className={`grid ${size} place-items-center rounded-full bg-ink-900 font-display text-sand-50 dark:bg-sand-100 dark:text-ink-950`} aria-hidden="true">
      {initials(user.name)}
    </span>
  );
}

export default function Overview({ user, trips, destinations, loadingPlaces, onTab, onSignOut }) {
  const s = summarise(trips, destinations, user);
  const checks = profileChecks(user, trips);
  const done = checks.filter((c) => c.done).length;
  const style = STYLES.find((x) => x.value === (user.preferences?.travelStyle || 'standard'));
  const interests = user.preferences?.interests || [];

  return (
    <div className="grid gap-8 lg:grid-cols-[20rem_1fr]">
      {/* Profile card */}
      <aside className="space-y-6 lg:self-start">
        <section className="card p-6" aria-labelledby="profile-card-name">
          <div className="flex items-center gap-4 lg:flex-col lg:text-center">
            <Avatar user={user} size="size-20 text-3xl lg:size-24" />
            <div className="min-w-0">
              <p id="profile-card-name" className="font-display text-2xl text-ink-900 dark:text-white">{user.name}</p>
              <p className="mt-0.5 text-sm break-all text-ink-500 dark:text-ink-300">{user.email}</p>
            </div>
          </div>

          <dl className="mt-6 space-y-3 border-t border-sand-300 pt-4 text-sm dark:border-ink-700">
            <Row label="Home city">{user.homeCity || <button type="button" onClick={() => onTab('profile')} className="text-marigold-600 hover:underline dark:text-marigold-300">Add it</button>}</Row>
            <Row label="Travel style">{style.label} <span className="text-ink-400">· {style.hint}</span></Row>
            {user.createdAt && <Row label="Member since">{fmt(user.createdAt)}</Row>}
          </dl>

          <div className="mt-4">
            <p className="text-sm text-ink-500 dark:text-ink-400">Interests</p>
            {interests.length ? (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {interests.map((i) => (
                  <li key={i} className="rounded-full border border-sand-300 px-2.5 py-0.5 text-xs text-ink-700 dark:border-ink-700 dark:text-ink-200">{interestLabel(i)}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-ink-400">None picked yet.</p>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" onClick={() => onTab('profile')} className="btn-outline flex-1 py-2"><Pencil className="size-4" /> Edit profile</button>
            <button type="button" onClick={onSignOut} className="btn-ghost py-2"><LogOut className="size-4" /> Sign out</button>
          </div>
        </section>

        {done < checks.length && (
          <section className="card p-6" aria-labelledby="complete-heading">
            <div className="flex items-baseline justify-between">
              <h2 id="complete-heading" className="font-display text-xl text-ink-900 dark:text-white">Your profile</h2>
              <span className="font-mono text-sm text-ink-500">{done}/{checks.length}</span>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-sand-200 dark:bg-ink-800" role="progressbar" aria-valuemin={0} aria-valuemax={checks.length} aria-valuenow={done} aria-label="Profile complete">
              <div className="h-full rounded-full bg-marigold-500 transition-all" style={{ width: `${(done / checks.length) * 100}%` }} />
            </div>
            <p className="mt-3 text-sm text-ink-500 dark:text-ink-300">A full profile lets ANVORA pick places that suit you.</p>
            <ul className="mt-3 space-y-2 text-sm">
              {checks.map((c) => (
                <li key={c.label} className="flex items-center gap-2">
                  {c.done ? <Check className="size-4 text-lagoon-600 dark:text-lagoon-300" aria-hidden="true" /> : <Circle className="size-4 text-ink-300" aria-hidden="true" />}
                  {c.done ? (
                    <span className="text-ink-400 line-through">{c.label}</span>
                  ) : c.tab ? (
                    <button type="button" onClick={() => onTab(c.tab)} className="text-ink-800 hover:underline dark:text-ink-100">Add {c.label.toLowerCase()}</button>
                  ) : (
                    <Link to={c.to} className="text-ink-800 hover:underline dark:text-ink-100">Plan and save your first trip</Link>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>

      <div className="min-w-0 space-y-8">
        <NextTrip trip={s.next} place={s.nextPlace} onTab={onTab} hasTrips={trips.length > 0} />

        {trips.length > 0 && (
          <section className="grid gap-5 sm:grid-cols-2" aria-label="Your travel so far">
            <div className="card p-6">
              <h2 className="font-display text-xl text-ink-900 dark:text-white">Your India so far</h2>
              <p className="mt-1 text-sm text-ink-500 dark:text-ink-300">
                {s.plannedSlugs.size} of {s.guideTotal || 'the'} guide places planned, across {s.states.size} {s.states.size === 1 ? 'state' : 'states'}.
              </p>
              <ul className="mt-4 space-y-2">
                {['North', 'South', 'East', 'West', 'Central', 'North-East', 'Islands'].map((r) => {
                  const n = s.regions.get(r) || 0;
                  const max = Math.max(1, ...s.regions.values());
                  return (
                    <li key={r} className="grid grid-cols-[5.5rem_1fr_1.5rem] items-center gap-3 text-sm">
                      <span className="text-ink-600 dark:text-ink-300">{r}</span>
                      <span className="h-2 overflow-hidden rounded-full bg-sand-200 dark:bg-ink-800">
                        <span className="block h-full rounded-full bg-lagoon-500" style={{ width: `${(n / max) * 100}%` }} />
                      </span>
                      <span className="text-right font-mono text-ink-500">{n}</span>
                    </li>
                  );
                })}
              </ul>
              {s.states.size > 0 && (
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {[...s.states.keys()].sort().map((st) => (
                    <li key={st} className="rounded-full bg-sand-100 px-2.5 py-0.5 text-xs text-ink-700 dark:bg-ink-800 dark:text-ink-200">{st}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="card p-6">
              <h2 className="font-display text-xl text-ink-900 dark:text-white">Spending</h2>
              <dl className="mt-4 grid grid-cols-2 gap-4">
                <Figure label="Planned in all" value={formatINR(s.spend)} />
                <Figure label="Per trip" value={formatINR(trips.length ? s.spend / trips.length : 0)} />
                <Figure label="Per person a day" value={formatINR(s.perPersonDay)} />
                <Figure label="Days of travel" value={s.travelDays} />
              </dl>
              <p className="mt-4 text-xs text-ink-400">From the cost estimates in your saved plans.</p>
            </div>
          </section>
        )}

        <section aria-labelledby="picks-heading">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <h2 id="picks-heading" className="text-3xl text-ink-900 dark:text-white">Picked for you</h2>
              <p className="mt-1 text-sm text-ink-500 dark:text-ink-300">
                {interests.length ? 'Places that match your interests' : 'Places'} at their best in {MONTHS[new Date().getMonth()]}, priced for your {style.label.toLowerCase()} style.
              </p>
            </div>
            <Link to="/explore" className="nudge shrink-0 text-sm text-marigold-600 dark:text-marigold-300">See all <span className="arrow">→</span></Link>
          </div>
          {loadingPlaces ? (
            <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:gap-5 xl:grid-cols-4">
              {[0, 1, 2, 3].map((i) => <li key={i} className="h-56 animate-pulse rounded-sm bg-sand-200 dark:bg-ink-800" />)}
            </ul>
          ) : (
            <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:gap-5 xl:grid-cols-4">
              {s.picks.map(({ d, matched, inSeason, perDay }) => (
                <li key={d.slug} className="group flex flex-col">
                  <Link to={`/plan?destination=${d.slug}`} className="photo block rounded-sm" tabIndex={-1} aria-hidden="true">
                    <SmartImage src={d.image} alt="" sizes="(min-width: 1280px) 20vw, (min-width: 640px) 40vw, 100vw" className="aspect-[4/3] w-full" />
                  </Link>
                  <h3 className="mt-3 text-xl leading-tight text-ink-900 dark:text-white">
                    <Link to={`/plan?destination=${d.slug}`} className="link-draw">{d.name}</Link>
                  </h3>
                  <p className="small-caps mt-0.5 text-xs text-ink-500 dark:text-ink-400">{d.state}</p>
                  <p className="mt-1.5 text-xs text-ink-500 dark:text-ink-300">
                    {[inSeason && `Best in ${MONTHS[new Date().getMonth()]}`, ...matched.slice(0, 2).map(interestLabel)].filter(Boolean).join(' · ') || d.tagline}
                  </p>
                  {perDay ? (
                    <p className="mt-auto pt-2 text-sm text-ink-500 dark:text-ink-400">
                      about <span className="font-mono text-ink-900 dark:text-white">{formatINR(perDay)}</span> a day
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        {s.recent.length > 0 && (
          <section className="card p-6" aria-labelledby="recent-heading">
            <div className="flex items-baseline justify-between">
              <h2 id="recent-heading" className="font-display text-xl text-ink-900 dark:text-white">Recently saved</h2>
              <button type="button" onClick={() => onTab('all')} className="nudge text-sm text-marigold-600 dark:text-marigold-300">All trips <span className="arrow">→</span></button>
            </div>
            <ul className="mt-3 divide-y divide-sand-200 dark:divide-ink-800">
              {s.recent.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <Link to={`/trips/${t.id}`} className="min-w-0 truncate text-ink-800 hover:underline dark:text-ink-100">{t.title}</Link>
                  <span className="shrink-0 text-ink-400">Saved {fmtShort(t.createdAt)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

function NextTrip({ trip, place, onTab, hasTrips }) {
  if (!trip) {
    return (
      <section className="card flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between" aria-label="Next trip">
        <div className="flex items-center gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-sand-100 text-marigold-600 dark:bg-ink-800 dark:text-marigold-300"><Compass className="size-6" aria-hidden="true" /></span>
          <div>
            <h2 className="font-display text-xl text-ink-900 dark:text-white">No trip coming up</h2>
            <p className="text-sm text-ink-500 dark:text-ink-300">{hasTrips ? 'Your saved trips are all behind you. Where next?' : 'Plan a trip, press Save trip, and your countdown starts here.'}</p>
          </div>
        </div>
        <Link to="/plan" className="btn-primary shrink-0"><Sparkles className="size-4" /> Plan a trip</Link>
      </section>
    );
  }

  const today = new Date(new Date().toDateString());
  const start = day(trip.startDate);
  const days = tripDays(trip);
  const until = Math.round((start - today) / DAY_MS);
  const onDay = until <= 0 ? 1 - until : 0;
  const when = until > 1 ? `In ${until} days` : until === 1 ? 'Tomorrow' : until === 0 ? 'Starts today' : `Day ${onDay} of ${days}`;
  const slug = trip.destination?.slug;
  const kit = slug
    ? [
        { to: `/weather?destination=${slug}`, icon: CloudSun, label: 'Weather' },
        { to: `/phrases?destination=${slug}`, icon: Languages, label: 'Phrases' },
        { to: `/safety?destination=${slug}`, icon: ShieldAlert, label: 'Safety' },
        { to: `/hotels?destination=${slug}`, icon: Hotel, label: 'Stays' },
        { to: `/food?destination=${slug}`, icon: UtensilsCrossed, label: 'Food' },
        { to: `/booking?to=${slug}`, icon: Ticket, label: 'Getting there' },
      ]
    : [];

  return (
    <section className="card overflow-hidden" aria-labelledby="next-trip-title">
      <div className="grid sm:grid-cols-[16rem_1fr]">
        <Link to={`/trips/${trip.id}`} className="relative block h-44 sm:h-full" tabIndex={-1} aria-hidden="true">
          <SmartImage src={trip.destination?.image || place?.image} alt="" sizes="(min-width: 640px) 16rem, 100vw" className="size-full" />
        </Link>
        <div className="p-6">
          <p className="eyebrow">{until > 0 ? 'Next trip' : 'On a trip now'}</p>
          <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 id="next-trip-title" className="font-display text-2xl text-ink-900 dark:text-white">
              <Link to={`/trips/${trip.id}`} className="hover:underline">{trip.title}</Link>
            </h2>
            <span className="font-mono text-lg text-marigold-600 dark:text-marigold-300">{when}</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-500 dark:text-ink-300">
            <span className="flex items-center gap-1.5"><MapPin className="size-4" /> {trip.destinationName}{place ? `, ${place.state}` : ''}</span>
            <span className="flex items-center gap-1.5"><CalendarDays className="size-4" /> {day(trip.startDate).getFullYear() === day(trip.endDate).getFullYear() ? fmtShort(trip.startDate) : fmt(trip.startDate)} – {fmt(trip.endDate)} · {days} {days === 1 ? 'day' : 'days'}</span>
            <span className="flex items-center gap-1.5"><Users className="size-4" /> {trip.travellers} · {formatINR(trip.plan?.budgetBreakdown?.total)} est.</span>
          </div>
          {kit.length > 0 && (
            <>
              <p className="mt-5 text-sm text-ink-500 dark:text-ink-400">Get ready</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {kit.map((k) => (
                  <li key={k.label}>
                    <Link to={k.to} className="chip"><k.icon className="size-4" aria-hidden="true" /> {k.label}</Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to={`/trips/${trip.id}`} className="btn-primary py-2">View plan <ArrowRight className="size-4" /></Link>
            <button type="button" onClick={() => onTab('upcoming')} className="btn-ghost py-2">All upcoming trips</button>
          </div>
        </div>
      </div>
    </section>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink-500 dark:text-ink-400">{label}</dt>
      <dd className="text-right text-ink-800 dark:text-ink-100">{children}</dd>
    </div>
  );
}

function Figure({ label, value }) {
  return (
    <div>
      <dt className="text-xs text-ink-500 dark:text-ink-400">{label}</dt>
      <dd className="mt-0.5 font-mono text-xl text-ink-900 dark:text-white">{value}</dd>
    </div>
  );
}
