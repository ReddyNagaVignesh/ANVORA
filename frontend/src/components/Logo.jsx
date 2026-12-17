import { Link } from 'react-router-dom';
import tourismPhoto from '../assets/tourism-logo.webp';

/** Wordmark: the Tourism photo as the mark, and the name set in the heading serif. */
export default function Logo({ light = false }) {
  const text = light ? 'text-sand-50' : 'text-ink-900 dark:text-white';
  return (
    <Link to="/" className={`flex items-center gap-2 ${text}`} aria-label="ANVORA home">
      <img src={tourismPhoto} alt="" width="320" height="177" className="h-9 w-auto rounded-md ring-1 ring-ink-900/15 dark:ring-white/20" />
      <span className="font-display text-[1.35rem] leading-none tracking-[0.16em]">
        ANVORA
      </span>
    </Link>
  );
}
