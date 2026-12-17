import { useEffect, useRef, useState } from 'react';
import { ImageOff } from 'lucide-react';

// Wikimedia Commons sometimes turns away a burst of photo requests (for example a grid of
// destination cards loading at once), so a failed photo is tried again a few times with a
// growing pause before the plain fallback is shown.
const RETRY_DELAYS_MS = [1500, 4000, 9000];

function withRetry(src, attempt) {
  if (!src || attempt === 0) return src;
  return `${src}${src.includes('?') ? '&' : '?'}retry=${attempt}`;
}

// Photo hosts that can resize on request. Each width here is one the host keeps ready-made
// (Wikimedia's standard thumbnail sizes), so the browser downloads only what the screen needs.
const WIDTHS = [500, 960, 1280];
const RESIZERS = [
  { test: /^https:\/\/commons\.wikimedia\.org\/wiki\/Special:FilePath\//, param: 'width' },
  { test: /^https:\/\/images\.unsplash\.com\//, param: 'w' },
];

function srcSetFor(src) {
  const resizer = src && RESIZERS.find((r) => r.test.test(src));
  if (!resizer) return undefined;
  try {
    return WIDTHS.map((w) => {
      const u = new URL(src);
      u.searchParams.set(resizer.param, String(w));
      return `${u.toString()} ${w}w`;
    }).join(', ');
  } catch {
    return undefined;
  }
}

/**
 * Lazy-loaded image that fades in, with a plain fallback if the photo fails.
 * `sizes` tells the browser how wide the photo shows, so it picks a small enough file.
 */
export default function SmartImage({ src, alt, className = '', eager = false, sizes = '100vw' }) {
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const timer = useRef(null);

  useEffect(() => {
    setStatus('loading');
    setAttempt(0);
    return () => clearTimeout(timer.current);
  }, [src]);

  const handleError = () => {
    if (attempt < RETRY_DELAYS_MS.length) {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setAttempt((a) => a + 1), RETRY_DELAYS_MS[attempt]);
    } else {
      setStatus('error');
    }
  };

  if (!src || status === 'error') {
    return (
      <div className={`grid place-items-center bg-sand-200 text-ink-500 dark:bg-ink-800 dark:text-ink-300 ${className}`}>
        <span className="flex flex-col items-center gap-1 text-xs font-medium">
          <ImageOff className="size-5 opacity-70" aria-hidden="true" />
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      key={attempt}
      src={withRetry(src, attempt)}
      srcSet={attempt === 0 ? srcSetFor(src) : undefined}
      sizes={attempt === 0 && srcSetFor(src) ? sizes : undefined}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onLoad={() => setStatus('loaded')}
      onError={handleError}
      className={`bg-sand-200 object-cover transition-opacity duration-300 dark:bg-ink-800 ${status === 'loaded' ? 'opacity-100' : 'opacity-0'} ${className}`}
    />
  );
}
