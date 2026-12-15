import { Link } from 'react-router-dom';

/** Plain wordmark: a small compass-rose mark and the name set in the heading serif. */
export default function Logo({ light = false }) {
  const text = light ? 'text-sand-50' : 'text-ink-900 dark:text-white';
  return (
    <Link to="/" className={`flex items-center gap-2 ${text}`} aria-label="AI Travel Partner home">
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden="true">
        <circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M16 4 L19 16 L16 28 L13 16 Z" fill="currentColor" />
        <path d="M16 4 L19 16 L13 16 Z" className="fill-marigold-500" />
      </svg>
      <span className="font-display text-[1.35rem] leading-none tracking-tight">
        AI Travel Partner
      </span>
    </Link>
  );
}
