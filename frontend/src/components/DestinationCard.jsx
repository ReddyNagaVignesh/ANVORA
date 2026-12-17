import { Link } from 'react-router-dom';
import SmartImage from './SmartImage.jsx';
import { formatINR } from '../config/modules.js';

/** For photos from Wikimedia Commons, the page that shows the photo's author and licence. */
export function commonsPage(src) {
  const m = /^https:\/\/commons\.wikimedia\.org\/wiki\/Special:FilePath\/([^?]+)/.exec(src || '');
  return m ? `https://commons.wikimedia.org/wiki/File:${m[1]}` : null;
}

/**
 * A guidebook-style entry: photo, name and state, one line of description, price and a text link.
 * `index` staggers the scroll-in so a row of cards arrives one after another.
 */
export default function DestinationCard({ destination: d, index = 0 }) {
  return (
    <article className="group flex flex-col" data-reveal data-delay={(index % 4) * 90}>
      <Link to={`/plan?destination=${d.slug}`} className="photo relative block rounded-sm" tabIndex={-1} aria-hidden="true">
        <SmartImage src={d.image} alt="" sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="aspect-[4/3] w-full" />
        <span className="absolute bottom-2 left-2 bg-sand-50/90 px-1.5 py-0.5 font-mono text-[11px] text-ink-700 opacity-0 transition duration-500 group-hover:opacity-100 dark:bg-ink-950/80 dark:text-ink-200">
          {d.coordinates.lat.toFixed(2)}°N {d.coordinates.lng.toFixed(2)}°E
        </span>
      </Link>
      {commonsPage(d.image) && (
        <a href={commonsPage(d.image)} target="_blank" rel="noopener noreferrer"
          className="mt-1 self-end text-[10px] text-ink-400 hover:underline dark:text-ink-500">
          Photo: Wikimedia Commons
        </a>
      )}
      <div className="mt-3 flex items-baseline justify-between gap-3 border-b border-sand-300 pb-1 dark:border-ink-700">
        <h3 className="text-2xl leading-tight text-ink-900 dark:text-white">
          <span className="link-draw">{d.name}</span>
        </h3>
        <span className="shrink-0 font-mono text-xs text-ink-500 dark:text-ink-400">{d.idealDays} days</span>
      </div>
      <p className="small-caps mt-1.5 text-xs text-ink-500 dark:text-ink-400">
        {d.state} · {d.categories.join(', ')}
      </p>
      <p className="mt-2 line-clamp-2 font-display text-[1.05rem] text-ink-700 italic dark:text-ink-200">{d.tagline}</p>
      <div className="mt-auto flex items-center justify-between pt-3 text-sm">
        <span className="text-ink-500 dark:text-ink-400">
          from <span className="font-mono text-ink-900 dark:text-white">{formatINR(d.costPerDay.budget)}</span> a day
        </span>
        <Link to={`/plan?destination=${d.slug}`} className="nudge text-marigold-600 dark:text-marigold-300">
          <span className="link-draw">Plan a trip</span> <span className="arrow">→</span>
        </Link>
      </div>
    </article>
  );
}

export function DestinationCardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[4/3] rounded-sm bg-sand-200 dark:bg-ink-800" />
      <div className="mt-3 h-5 w-1/2 rounded-sm bg-sand-200 dark:bg-ink-800" />
      <div className="mt-2 h-3 w-3/4 rounded-sm bg-sand-200 dark:bg-ink-800" />
    </div>
  );
}
