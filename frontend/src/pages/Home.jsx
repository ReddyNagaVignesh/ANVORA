import { Fragment, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import SmartImage from '../components/SmartImage.jsx';
import DestinationCard, { DestinationCardSkeleton } from '../components/DestinationCard.jsx';
import { SectionHeading, Alert } from '../components/ui.jsx';
import { SplitWords, Marquee } from '../components/motion.jsx';
import { useDestinations } from '../hooks/useDestinations.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { MODULES, CATEGORIES, unsplash } from '../config/modules.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const FALLBACK_NAMES = ['Jaipur', 'Varanasi', 'Goa', 'Munnar', 'Hampi', 'Leh Ladakh', 'Udaipur', 'Alleppey', 'Amritsar', 'Darjeeling'];

// A real day from the Jaipur sample plan, shown the way a printed timetable would show it.
const SAMPLE_DAY = [
  ['08:00', 'Amber Fort', 'Go early; the ramp gets crowded by ten.'],
  ['11:30', 'Panna Meena ka Kund', 'Ten minutes on foot from the fort.'],
  ['13:30', 'Lunch near Hawa Mahal', 'Pyaz kachori, then lassi at Lassiwala.'],
  ['15:00', 'City Palace and Jantar Mantar', 'They are a five-minute walk apart.'],
  ['18:00', 'Nahargarh Fort for sunset', 'Take a cab up; the road is steep.'],
];

// Three type treatments, cycled through the scrolling strip of place names.
const STRIP_STYLES = [
  'text-ink-900 dark:text-white',
  'text-outline text-ink-900 dark:text-ink-200',
  'italic text-marigold-600 dark:text-marigold-300',
];

export default function Home() {
  useDocumentTitle();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const { destinations, loading, error } = useDestinations();

  const month = new Date().getMonth() + 1;
  const inSeason = destinations.filter((d) => d.bestMonths?.includes(month));
  const seasonal = inSeason.length >= 4;
  const featured = (seasonal ? inSeason : destinations).slice(0, 8);
  const names = destinations.length ? destinations.map((d) => d.name) : FALLBACK_NAMES;

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return navigate('/plan');
    const match = destinations.find((d) => d.name.toLowerCase() === q.toLowerCase() || d.slug === q.toLowerCase());
    navigate(match ? `/plan?destination=${match.slug}` : `/explore?q=${encodeURIComponent(q)}`);
  };

  return (
    <>
      {/* Opening spread */}
      <section className="container-page relative grid gap-10 pt-10 pb-14 sm:pt-16 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
        <p className="vertical-label absolute top-16 -left-1 hidden font-mono text-[11px] tracking-[0.3em] text-ink-400 uppercase xl:block" aria-hidden="true">
          Field notes · India · {new Date().getFullYear()}
        </p>

        <div className="flex flex-col justify-center">
          <p className="eyebrow" data-reveal="fade">A trip planner for India</p>
          <SplitWords
            as="h1"
            text="Say where *you’re* going. We’ll sort out the days."
            className="mt-3 text-5xl leading-[1.02] text-ink-900 sm:text-6xl xl:text-7xl dark:text-white"
            delay={150}
          />
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-600 dark:text-ink-300" data-reveal data-delay="650">
            Pick a place, your dates and roughly what you want to spend. You get a day-by-day plan with timings, travel
            between stops, food worth trying and a cost estimate in rupees.
          </p>

          <form
            onSubmit={handleSearch}
            className="group mt-8 flex max-w-lg border border-ink-900 bg-[#fffdf8] transition-shadow duration-500 focus-within:shadow-[5px_5px_0_var(--color-ink-900)] dark:border-ink-300 dark:bg-ink-900 dark:focus-within:shadow-[5px_5px_0_var(--color-marigold-500)]"
            role="search"
            data-reveal
            data-delay="800"
          >
            <label htmlFor="hero-search" className="sr-only">Where are you going?</label>
            <input
              id="hero-search"
              list="hero-destinations"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Jaipur, Goa, Munnar…"
              className="min-w-0 flex-1 bg-transparent px-4 py-3 text-ink-900 placeholder:text-ink-400 focus:outline-none dark:text-white"
            />
            <datalist id="hero-destinations">
              {destinations.map((d) => <option key={d.slug} value={d.name} />)}
            </datalist>
            <button type="submit" className="btn-primary nudge rounded-none px-5">
              Plan it <span className="arrow">→</span>
            </button>
          </form>
          <p className="mt-3 text-sm text-ink-500 dark:text-ink-400" data-reveal="fade" data-delay="950">
            Not sure yet? <Link to="/explore" className="link-draw text-ink-800 dark:text-ink-100">Browse all destinations</Link> or{' '}
            <Link to="/map" className="link-draw text-ink-800 dark:text-ink-100">look at the map</Link>.
          </p>
        </div>

        <figure className="relative">
          <div className="photo overflow-hidden rounded-sm" data-reveal="wipe" data-delay="200">
            <div data-parallax="0.06" className="scale-110">
              <SmartImage
                src={unsplash('photo-1477587458883-47145ed94245', 1400)}
                alt="Hawa Mahal in Jaipur, early morning"
                eager
                className="aspect-[4/5] w-full sm:aspect-[4/3] lg:aspect-[4/5]"
              />
            </div>
          </div>
          <figcaption className="mt-2 flex justify-between text-xs text-ink-500 dark:text-ink-400" data-reveal="fade" data-delay="900">
            <span className="font-display text-sm italic">Hawa Mahal, Jaipur</span>
            <span className="font-mono">26.92°N 75.83°E</span>
          </figcaption>
          <span
            className="absolute -top-5 -right-3 hidden rotate-6 border border-marigold-600 bg-sand-50 px-3 py-1.5 font-mono text-[11px] tracking-widest text-marigold-600 uppercase sm:block dark:bg-ink-950 dark:text-marigold-300"
            data-reveal="fade"
            data-delay="1200"
          >
            Best Oct – Mar
          </span>
        </figure>
      </section>

      {/* Scrolling strip of every place we cover */}
      <section className="border-y border-ink-900/80 py-5 dark:border-ink-700" aria-label="Destinations we cover">
        <Marquee speed={60}>
          {names.map((n, i) => (
            <Fragment key={n}>
              <Link to={`/explore?q=${encodeURIComponent(n)}`} className={`px-6 font-display text-4xl whitespace-nowrap transition-colors sm:text-5xl ${STRIP_STYLES[i % 3]} hover:text-marigold-500`}>
                {n}
              </Link>
              <span className="text-xl text-marigold-500" aria-hidden="true">✦</span>
            </Fragment>
          ))}
        </Marquee>
      </section>

      {/* In season now, with the month set huge and outlined behind the heading */}
      <section className="relative overflow-hidden pt-16 pb-20">
        {seasonal && (
          <p
            className="text-outline pointer-events-none absolute top-6 right-[-2vw] font-display text-[18vw] leading-none text-sand-300 select-none lg:text-[13rem] dark:text-ink-800"
            data-parallax="0.07"
            aria-hidden="true"
          >
            {MONTHS[month - 1]}
          </p>
        )}
        <div className="container-page relative">
          <SectionHeading
            eyebrow={seasonal ? 'in season' : undefined}
            title={seasonal ? `Good to visit in ${MONTHS[month - 1]}` : 'Places to start with'}
            subtitle={seasonal ? 'Weather is on your side at these right now.' : undefined}
            action={<Link to="/explore" className="nudge link-draw text-sm">All {destinations.length || ''} destinations <span className="arrow">→</span></Link>}
          />
          {error && <Alert type="error">Could not load destinations: {error}</Alert>}
          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {loading
              ? Array.from({ length: 8 }, (_, i) => <DestinationCardSkeleton key={i} />)
              : featured.map((d, i) => <DestinationCard key={d.slug} destination={d} index={i} />)}
          </div>
        </div>
      </section>

      {/* What a plan looks like */}
      <section className="border-y border-sand-300 bg-sand-100 py-20 dark:border-ink-800 dark:bg-ink-900/60">
        <div className="container-page grid gap-12 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <p className="eyebrow" data-reveal="fade">What you get</p>
            <SplitWords as="h2" text="A plan you can *actually* follow" className="mt-1 text-4xl leading-tight text-ink-900 sm:text-5xl dark:text-white" />
            <p className="drop-cap mt-6 max-w-md leading-relaxed text-ink-600 dark:text-ink-300" data-reveal data-delay="200">
              Every day is split into morning, afternoon and evening, with how long things take and how far apart they are.
              It also tells you when you’re travelling off-season, and the total is broken down into stay, food, tickets and
              local transport, so you can see where the money goes.
            </p>
            <Link to="/plan?destination=jaipur" className="btn-primary nudge mt-8" data-reveal data-delay="300">
              Try it with Jaipur <span className="arrow">→</span>
            </Link>
          </div>

          <div className="card lift-print relative p-6 sm:p-8" data-reveal data-delay="150">
            <span className="numeral pointer-events-none absolute -top-10 right-4 text-[7rem] leading-none text-marigold-500/90 select-none" aria-hidden="true">2</span>
            <div className="flex items-baseline justify-between pb-2">
              <h3 className="text-2xl text-ink-900 dark:text-white">Jaipur <span className="accent-italic">— day two</span></h3>
              <span className="small-caps font-mono text-xs text-ink-500">sample</span>
            </div>
            <div className="h-px bg-ink-900 dark:bg-ink-300" data-reveal="rule" />
            <ol>
              {SAMPLE_DAY.map(([time, stop, note], i) => (
                <li key={time} className="group grid grid-cols-[4.5rem_1fr] gap-3 border-b border-sand-300 py-3 transition-colors duration-300 last:border-0 hover:bg-sand-100 dark:border-ink-700 dark:hover:bg-ink-800/60" data-reveal="left" data-delay={300 + i * 110}>
                  <span className="font-mono text-sm text-marigold-600 dark:text-marigold-300">{time}</span>
                  <span>
                    <span className="block text-ink-900 transition-transform duration-500 group-hover:translate-x-1 dark:text-white">{stop}</span>
                    <span className="text-sm text-ink-500 dark:text-ink-400">{note}</span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="h-px bg-ink-900 dark:bg-ink-300" data-reveal="rule" data-delay="900" />
            <div className="flex justify-between pt-3 text-sm">
              <span className="text-ink-500 dark:text-ink-400">Estimate, 4 days for two</span>
              <span className="font-mono text-ink-900 dark:text-white">₹38,450</span>
            </div>
          </div>
        </div>
      </section>

      {/* Browse by kind of trip: numbered index with outlined names that fill in on hover */}
      <section className="container-page py-20">
        <SectionHeading title="By kind of trip" eyebrow="an index" />
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
          {CATEGORIES.map((c, i) => (
            <Link key={c.value} to={`/explore?category=${c.value}`} className="group" data-reveal data-delay={(i % 4) * 90}>
              <div className="photo rounded-sm" data-reveal="wipe" data-delay={(i % 4) * 120}>
                <SmartImage src={unsplash(c.image, 600)} alt="" className="aspect-[3/2] w-full" />
              </div>
              <div className="mt-3 flex items-baseline gap-3">
                <span className="numeral text-2xl text-marigold-600 dark:text-marigold-300">{String(i + 1).padStart(2, '0')}</span>
                <span className="text-outline text-outline-hover font-display text-2xl text-ink-900 sm:text-3xl dark:text-white">{c.label}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Everything on the site */}
      <section className="container-page">
        <SectionHeading title="Also on the site" subtitle="Some of these are still being built. They’re listed so you know what’s coming." />
        <ul className="grid gap-x-10 sm:grid-cols-2">
          {MODULES.map((m, i) => (
            <li key={m.slug} className="border-b border-sand-300 dark:border-ink-800" data-reveal="fade" data-delay={(i % 2) * 80}>
              <Link to={m.path} className="group flex items-baseline gap-4 py-4">
                <span className="w-6 shrink-0 font-mono text-xs text-ink-400 transition-colors group-hover:text-marigold-500">{String(m.id).padStart(2, '0')}</span>
                <span className="flex-1">
                  <span className="text-ink-900 dark:text-white"><span className="link-draw">{m.name}</span></span>
                  <span className="mt-0.5 block text-sm text-ink-500 dark:text-ink-400">{m.blurb}</span>
                </span>
                {m.live ? (
                  <span className="nudge shrink-0 text-marigold-600 dark:text-marigold-300"><span className="arrow">→</span></span>
                ) : (
                  <span className="shrink-0 font-display text-sm text-ink-400 italic">soon</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Sign-off */}
      <section className="container-page pt-28 text-center">
        <SplitWords as="p" text="Pack light." className="font-display text-6xl leading-none text-ink-900 sm:text-8xl dark:text-white" />
        <SplitWords as="p" text="*Plan* *well.*" className="font-display text-6xl leading-none text-ink-900 sm:text-8xl dark:text-white" delay={300} />
        <div data-reveal data-delay="600">
          <Link to="/plan" className="btn-primary nudge mt-10 px-6 py-3 text-base">
            Start a plan <span className="arrow">→</span>
          </Link>
        </div>
      </section>
    </>
  );
}
