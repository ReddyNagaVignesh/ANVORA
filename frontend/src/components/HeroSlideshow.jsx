import { useEffect, useState } from 'react';
import SmartImage from './SmartImage.jsx';
import { unsplash } from '../config/modules.js';

// Photos already used on ANVORA's destination cards, each checked to show the place named.
// Coordinates are the landmark's (or the town's, where the photo shows no single landmark),
// and the season tag follows that destination's best months.
const SLIDES = [
  { id: 'photo-1477587458883-47145ed94245', alt: 'Hawa Mahal in Jaipur, early morning', caption: 'Hawa Mahal, Jaipur', coords: '26.92°N 75.83°E', best: 'Best Oct – Mar' },
  { id: 'photo-1564507592333-c60657eea523', alt: 'The Taj Mahal in Agra across its long reflecting pool', caption: 'Taj Mahal, Agra', coords: '27.18°N 78.04°E', best: 'Best Oct – Mar' },
  { id: 'photo-1561359313-0639aad49ca6', alt: 'Boats on the Ganga below the ghats of Varanasi', caption: 'The ghats, Varanasi', coords: '25.32°N 82.97°E', best: 'Best Oct – Mar' },
  { id: 'photo-1615836245337-f5b9b2303f10', alt: 'City Palace in Udaipur seen from Lake Pichola', caption: 'City Palace, Udaipur', coords: '24.58°N 73.68°E', best: 'Best Sep – Mar' },
  { id: 'photo-1581793745862-99fde7fa73d2', alt: 'A motorbike on an empty mountain road in Ladakh', caption: 'On the road, Ladakh', coords: '34.15°N 77.58°E', best: 'Best May – Sep' },
  { id: 'photo-1602216056096-3b40cc0c9944', alt: 'A houseboat on the palm-lined backwaters of Alleppey', caption: 'Backwaters, Alleppey', coords: '9.50°N 76.34°E', best: 'Best Sep – Mar' },
];

const INTERVAL_MS = 5000;

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** The home page's hero photo: fades through a few well-known places, pausing while hovered. */
export default function HeroSlideshow() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  // Only the photos shown so far and the next one are downloaded, not all six at once.
  const [reached, setReached] = useState(0);
  useEffect(() => setReached((r) => Math.max(r, index)), [index]);

  useEffect(() => {
    if (paused || prefersReducedMotion()) return undefined;
    const timer = setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), INTERVAL_MS);
    return () => clearInterval(timer);
  }, [paused]);

  const slide = SLIDES[index];

  return (
    <figure className="relative" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="photo overflow-hidden rounded-sm" data-reveal="wipe" data-delay="200">
        <div data-parallax="0.06" className="relative scale-110">
          {SLIDES.map((s, i) => (
            <div
              key={s.id}
              className={`transition-opacity duration-1000 ease-in-out motion-reduce:transition-none ${i === 0 ? 'relative' : 'absolute inset-0'} ${i === index ? 'opacity-100' : 'opacity-0'}`}
              aria-hidden={i === index ? undefined : 'true'}
            >
              {i <= reached + 1 && (
                <SmartImage
                  src={unsplash(s.id, 1400)}
                  alt={i === index ? s.alt : ''}
                  eager={i === 0}
                  sizes="(min-width: 1024px) 45vw, 100vw"
                  className={`w-full ${i === 0 ? 'aspect-[4/5] sm:aspect-[4/3] lg:aspect-[4/5]' : 'h-full'}`}
                />
              )}
            </div>
          ))}
        </div>
      </div>
      <figcaption className="mt-2 flex justify-between text-xs text-ink-500 dark:text-ink-400" data-reveal="fade" data-delay="900">
        <span className="font-display text-sm italic">{slide.caption}</span>
        <span className="font-mono">{slide.coords}</span>
      </figcaption>
      <span
        className="absolute -top-5 -right-3 hidden rotate-6 border border-marigold-600 bg-sand-50 px-3 py-1.5 font-mono text-[11px] tracking-widest text-marigold-600 uppercase sm:block dark:bg-ink-950 dark:text-marigold-300"
        data-reveal="fade"
        data-delay="1200"
      >
        {slide.best}
      </span>
    </figure>
  );
}
