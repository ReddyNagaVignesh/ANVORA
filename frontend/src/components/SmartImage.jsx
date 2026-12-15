import { useState } from 'react';
import { ImageOff } from 'lucide-react';

/** Lazy-loaded image that fades in, with a plain fallback if the photo fails. */
export default function SmartImage({ src, alt, className = '', eager = false }) {
  const [status, setStatus] = useState('loading');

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
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onLoad={() => setStatus('loaded')}
      onError={() => setStatus('error')}
      className={`bg-sand-200 object-cover transition-opacity duration-300 dark:bg-ink-800 ${status === 'loaded' ? 'opacity-100' : 'opacity-0'} ${className}`}
    />
  );
}
